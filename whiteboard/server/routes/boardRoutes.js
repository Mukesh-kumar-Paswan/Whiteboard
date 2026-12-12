const express = require('express');
const crypto = require('crypto');
const Board = require('../models/Board');
const { protect } = require('../middleware/authMiddleware');
const initSocketHandler = require('../socket/socketHandler');

const router = express.Router();

const generateRoomId = () => {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
};

// GET /api/boards/my-boards
router.get('/my-boards', protect, async (req, res) => {
  try {
    const boards = await Board.find({ owner: req.user._id })
      .sort({ updatedAt: -1 })
      .select('roomId name ownerName defaultPermission password pages snapshots updatedAt createdAt');

    const formatted = boards.map((board) => ({
      _id: board._id,
      roomId: board.roomId,
      name: board.name,
      ownerName: board.ownerName,
      defaultPermission: board.defaultPermission,
      hasPassword: Boolean(board.password),
      pagesCount: board.pages.length,
      snapshotsCount: board.snapshots.length,
      updatedAt: board.updatedAt,
      createdAt: board.createdAt,
    }));

    return res.status(200).json(formatted);
  } catch (error) {
    console.error('Fetch my boards error:', error.message);
    return res.status(500).json({ message: 'Failed to load your boards' });
  }
});

// POST /api/boards
router.post('/', protect, async (req, res) => {
  try {
    const { name, password = '', defaultPermission = 'editor' } = req.body;

    let roomId = generateRoomId();
    while (await Board.findOne({ roomId })) {
      roomId = generateRoomId();
    }

    const validPermission = ['editor', 'viewer'].includes(defaultPermission)
      ? defaultPermission
      : 'editor';

    const board = await Board.create({
      roomId,
      name: name && name.trim() ? name.trim() : 'Untitled Architecture',
      owner: req.user._id,
      ownerName: req.user.name,
      password: password.trim(),
      defaultPermission: validPermission,
      pages: [{ id: 'page-1', name: 'Page 1', elements: [] }],
      snapshots: [],
      messages: [],
    });

    return res.status(201).json({
      roomId: board.roomId,
      name: board.name,
      owner: board.owner,
      ownerName: board.ownerName,
      defaultPermission: board.defaultPermission,
      isLocked: Boolean(board.isLocked),
      isClosed: Boolean(board.isClosed),
      maxMembers: board.maxMembers || null,
      pauseEditing: Boolean(board.pauseEditing),
      hasPassword: Boolean(board.password),
      password: board.password,
      pages: board.pages,
      snapshots: board.snapshots,
      messages: board.messages,
      permission: 'editor',
    });
  } catch (error) {
    console.error('Create board error:', error.message);
    return res.status(500).json({ message: 'Failed to create board' });
  }
});

// POST /api/boards/:roomId/join
router.post('/:roomId/join', protect, async (req, res) => {
  try {
    const roomId = req.params.roomId.trim().toUpperCase();
    const { password = '' } = req.body;

    const board = await Board.findOne({ roomId });
    if (!board) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const currentUserId = String(req.user?._id || req.user?.id || '');
    const isOwner =
      Boolean(board.owner) &&
      String(board.owner) === currentUserId;

    const userEmailStr = (req.user?.email || '').trim().toLowerCase();
    const bannedList = Array.isArray(board.bannedUsers)
      ? board.bannedUsers.map((entry) => String(entry).trim())
      : [];
    const isBanned =
      !isOwner &&
      ((currentUserId && bannedList.includes(currentUserId)) ||
        (userEmailStr && bannedList.some((entry) => entry.toLowerCase() === userEmailStr)));

    if (isBanned) {
      return res.status(403).json({
        banned: true,
        message: 'You are banned from rejoining this room',
      });
    }

    if (Boolean(board.isClosed) && !isOwner) {
      return res.status(403).json({
        closed: true,
        roomName: board.name,
        message: 'This group is currently closed by the host',
      });
    }

    if (Boolean(board.isLocked) && !isOwner) {
      return res.status(403).json({
        locked: true,
        roomName: board.name,
        message: 'This room is currently locked by the host',
      });
    }

    const maxMembersCap =
      typeof board.maxMembers === 'number' && board.maxMembers > 0 ? board.maxMembers : null;

    if (maxMembersCap && !isOwner) {
      const currentUsers = initSocketHandler.getRoomUsers ? initSocketHandler.getRoomUsers(roomId) : [];
      const uniqueUserIds = new Set(currentUsers.map((u) => String(u.userId)));
      const alreadyInRoom = currentUserId && uniqueUserIds.has(currentUserId);
      if (!alreadyInRoom && uniqueUserIds.size >= maxMembersCap) {
        return res.status(403).json({
          full: true,
          roomName: board.name,
          message: 'This group has reached its maximum member limit',
        });
      }
    }

    if (board.password && !isOwner && password !== board.password) {
      return res.status(403).json({
        requiresPassword: true,
        roomName: board.name,
        message: password ? 'Incorrect room password' : 'This room requires a password',
      });
    }

    const storedRole =
      currentUserId &&
      board.memberPermissions &&
      typeof board.memberPermissions === 'object' &&
      ['editor', 'viewer'].includes(board.memberPermissions[currentUserId])
        ? board.memberPermissions[currentUserId]
        : null;

    let permission = board.defaultPermission;
    if (isOwner) {
      permission = 'editor';
    } else if (storedRole) {
      permission = storedRole;
    }

    return res.status(200).json({
      roomId: board.roomId,
      name: board.name,
      owner: board.owner,
      ownerName: board.ownerName,
      defaultPermission: board.defaultPermission,
      isLocked: Boolean(board.isLocked),
      isClosed: Boolean(board.isClosed),
      maxMembers: board.maxMembers || null,
      pauseEditing: Boolean(board.pauseEditing),
      hasPassword: Boolean(board.password),
      password: board.password,
      pages: board.pages,
      snapshots: board.snapshots,
      messages: board.messages,
      permission,
      isOwner,
    });
  } catch (error) {
    console.error('Join board error:', error.message);
    return res.status(500).json({ message: 'Failed to join room' });
  }
});

