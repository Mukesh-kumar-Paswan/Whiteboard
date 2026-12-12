const crypto = require('crypto');
const Board = require('../models/Board');

const CURSOR_COLORS = [
  '#FF6B6B', // Coral
  '#20C997', // Teal
  '#FCC419', // Marigold
  '#9775FA', // Violet
  '#339AF0', // Sky Blue
  '#F06595', // Pink
  '#FF922B', // Tangerine
  '#51CF66', // Leaf Green
];

const activeRooms = new Map();
const roomFlowState = new Map();
const roomPauseState = new Map();
const ownerDisconnectTimers = new Map();
const saveTimers = new Map();

const getRoomUsers = (roomId) => {
  const room = activeRooms.get(roomId);
  if (!room) return [];
  return Array.from(room.values());
};

const buildRoomSettingsPayload = (board, roomId) => ({
  roomId: board.roomId,
  title: board.name,
  name: board.name,
  defaultRole: board.defaultPermission,
  defaultPermission: board.defaultPermission,
  isClosed: Boolean(board.isClosed),
  isLocked: Boolean(board.isLocked),
  maxMembers:
    typeof board.maxMembers === 'number' && board.maxMembers > 0 ? board.maxMembers : null,
  isEditingPaused: Boolean(board.pauseEditing),
  pauseEditing: Boolean(board.pauseEditing),
  hasPassword: Boolean(board.password),
  members: getRoomUsers(roomId),
  bannedUsers: Array.isArray(board.bannedUsers) ? board.bannedUsers : [],
});

const setRoomPauseState = (roomId, paused) => {
  if (!roomId) return;
  roomPauseState.set(String(roomId).trim().toUpperCase(), Boolean(paused));
};

const closeGroupSession = (io, roomId) => {
  const room = activeRooms.get(roomId);
  io.to(roomId).emit('room:closed-by-host', {
    message: 'This group has been closed because the host left',
  });
  if (room) {
    for (const sid of Array.from(room.keys())) {
      const targetSocket = io.sockets.sockets.get(sid);
      if (targetSocket) {
        targetSocket.leave(roomId);
        targetSocket.data.roomId = null;
      }
    }
    room.clear();
  }
  activeRooms.delete(roomId);
  roomFlowState.delete(roomId);
  roomPauseState.delete(roomId);
  if (ownerDisconnectTimers.has(roomId)) {
    clearTimeout(ownerDisconnectTimers.get(roomId));
    ownerDisconnectTimers.delete(roomId);
  }
};

const scheduleBoardSave = (roomId, pages) => {
  if (saveTimers.has(roomId)) {
    clearTimeout(saveTimers.get(roomId));
  }

  const timer = setTimeout(async () => {
    try {
      await Board.findOneAndUpdate(
        { roomId },
        { $set: { pages } },
        { new: true }
      );
    } catch (error) {
      console.error(`Auto-save error for room ${roomId}:`, error.message);
    } finally {
      saveTimers.delete(roomId);
    }
  }, 1500);

  saveTimers.set(roomId, timer);
};

const removeUserFromRoom = (io, socket, roomId) => {
  if (!roomId || !activeRooms.has(roomId)) return;

  const room = activeRooms.get(roomId);
  if (room.has(socket.id)) {
    room.delete(socket.id);
    socket.leave(roomId);

    io.to(roomId).emit('cursor-remove', { socketId: socket.id });
    io.to(roomId).emit('room-users', getRoomUsers(roomId));

    if (room.size === 0) {
      activeRooms.delete(roomId);
      roomFlowState.delete(roomId);
    }
  }
};