// PUT /api/boards/:roomId
router.put('/:roomId', protect, async (req, res) => {
  try {
    const roomId = req.params.roomId.trim().toUpperCase();
    const { name, pages, defaultPermission, password, isLocked, isClosed, maxMembers, pauseEditing } = req.body;

    const board = await Board.findOne({ roomId });
    if (!board) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const currentUserId = String(req.user?._id || req.user?.id || '');
    const isOwner =
      Boolean(board.owner) &&
      String(board.owner) === currentUserId;

    const hasGroupSettingsUpdate =
      defaultPermission !== undefined ||
      password !== undefined ||
      isLocked !== undefined ||
      isClosed !== undefined ||
      maxMembers !== undefined ||
      pauseEditing !== undefined;

    if (hasGroupSettingsUpdate && !isOwner) {
      return res.status(403).json({
        message: 'Unauthorized: only the room host can update Group Settings',
      });
    }

    if (typeof name === 'string' && name.trim()) {
      if (!isOwner) {
        return res.status(403).json({
          message: 'Unauthorized: only the room host can rename this room',
        });
      }
      board.name = name.trim();
    }

    if (Array.isArray(pages) && pages.length > 0) {
      board.pages = pages;
      board.markModified('pages');
    }

    if (isOwner) {
      if (defaultPermission && ['editor', 'viewer'].includes(defaultPermission)) {
        board.defaultPermission = defaultPermission;
      }

      if (typeof password === 'string') {
        board.password = password.trim();
      }

      if (typeof isLocked === 'boolean') {
        board.isLocked = isLocked;
      }

      if (typeof isClosed === 'boolean') {
        board.isClosed = isClosed;
      }

      if (maxMembers === null) {
        board.maxMembers = null;
      } else if (typeof maxMembers === 'number' && maxMembers >= 2 && maxMembers <= 20) {
        board.maxMembers = Math.floor(maxMembers);
      }

      if (typeof pauseEditing === 'boolean') {
        board.pauseEditing = pauseEditing;
      }
    }

    await board.save();

    const io = req.app.get('io');
    if (io) {
      if (typeof initSocketHandler.setRoomPauseState === 'function') {
        initSocketHandler.setRoomPauseState(board.roomId, Boolean(board.pauseEditing));
      }
      if (typeof initSocketHandler.buildRoomSettingsPayload === 'function') {
        io.to(board.roomId).emit(
          'room:settings-updated',
          initSocketHandler.buildRoomSettingsPayload(board, board.roomId)
        );
      }
    }

    return res.status(200).json({
      message: 'Board saved',
      roomId: board.roomId,
      name: board.name,
      defaultPermission: board.defaultPermission,
      isLocked: Boolean(board.isLocked),
      isClosed: Boolean(board.isClosed),
      maxMembers: board.maxMembers || null,
      pauseEditing: Boolean(board.pauseEditing),
      hasPassword: Boolean(board.password),
      password: board.password,
      updatedAt: board.updatedAt,
    });
  } catch (error) {
    console.error('Save board error:', error.message);
    return res.status(500).json({ message: 'Failed to save board' });
  }
});

// POST /api/boards/:roomId/snapshots
router.post('/:roomId/snapshots', protect, async (req, res) => {
  try {
    const roomId = req.params.roomId.trim().toUpperCase();
    const { name, pages } = req.body;

    const board = await Board.findOne({ roomId });
    if (!board) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const pagesToSave = Array.isArray(pages) && pages.length > 0 ? pages : board.pages;

    const newSnapshot = {
      id: crypto.randomUUID(),
      name: name && name.trim() ? name.trim() : `Snapshot ${board.snapshots.length + 1}`,
      createdBy: req.user.name,
      pages: JSON.parse(JSON.stringify(pagesToSave)),
      createdAt: new Date(),
    };

    board.snapshots.unshift(newSnapshot);
    board.markModified('snapshots');
    await board.save();

    return res.status(201).json({
      snapshot: newSnapshot,
      snapshots: board.snapshots,
    });
  } catch (error) {
    console.error('Create snapshot error:', error.message);
    return res.status(500).json({ message: 'Failed to create snapshot' });
  }
});

// POST /api/boards/:roomId/snapshots/:snapshotId/restore
router.post('/:roomId/snapshots/:snapshotId/restore', protect, async (req, res) => {
  try {
    const roomId = req.params.roomId.trim().toUpperCase();
    const { snapshotId } = req.params;

    const board = await Board.findOne({ roomId });
    if (!board) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const snapshot = board.snapshots.find((s) => s.id === snapshotId);
    if (!snapshot) {
      return res.status(404).json({ message: 'Snapshot not found' });
    }

    board.pages = JSON.parse(JSON.stringify(snapshot.pages));
    board.markModified('pages');
    await board.save();

    const io = req.app.get('io');
    if (io) {
      if (typeof initSocketHandler.setRoomPauseState === 'function') {
        initSocketHandler.setRoomPauseState(board.roomId, Boolean(board.pauseEditing));
      }
      if (typeof initSocketHandler.buildRoomSettingsPayload === 'function') {
        io.to(board.roomId).emit(
          'room:settings-updated',
          initSocketHandler.buildRoomSettingsPayload(board, board.roomId)
        );
      }
    }

    return res.status(200).json({
      message: 'Snapshot restored',
      pages: board.pages,
    });
  } catch (error) {
    console.error('Restore snapshot error:', error.message);
    return res.status(500).json({ message: 'Failed to restore snapshot' });
  }
});

// DELETE /api/boards/:roomId/snapshots/:snapshotId
router.delete('/:roomId/snapshots/:snapshotId', protect, async (req, res) => {
  try {
    const roomId = req.params.roomId.trim().toUpperCase();
    const { snapshotId } = req.params;

    const board = await Board.findOne({ roomId });
    if (!board) {
      return res.status(404).json({ message: 'Room not found' });
    }

    board.snapshots = board.snapshots.filter((s) => s.id !== snapshotId);
    board.markModified('snapshots');
    await board.save();

    const io = req.app.get('io');
    if (io) {
      if (typeof initSocketHandler.setRoomPauseState === 'function') {
        initSocketHandler.setRoomPauseState(board.roomId, Boolean(board.pauseEditing));
      }
      if (typeof initSocketHandler.buildRoomSettingsPayload === 'function') {
        io.to(board.roomId).emit(
          'room:settings-updated',
          initSocketHandler.buildRoomSettingsPayload(board, board.roomId)
        );
      }
    }

    return res.status(200).json({
      snapshots: board.snapshots,
    });
  } catch (error) {
    console.error('Delete snapshot error:', error.message);
    return res.status(500).json({ message: 'Failed to delete snapshot' });
  }
});

// DELETE /api/boards/:roomId
router.delete('/:roomId', protect, async (req, res) => {
  try {
    const roomId = req.params.roomId.trim().toUpperCase();
    const board = await Board.findOne({ roomId });

    if (!board) {
      return res.status(404).json({ message: 'Room not found' });
    }

    if (!board.owner || board.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the board owner can delete this board' });
    }

    await board.deleteOne();

    return res.status(200).json({ message: 'Board deleted successfully' });
  } catch (error) {
    console.error('Delete board error:', error.message);
    return res.status(500).json({ message: 'Failed to delete board' });
  }
});

module.exports = router;