const initSocketHandler = (io) => {
  io.on('connection', (socket) => {
    socket.on('join-room', async (payload = {}, ack) => {
      const { roomId, userId, userName, userEmail = '', activePageId = 'page-1' } = payload || {};
      const respond = (result) => {
        if (typeof ack === 'function') {
          ack(result);
        }
      };

      if (!roomId) {
        respond({ success: false, error: 'Room ID is required' });
        return;
      }

      const normalizedRoomId = String(roomId).trim().toUpperCase();
      const normalizedUserId = userId ? String(userId) : '';
      const normalizedEmail = String(userEmail || '').trim().toLowerCase();

      let isOwner = false;
      let serverPermission = 'editor';
      let latestBoardName = null;
      try {
        const board = await Board.findOne({ roomId: normalizedRoomId }).select(
          'name owner bannedUsers isLocked isClosed maxMembers pauseEditing defaultPermission memberPermissions'
        );
        if (!board) {
          const msg = 'Room not found';
          socket.emit('join-error', { message: msg });
          respond({ success: false, error: msg });
          return;
        }

        latestBoardName = board.name;
        isOwner = Boolean(board.owner && normalizedUserId && String(board.owner) === normalizedUserId);
        roomPauseState.set(normalizedRoomId, Boolean(board.pauseEditing));

        const storedRole =
          normalizedUserId &&
          board.memberPermissions &&
          typeof board.memberPermissions === 'object' &&
          ['editor', 'viewer'].includes(board.memberPermissions[normalizedUserId])
            ? board.memberPermissions[normalizedUserId]
            : null;

        if (isOwner) {
          serverPermission = 'editor';
        } else if (storedRole) {
          serverPermission = storedRole;
        } else {
          serverPermission = board.defaultPermission || 'editor';
        }

        const bannedList = Array.isArray(board.bannedUsers)
          ? board.bannedUsers.map((entry) => String(entry).trim())
          : [];
        const isBanned =
          !isOwner &&
          ((normalizedUserId && bannedList.includes(normalizedUserId)) ||
            (normalizedEmail && bannedList.some((entry) => entry.toLowerCase() === normalizedEmail)));

        if (isBanned) {
          const msg = 'You are banned from rejoining this room';
          socket.emit('join-error', { banned: true, message: msg });
          respond({ success: false, error: msg });
          return;
        }

        if (Boolean(board.isClosed) && !isOwner) {
          const msg = 'This group is currently closed by the host';
          socket.emit('join-error', { closed: true, message: msg });
          respond({ success: false, error: msg });
          return;
        }

        if (Boolean(board.isLocked) && !isOwner) {
          const msg = 'This room is currently locked by the host';
          socket.emit('join-error', { locked: true, message: msg });
          respond({ success: false, error: msg });
          return;
        }

        const maxMembersCap =
          typeof board.maxMembers === 'number' && board.maxMembers > 0 ? board.maxMembers : null;

        if (maxMembersCap && !isOwner) {
          const existingRoom = activeRooms.get(normalizedRoomId);
          if (existingRoom) {
            const uniqueUserIds = new Set(
              Array.from(existingRoom.values()).map((u) => String(u.userId))
            );
            const alreadyInRoom = normalizedUserId && uniqueUserIds.has(normalizedUserId);
            if (!alreadyInRoom && uniqueUserIds.size >= maxMembersCap) {
              const msg = 'This group has reached its maximum member limit';
              socket.emit('join-error', { full: true, message: msg });
              respond({ success: false, error: msg });
              return;
            }
          }
        }

        if (isOwner && ownerDisconnectTimers.has(normalizedRoomId)) {
          clearTimeout(ownerDisconnectTimers.get(normalizedRoomId));
          ownerDisconnectTimers.delete(normalizedRoomId);
        }

        if (socket.data.roomId && socket.data.roomId !== normalizedRoomId) {
          removeUserFromRoom(io, socket, socket.data.roomId);
        }

        socket.join(normalizedRoomId);

        if (!activeRooms.has(normalizedRoomId)) {
          activeRooms.set(normalizedRoomId, new Map());
        }

        const room = activeRooms.get(normalizedRoomId);
        const existingMember = Array.from(room.values()).find(
          (u) => normalizedUserId && String(u.userId) === normalizedUserId
        );
        const usedColors = new Set(Array.from(room.values()).map((u) => u.color));
        const availableColor = CURSOR_COLORS.find((c) => !usedColors.has(c));
        const color =
          existingMember?.color ||
          availableColor ||
          CURSOR_COLORS[room.size % CURSOR_COLORS.length];

        const userInfo = {
          socketId: socket.id,
          userId: normalizedUserId || socket.id,
          userEmail: normalizedEmail,
          userName: userName && userName.trim() ? userName.trim() : 'Guest',
          permission: serverPermission,
          isOwner,
          color,
          activePageId,
        };

        room.set(socket.id, userInfo);
        socket.data.roomId = normalizedRoomId;
        socket.data.userInfo = userInfo;

        socket.emit('room:joined', {
          permission: serverPermission,
          isOwner,
          name: latestBoardName,
        });

        io.to(normalizedRoomId).emit('room-users', getRoomUsers(normalizedRoomId));

        const currentFlow = roomFlowState.get(normalizedRoomId) || {
          isFlowPlaying: false,
          flowSpeed: 1,
        };
        socket.emit('flow-sync', currentFlow);

        respond({
          success: true,
          permission: serverPermission,
          isOwner,
        });
      } catch (err) {
        console.error(`Join-room error for ${normalizedRoomId}:`, err.message);
        const msg = 'Failed to join room';
        socket.emit('join-error', { message: msg });
        respond({ success: false, error: msg });
      }
    });

    socket.on('member:role-updated', async ({ roomId, targetSocketId, targetUserId, permission }) => {
      const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      const senderInfo = socket.data.userInfo;
      if (!normalizedRoomId || !senderInfo?.isOwner) return;
      if (!['editor', 'viewer'].includes(permission)) return;

      const room = activeRooms.get(normalizedRoomId);
      if (!room) return;

      let changed = false;
      let resolvedTargetUserId = targetUserId ? String(targetUserId) : '';
      for (const [sid, member] of room.entries()) {
        if (member.isOwner) continue;
        if (sid === targetSocketId || (targetUserId && member.userId === targetUserId)) {
          member.permission = permission;
          if (member.userId) resolvedTargetUserId = String(member.userId);
          changed = true;
          const targetSocket = io.sockets.sockets.get(sid);
          if (targetSocket) {
            if (targetSocket.data.userInfo) {
              targetSocket.data.userInfo.permission = permission;
            }
            targetSocket.emit('member:role-updated', {
              permission,
              updatedBy: senderInfo.userName,
            });
          }
        }
      }

      if (resolvedTargetUserId) {
        try {
          await Board.findOneAndUpdate(
            { roomId: normalizedRoomId },
            { $set: { [`memberPermissions.${resolvedTargetUserId}`]: permission } }
          );
        } catch (err) {
          console.error(`Role persist error for room ${normalizedRoomId}:`, err.message);
        }
      }

      if (changed) {
        io.to(normalizedRoomId).emit('room-users', getRoomUsers(normalizedRoomId));
      }
    });

    socket.on('member:kick', async ({ roomId, targetSocketId, targetUserId }) => {
      const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      const senderInfo = socket.data.userInfo;
      if (!normalizedRoomId || !senderInfo?.isOwner) return;

      const room = activeRooms.get(normalizedRoomId);
      const banTokens = new Set();
      if (targetUserId) banTokens.add(String(targetUserId));

      if (room) {
        for (const [sid, member] of Array.from(room.entries())) {
          if (member.isOwner) continue;
          if (sid === targetSocketId || (targetUserId && member.userId === targetUserId)) {
            if (member.userId) banTokens.add(String(member.userId));
            if (member.userEmail) banTokens.add(member.userEmail);

            const targetSocket = io.sockets.sockets.get(sid);
            if (targetSocket) {
              targetSocket.emit('member:kicked', {
                message: 'You have been removed from this room by the host',
              });
              targetSocket.leave(normalizedRoomId);
              targetSocket.data.roomId = null;
            }
            room.delete(sid);
            io.to(normalizedRoomId).emit('cursor-remove', { socketId: sid });
          }
        }
        io.to(normalizedRoomId).emit('room-users', getRoomUsers(normalizedRoomId));
      }

      if (banTokens.size > 0) {
        try {
          await Board.findOneAndUpdate(
            { roomId: normalizedRoomId },
            { $addToSet: { bannedUsers: { $each: Array.from(banTokens) } } }
          );
        } catch (err) {
          console.error(`Ban persist error for room ${normalizedRoomId}:`, err.message);
        }
      }
    });

    socket.on('flow-toggle', ({ roomId, isFlowPlaying, flowSpeed = 1 }) => {
      const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      const userInfo = socket.data.userInfo;
      if (!normalizedRoomId || !userInfo) return;
      if (userInfo.permission === 'viewer') return;

      const validSpeed = [0.5, 1, 2].includes(flowSpeed) ? flowSpeed : 1;
      const nextState = {
        isFlowPlaying: Boolean(isFlowPlaying),
        flowSpeed: validSpeed,
      };
      roomFlowState.set(normalizedRoomId, nextState);

      socket.to(normalizedRoomId).emit('flow-sync', {
        ...nextState,
        triggeredBy: userInfo.userName,
      });
    });

    socket.on('cursor-move', ({ roomId, x, y, pageId }) => {
      const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      const userInfo = socket.data.userInfo;
      if (!normalizedRoomId || !userInfo) return;

      socket.to(normalizedRoomId).emit('cursor-update', {
        socketId: socket.id,
        userId: userInfo.userId,
        userName: userInfo.userName,
        color: userInfo.color,
        x,
        y,
        pageId,
      });
    });

    socket.on('laser-pointer', ({ roomId, points, pageId, color }) => {
      const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      const userInfo = socket.data.userInfo;
      if (!normalizedRoomId || !userInfo || !Array.isArray(points)) return;

      socket.to(normalizedRoomId).emit('laser-pointer-sync', {
        socketId: socket.id,
        points,
        pageId,
        color,
      });
    });

    socket.on('canvas-update', ({ roomId, pages }) => {
      const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      const userInfo = socket.data.userInfo;
      if (!normalizedRoomId || !Array.isArray(pages)) return;
      if (userInfo && userInfo.permission === 'viewer') return;
      if (roomPauseState.get(normalizedRoomId) && !userInfo?.isOwner) return;

      socket.to(normalizedRoomId).emit('canvas-sync', {
        pages,
        senderSocketId: socket.id,
      });

      scheduleBoardSave(normalizedRoomId, pages);
    });

    socket.on('board-meta-update', ({ roomId, name, defaultPermission, hasPassword, isLocked, isClosed, maxMembers, pauseEditing }) => {
      const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      const senderInfo = socket.data.userInfo;
      if (!normalizedRoomId || !senderInfo) return;

      const isHostOnlyChange =
        name !== undefined ||
        defaultPermission !== undefined ||
        hasPassword !== undefined ||
        isLocked !== undefined ||
        isClosed !== undefined ||
        maxMembers !== undefined ||
        pauseEditing !== undefined;

      if (isHostOnlyChange && !senderInfo.isOwner) {
        return;
      }

      if (typeof pauseEditing === 'boolean' && senderInfo.isOwner) {
        roomPauseState.set(normalizedRoomId, pauseEditing);
      }

      io.to(normalizedRoomId).emit('room:settings-updated', {
        roomId: normalizedRoomId,
        title: name,
        name,
        defaultRole: defaultPermission,
        defaultPermission,
        hasPassword,
        isLocked,
        isClosed,
        maxMembers,
        isEditingPaused: pauseEditing,
        pauseEditing,
        members: getRoomUsers(normalizedRoomId),
      });
    });

    socket.on('snapshot-restored', ({ roomId, pages }) => {
      const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      if (!normalizedRoomId || !Array.isArray(pages)) return;

      socket.to(normalizedRoomId).emit('canvas-sync', {
        pages,
        senderSocketId: socket.id,
        restored: true,
      });
    });

    socket.on('send-message', async ({ roomId, type = 'text', text = '', audioData = '' }) => {
      const normalizedRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      const userInfo = socket.data.userInfo;
      if (!normalizedRoomId || !userInfo) return;

      if (type === 'text' && !text.trim()) return;
      if (type === 'audio' && !audioData) return;

      const message = {
        id: crypto.randomUUID(),
        senderId: userInfo.userId,
        senderName: userInfo.userName,
        type,
        text: type === 'text' ? text.trim() : '',
        audioData: type === 'audio' ? audioData : '',
        createdAt: new Date().toISOString(),
      };

      io.to(normalizedRoomId).emit('receive-message', message);

      try {
        await Board.findOneAndUpdate(
          { roomId: normalizedRoomId },
          {
            $push: {
              messages: {
                $each: [message],
                $slice: -100,
              },
            },
          }
        );
      } catch (error) {
        console.error(`Save message error for room ${normalizedRoomId}:`, error.message);
      }
    });

    socket.on('leave-room', async ({ roomId } = {}) => {
      const targetRoomId = roomId ? roomId.trim().toUpperCase() : socket.data.roomId;
      const wasOwner = Boolean(socket.data.userInfo?.isOwner);
      removeUserFromRoom(io, socket, targetRoomId);
      socket.data.roomId = null;

      if (wasOwner && targetRoomId) {
        const remaining = getRoomUsers(targetRoomId);
        const ownerStillPresent = remaining.some((u) => u.isOwner);
        if (!ownerStillPresent && remaining.length > 0) {
          try {
            const board = await Board.findOne({ roomId: targetRoomId }).select('isClosed');
            if (board?.isClosed) {
              closeGroupSession(io, targetRoomId);
            }
          } catch (err) {
            console.error(`Leave-room close check error for ${targetRoomId}:`, err.message);
          }
        }
      }
    });

    socket.on('disconnect', async () => {
      const targetRoomId = socket.data.roomId;
      const wasOwner = Boolean(socket.data.userInfo?.isOwner);
      if (!targetRoomId) return;

      removeUserFromRoom(io, socket, targetRoomId);

      if (wasOwner) {
        const remaining = getRoomUsers(targetRoomId);
        const ownerStillPresent = remaining.some((u) => u.isOwner);
        if (!ownerStillPresent && remaining.length > 0) {
          try {
            const board = await Board.findOne({ roomId: targetRoomId }).select('isClosed');
            if (board?.isClosed) {
              if (ownerDisconnectTimers.has(targetRoomId)) {
                clearTimeout(ownerDisconnectTimers.get(targetRoomId));
              }
              const timer = setTimeout(async () => {
                ownerDisconnectTimers.delete(targetRoomId);
                const latestUsers = getRoomUsers(targetRoomId);
                if (latestUsers.some((u) => u.isOwner) || latestUsers.length === 0) return;
                try {
                  const latestBoard = await Board.findOne({ roomId: targetRoomId }).select('isClosed');
                  if (latestBoard?.isClosed) {
                    closeGroupSession(io, targetRoomId);
                  }
                } catch (err) {
                  console.error(`Grace timer close check error for ${targetRoomId}:`, err.message);
                }
              }, 9000);
              ownerDisconnectTimers.set(targetRoomId, timer);
            }
          } catch (err) {
            console.error(`Disconnect close check error for ${targetRoomId}:`, err.message);
          }
        }
      }
    });
  });
};

initSocketHandler.getRoomUsers = getRoomUsers;
initSocketHandler.buildRoomSettingsPayload = buildRoomSettingsPayload;
initSocketHandler.setRoomPauseState = setRoomPauseState;

module.exports = initSocketHandler;