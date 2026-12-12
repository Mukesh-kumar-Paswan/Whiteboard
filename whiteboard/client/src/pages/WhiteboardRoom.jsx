import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import CanvasBoard from '../components/canvas/CanvasBoard';
import { TECH_NODE_PRESETS } from '../components/canvas/TechNode';
import TopBar from '../components/toolbar/TopBar';
import LeftToolbar from '../components/toolbar/LeftToolbar';
import BottomBar from '../components/toolbar/BottomBar';
import ShareModal from '../components/modals/ShareModal';
import GroupSettingsModal from '../components/modals/GroupSettingsModal';
import SnapshotsModal from '../components/modals/SnapshotsModal';
import ChatDrawer from '../components/modals/ChatDrawer';

const clonePages = (pages) => JSON.parse(JSON.stringify(pages));

export default function WhiteboardRoom() {
  const { roomId: rawRoomId } = useParams();
  const roomId = (rawRoomId || '').trim().toUpperCase();
  const location = useLocation();
  const navigate = useNavigate();

  const { user } = useAuth();
  const currentUserId = String(user?._id || user?.id || '');
  const { socket, isConnected } = useSocket();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();

  const stageRef = useRef(null);
  const fileInputRef = useRef(null);
  const isChatOpenRef = useRef(false);
  const prevUsersRef = useRef(null);

  // Room loading & access gate state
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [passwordRoomName, setPasswordRoomName] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Board data state
  const [boardMeta, setBoardMeta] = useState({
    name: 'Untitled Architecture',
    defaultPermission: 'editor',
    isLocked: false,
    isClosed: false,
    maxMembers: null,
    pauseEditing: false,
    hasPassword: false,
    password: '',
    isOwner: false,
  });
  const [permission, setPermission] = useState('editor');
  const [pages, setPages] = useState([{ id: 'page-1', name: 'Page 1', elements: [] }]);
  const [activePageId, setActivePageId] = useState('page-1');
  const [snapshots, setSnapshots] = useState([]);
  const [messages, setMessages] = useState([]);

  // Collaboration state
  const [roomUsers, setRoomUsers] = useState([]);
  const [cursors, setCursors] = useState({});
  const [remoteLasers, setRemoteLasers] = useState({});

  const [canvasBg, setCanvasBg] = useState(() => {
    return theme === 'dark' ? '#13121A' : '#FAF7F0';
  });

  // Canvas & tool state
  const [activeTool, setActiveTool] = useState('select');
  const [selectMode, setSelectMode] = useState('single');
  const [laserColor, setLaserColor] = useState('#FF4D4F');
  const [strokeColor, setStrokeColor] = useState(() => {
    return theme === 'dark' ? '#F1EFEA' : '#1E1B2E';
  });
  const [fillColor, setFillColor] = useState('transparent');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [strokeStyle, setStrokeStyle] = useState('solid');
  const [cornerRadius, setCornerRadius] = useState(8);
  const [opacity, setOpacity] = useState(1);
  const [textSize, setTextSize] = useState(32);
  const [textFont, setTextFont] = useState("'Patrick Hand', cursive");
  const [textAlign, setTextAlign] = useState('left');
  const [textBold, setTextBold] = useState(false);
  const [textItalic, setTextItalic] = useState(false);
  const [textUnderline, setTextUnderline] = useState(false);
  const [arrowCurve, setArrowCurve] = useState('straight');
  const [arrowHeads, setArrowHeads] = useState('end');
  const [bendOffset, setBendOffset] = useState(50);
  const [selectedIds, setSelectedIds] = useState([]);
  const selectedId = selectedIds.length === 1 ? selectedIds[0] : null;
  const setSelectedId = useCallback((id) => {
    setSelectedIds(id ? [id] : []);
  }, []);

  const handleSelectTool = useCallback((toolId) => {
    setActiveTool(toolId);
    if (toolId !== 'select') {
      setSelectedIds([]);
    }
  }, []);
  const [stageScale, setStageScale] = useState(1);
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [isFlowPlaying, setIsFlowPlaying] = useState(false);
  const [flowSpeed, setFlowSpeed] = useState(1);
  const [saveStatus, setSaveStatus] = useState('saved');

  // Undo / Redo stacks
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  // Modals, Menu & Chat Drawer (mutually exclusive)
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isGroupSettingsOpen, setIsGroupSettingsOpen] = useState(false);
  const [isSnapshotsOpen, setIsSnapshotsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatDrawerTab, setChatDrawerTab] = useState('chat');
  const [unreadCount, setUnreadCount] = useState(0);

  const handleToggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => {
      const next = !prev;
      if (next) setIsChatOpen(false);
      return next;
    });
  }, []);

  const handleToggleChat = useCallback(() => {
    setIsChatOpen((prev) => {
      const next = !prev;
      if (next) setIsMenuOpen(false);
      return next;
    });
  }, []);

  const handleOpenMembersTab = useCallback(() => {
    setIsMenuOpen(false);
    setChatDrawerTab('members');
    setIsChatOpen(true);
  }, []);

  const isReadOnly =
    permission === 'viewer' || (Boolean(boardMeta.pauseEditing) && !boardMeta.isOwner);

  const boardMetaRef = useRef(boardMeta);
  const userIdentityRef = useRef({ name: user?.name, email: user?.email });
  const activePageIdRef = useRef(activePageId);
  useEffect(() => {
    boardMetaRef.current = boardMeta;
  }, [boardMeta]);
  useEffect(() => {
    userIdentityRef.current = { name: user?.name, email: user?.email };
  }, [user?.name, user?.email]);
  useEffect(() => {
    activePageIdRef.current = activePageId;
  }, [activePageId]);

  useEffect(() => {
    if (isReadOnly) {
      setSelectedIds([]);
      setActiveTool((curr) => (curr === 'pan' || curr === 'laser' ? curr : 'pan'));
    }
  }, [isReadOnly]);

  const handleToggleTheme = useCallback(() => {
    const next = theme === 'light' ? 'dark' : 'light';
    toggleTheme();
    addToast(next === 'dark' ? 'Switched to Dark Mode' : 'Switched to Light Mode', 'info');
    setCanvasBg(next === 'dark' ? '#13121A' : '#FAF7F0');
    setStrokeColor((c) => {
      if (next === 'dark' && c.toLowerCase() === '#1e1b2e') return '#F1EFEA';
      if (next === 'light' && c.toLowerCase() === '#f1efea') return '#1E1B2E';
      return c;
    });
  }, [theme, toggleTheme, addToast]);

  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
    if (isChatOpen) setUnreadCount(0);
  }, [isChatOpen]);

  const hydrateBoard = useCallback((data) => {
    const loadedPages =
      Array.isArray(data.pages) && data.pages.length > 0
        ? data.pages
        : [{ id: 'page-1', name: 'Page 1', elements: [] }];

    setBoardMeta({
      name: data.name || 'Untitled Architecture',
      defaultPermission: data.defaultPermission || 'editor',
      isLocked: Boolean(data.isLocked),
      isClosed: Boolean(data.isClosed),
      maxMembers: data.maxMembers || null,
      pauseEditing: Boolean(data.pauseEditing),
      hasPassword: Boolean(data.hasPassword),
      password: data.password || '',
      isOwner: Boolean(data.isOwner) || Boolean(currentUserId && data.owner && String(data.owner) === currentUserId),
    });
    setPermission(data.permission || 'editor');
    setPages(loadedPages);
    setActivePageId(loadedPages[0].id);
    setSnapshots(Array.isArray(data.snapshots) ? data.snapshots : []);
    setMessages(Array.isArray(data.messages) ? data.messages : []);
    setUndoStack([]);
    setRedoStack([]);
    setNeedsPassword(false);
    setLoadError('');
    setLoading(false);
  }, [currentUserId]);

  const joinRoomViaApi = useCallback(
    async (pwd = '') => {
      setLoading(true);
      setPasswordError('');
      try {
        const { data } = await api.post(`/boards/${roomId}/join`, {
          password: pwd,
        });
        hydrateBoard(data);
      } catch (err) {
        const res = err.response;
        if (res?.status === 403 && res.data?.requiresPassword) {
          setNeedsPassword(true);
          setPasswordRoomName(res.data.roomName || roomId);
          setPasswordError(pwd ? res.data.message || 'Incorrect password' : '');
          setLoading(false);
          return;
        }
        if (res?.status === 403 && (res.data?.banned || res.data?.closed || res.data?.full || res.data?.locked)) {
          const msg = res.data.message || 'Unable to join room';
          addToast(msg, 'error');
          setLoadError(msg);
          setLoading(false);
          return;
        }
        setLoadError(res?.data?.message || 'Failed to load room');
        setLoading(false);
      }
    },
    [roomId, hydrateBoard]
  );

  // Initial board load
  useEffect(() => {
    const initialBoard = location.state?.initialBoard;
    if (initialBoard && initialBoard.roomId === roomId) {
      hydrateBoard(initialBoard);
      return;
    }
    joinRoomViaApi(location.state?.password || '');
  }, [roomId, location.state, hydrateBoard, joinRoomViaApi]);

  // Socket.io room join & listeners (ONLY depends on roomId & authenticated userId)
  useEffect(() => {
    if (!socket || !isConnected || loading || needsPassword || loadError || !currentUserId) return;

    socket.emit(
      'join-room',
      {
        roomId,
        userId: currentUserId,
        userName: userIdentityRef.current.name,
        userEmail: userIdentityRef.current.email || '',
        activePageId: activePageIdRef.current,
      },
      (ack) => {
        if (ack && ack.success === false && ack.error) {
          addToast(ack.error, 'error');
        }
      }
    );

    const handleRoomUsers = (users) => {
      const nextMap = new Map(users.map((u) => [u.socketId, u]));
      if (prevUsersRef.current !== null) {
        for (const [sid, u] of nextMap.entries()) {
          if (!prevUsersRef.current.has(sid) && String(u.userId) !== currentUserId) {
            addToast(`${u.userName || 'A collaborator'} joined the board`, 'info');
          }
        }
        for (const [sid, prevU] of prevUsersRef.current.entries()) {
          if (!nextMap.has(sid) && String(prevU.userId) !== currentUserId) {
            addToast(`${prevU.userName || 'A collaborator'} left the board`, 'info');
          }
        }
      }
      prevUsersRef.current = nextMap;
      setRoomUsers(users);
    };

    const handleCursorUpdate = (cursor) => {
      setCursors((prev) => ({ ...prev, [cursor.socketId]: cursor }));
    };

    const handleCursorRemove = ({ socketId }) => {
      setCursors((prev) => {
        const next = { ...prev };
        delete next[socketId];
        return next;
      });
    };

    const handleCanvasSync = ({ pages: syncedPages }) => {
      if (!Array.isArray(syncedPages) || syncedPages.length === 0) return;
      setPages(syncedPages);
      setActivePageId((curr) =>
        syncedPages.some((p) => p.id === curr) ? curr : syncedPages[0].id
      );
    };

    const handleMetaSync = (payload = {}) => {
      const prev = boardMetaRef.current;
      const nextName = payload.name ?? payload.title ?? prev.name;
      const nextDefaultPerm = payload.defaultPermission ?? payload.defaultRole ?? prev.defaultPermission;
      const nextHasPwd = payload.hasPassword ?? prev.hasPassword;
      const nextLocked = payload.isLocked ?? prev.isLocked;
      const nextClosed = payload.isClosed ?? prev.isClosed;
      const nextMax = payload.maxMembers !== undefined ? payload.maxMembers : prev.maxMembers;
      const nextPaused = payload.pauseEditing ?? payload.isEditingPaused ?? prev.pauseEditing;

      if (!prev.isOwner) {
        if (nextPaused !== prev.pauseEditing) {
          addToast(
            nextPaused ? 'Host paused editing for members' : 'Host reopened editing',
            'info'
          );
        } else if (nextClosed !== prev.isClosed) {
          addToast(
            nextClosed
              ? 'Host closed the group to new joiners'
              : 'Host reopened the group to new joiners',
            'info'
          );
        } else if (nextName !== prev.name) {
          addToast(`Host renamed board to '${nextName}'`, 'info');
        } else if (
          nextDefaultPerm !== prev.defaultPermission ||
          nextMax !== prev.maxMembers ||
          nextHasPwd !== prev.hasPassword
        ) {
          addToast('Room settings updated by host', 'info');
        }
      }

      setBoardMeta((curr) => ({
        ...curr,
        name: nextName,
        defaultPermission: nextDefaultPerm,
        hasPassword: nextHasPwd,
        isLocked: nextLocked,
        isClosed: nextClosed,
        maxMembers: nextMax,
        pauseEditing: nextPaused,
      }));

      if (Array.isArray(payload.members)) {
        setRoomUsers(payload.members);
      }
    };

    const handleReceiveMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
      if (!isChatOpenRef.current) {
        setUnreadCount((c) => c + 1);
      }
    };

    const handleLaserSync = ({ socketId, points, pageId, color }) => {
      setRemoteLasers((prev) => ({
        ...prev,
        [socketId]: { points, pageId, color: color || '#FF4D4F', updatedAt: Date.now() },
      }));
      setTimeout(() => {
        setRemoteLasers((prev) => {
          const entry = prev[socketId];
          if (!entry || Date.now() - entry.updatedAt < 1450) return prev;
          const next = { ...prev };
          delete next[socketId];
          return next;
        });
      }, 1500);
    };

    const handleFlowSync = ({ isFlowPlaying: nextFlow, flowSpeed: nextSpeed, triggeredBy }) => {
      setIsFlowPlaying(Boolean(nextFlow));
      if (nextSpeed) setFlowSpeed(nextSpeed);
      if (triggeredBy) {
        addToast(
          `${triggeredBy} ${nextFlow ? 'started' : 'stopped'} Data Flow`,
          'info'
        );
      }
    };

    const handleJoinError = ({ banned, closed, full, message }) => {
      const msg = message || 'Unable to join room';
      addToast(msg, 'error');
      if (banned || closed || full) {
        navigate('/dashboard', { replace: true });
      } else {
        setLoadError(msg);
      }
    };

    const handleRoomClosedByHost = ({ message }) => {
      addToast(message || 'This group has been closed because the host left', 'error');
      navigate('/dashboard', { replace: true });
    };

    const handleRoomJoined = ({ permission: serverPerm, isOwner: serverIsOwner, name: serverName }) => {
      if (serverPerm) {
        setPermission(serverPerm);
      }
      setBoardMeta((prev) => ({
        ...prev,
        isOwner: typeof serverIsOwner === 'boolean' ? serverIsOwner : prev.isOwner,
        name: serverName || prev.name,
      }));
    };

    const handleMemberRoleUpdated = ({ permission: nextPermission }) => {
      if (!nextPermission) return;
      setPermission(nextPermission);
      addToast(
        nextPermission === 'viewer'
          ? 'Your role was changed to Viewer (Read Only) by the host'
          : 'Your role was changed to Editor (Can Draw) by the host',
        'info'
      );
    };

    const handleMemberKicked = ({ message }) => {
      addToast(message || 'You have been removed from this room by the host', 'error');
      navigate('/dashboard', { replace: true });
    };

    socket.on('room-users', handleRoomUsers);
    socket.on('cursor-update', handleCursorUpdate);
    socket.on('cursor-remove', handleCursorRemove);
    socket.on('laser-pointer-sync', handleLaserSync);
    socket.on('flow-sync', handleFlowSync);
    socket.on('canvas-sync', handleCanvasSync);
    socket.on('board-meta-sync', handleMetaSync);
    socket.on('room:settings-updated', handleMetaSync);
    socket.on('receive-message', handleReceiveMessage);
    socket.on('join-error', handleJoinError);
    socket.on('room:joined', handleRoomJoined);
    socket.on('room:closed-by-host', handleRoomClosedByHost);
    socket.on('member:role-updated', handleMemberRoleUpdated);
    socket.on('member:kicked', handleMemberKicked);

    return () => {
      socket.emit('leave-room', { roomId });
      socket.off('room-users', handleRoomUsers);
      socket.off('cursor-update', handleCursorUpdate);
      socket.off('cursor-remove', handleCursorRemove);
      socket.off('laser-pointer-sync', handleLaserSync);
      socket.off('flow-sync', handleFlowSync);
      socket.off('canvas-sync', handleCanvasSync);
      socket.off('board-meta-sync', handleMetaSync);
      socket.off('room:settings-updated', handleMetaSync);
      socket.off('receive-message', handleReceiveMessage);
      socket.off('join-error', handleJoinError);
      socket.off('room:joined', handleRoomJoined);
      socket.off('room:closed-by-host', handleRoomClosedByHost);
      socket.off('member:role-updated', handleMemberRoleUpdated);
      socket.off('member:kicked', handleMemberKicked);
    };
  }, [socket, isConnected, loading, needsPassword, loadError, currentUserId, roomId]);

  const activePage = useMemo(() => {
    return pages.find((p) => p.id === activePageId) || pages[0];
  }, [pages, activePageId]);

  const activeElements = activePage?.elements || [];

  const syncPages = useCallback(
    (nextPages, pushHistory = true) => {
      if (isReadOnly) return;
      if (pushHistory) {
        setUndoStack((prev) => [...prev.slice(-29), clonePages(pages)]);
        setRedoStack([]);
      }
      setPages(nextPages);
      socket?.emit('canvas-update', { roomId, pages: nextPages });
    },
    [isReadOnly, pages, socket, roomId]
  );

  const handleElementsChange = useCallback(
    (nextElements, commitHistory = true) => {
      const nextPages = pages.map((page) =>
        page.id === activePage.id ? { ...page, elements: nextElements } : page
      );
      syncPages(nextPages, commitHistory);
    },
    [pages, activePage, syncPages]
  );

  const handleUndo = useCallback(() => {
    if (isReadOnly || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, clonePages(pages)]);
    setPages(previous);
    setSelectedId(null);
    socket?.emit('canvas-update', { roomId, pages: previous });
  }, [isReadOnly, undoStack, pages, socket, roomId]);

  const handleRedo = useCallback(() => {
    if (isReadOnly || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, clonePages(pages)]);
    setPages(next);
    setSelectedId(null);
    socket?.emit('canvas-update', { roomId, pages: next });
  }, [isReadOnly, redoStack, pages, socket, roomId]);

  const selectedElement = useMemo(() => {
    return selectedId ? activeElements.find((el) => el.id === selectedId) || null : null;
  }, [activeElements, selectedId]);

  const handleUpdateSelected = useCallback(
    (patch) => {
      if (isReadOnly || selectedIds.length === 0) return;
      const selectedSet = new Set(selectedIds);
      const nextElements = activeElements.map((el) =>
        selectedSet.has(el.id) ? { ...el, ...patch } : el
      );
      handleElementsChange(nextElements, true);
    },
    [isReadOnly, selectedIds, activeElements, handleElementsChange]
  );

  const handleBringForward = useCallback(() => {
    if (isReadOnly || !selectedId) return;
    const idx = activeElements.findIndex((el) => el.id === selectedId);
    if (idx === -1 || idx === activeElements.length - 1) return;
    const next = [...activeElements];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    handleElementsChange(next, true);
  }, [isReadOnly, selectedId, activeElements, handleElementsChange]);

  const handleSendBackward = useCallback(() => {
    if (isReadOnly || !selectedId) return;
    const idx = activeElements.findIndex((el) => el.id === selectedId);
    if (idx <= 0) return;
    const next = [...activeElements];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    handleElementsChange(next, true);
  }, [isReadOnly, selectedId, activeElements, handleElementsChange]);

  const handleDuplicateSelected = useCallback(() => {
    if (isReadOnly || selectedIds.length === 0) return;
    const selectedSet = new Set(selectedIds);
    const clones = activeElements
      .filter((el) => selectedSet.has(el.id))
      .map((el) => {
        const clone = JSON.parse(JSON.stringify(el));
        clone.id = `el-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        if (typeof clone.x === 'number') clone.x += 20;
        if (typeof clone.y === 'number') clone.y += 20;
        if (Array.isArray(clone.points)) {
          clone.points = clone.points.map((v) => v + 20);
        }
        return clone;
      });
    if (clones.length === 0) return;
    handleElementsChange([...activeElements, ...clones], true);
    setSelectedIds(clones.map((c) => c.id));
    addToast(clones.length > 1 ? `Duplicated ${clones.length} items` : 'Element duplicated', 'info');
  }, [isReadOnly, selectedIds, activeElements, handleElementsChange, addToast]);

  const placeImageFile = useCallback(
    (file) => {
      if (isReadOnly || !file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const src = reader.result;
        const img = new window.Image();
        img.onload = () => {
          const maxDim = 360;
          const scale = Math.min(1, maxDim / Math.max(img.width || 240, img.height || 180));
          const width = Math.max(60, Math.round((img.width || 240) * scale));
          const height = Math.max(40, Math.round((img.height || 180) * scale));

          const stage = stageRef.current;
          const viewCenterX = stage ? (stage.width() / 2 - stagePos.x) / stageScale : 400;
          const viewCenterY = stage ? (stage.height() / 2 - stagePos.y) / stageScale : 300;

          const newImgEl = {
            id: `img-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
            type: 'image',
            src,
            x: Math.round(viewCenterX - width / 2),
            y: Math.round(viewCenterY - height / 2),
            width,
            height,
            cornerRadius: 0,
            opacity: 1,
          };
          handleElementsChange([...activeElements, newImgEl], true);
          setSelectedId(newImgEl.id);
          setActiveTool('select');
          addToast('Image added to canvas!', 'success');
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    },
    [isReadOnly, stagePos.x, stagePos.y, stageScale, activeElements, handleElementsChange, addToast]
  );

  // Clipboard image paste (Ctrl+V)
  useEffect(() => {
    const handlePaste = (e) => {
      if (isReadOnly) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            placeImageFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isReadOnly, placeImageFile]);

  const handleToggleFlow = useCallback(() => {
    if (isReadOnly) return;
    setIsFlowPlaying((prev) => {
      const next = !prev;
      socket?.emit('flow-toggle', { roomId, isFlowPlaying: next, flowSpeed });
      return next;
    });
  }, [isReadOnly, socket, roomId, flowSpeed]);

  const handleChangeFlowSpeed = useCallback(
    (nextSpeed) => {
      if (isReadOnly) return;
      setFlowSpeed(nextSpeed);
      socket?.emit('flow-toggle', { roomId, isFlowPlaying, flowSpeed: nextSpeed });
    },
    [isReadOnly, socket, roomId, isFlowPlaying]
  );

  const handleDeleteSelected = useCallback(() => {
    if (isReadOnly || selectedIds.length === 0) return;
    const selectedSet = new Set(selectedIds);
    const nextElements = activeElements.filter((el) => !selectedSet.has(el.id));
    handleElementsChange(nextElements, true);
    setSelectedIds([]);
  }, [isReadOnly, selectedIds, activeElements, handleElementsChange]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }

      if (e.code === 'Space') {
        if (!isReadOnly) {
          e.preventDefault();
          handleToggleFlow();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        if (selectedIds.length > 0 && !isReadOnly) {
          e.preventDefault();
          handleDuplicateSelected();
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length > 0 && !isReadOnly) {
          e.preventDefault();
          handleDeleteSelected();
        }
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'k') {
        handleSelectTool('laser');
        return;
      }

      if (isReadOnly) return;

      if (key === 'i') {
        fileInputRef.current?.click();
        return;
      }

      const toolMap = {
        v: 'select',
        1: 'select',
        h: 'pan',
        2: 'pan',
        p: 'pencil',
        3: 'pencil',
        r: 'rect',
        4: 'rect',
        d: 'diamond',
        5: 'diamond',
        c: 'circle',
        6: 'circle',
        a: 'arrow',
        7: 'arrow',
        l: 'line',
        8: 'line',
        t: 'text',
        9: 'text',
        e: 'eraser',
        0: 'eraser',
      };
      if (toolMap[key]) {
        handleSelectTool(toolMap[key]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleSelectTool,
    handleToggleFlow,
    selectedIds,
    isReadOnly,
  ]);

  const handleAddTechNode = (techType) => {
    if (isReadOnly) return;
    const preset = TECH_NODE_PRESETS[techType] || TECH_NODE_PRESETS.server;
    const stage = stageRef.current;

    const viewCenterX = stage
      ? (stage.width() / 2 - stagePos.x) / stageScale
      : 400;
    const viewCenterY = stage
      ? (stage.height() / 2 - stagePos.y) / stageScale
      : 300;

    const offset = (activeElements.length % 5) * 24 - 48;
    const newNode = {
      id: `tech-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
      type: 'tech',
      techType: preset.techType,
      label: preset.label,
      subtitle: preset.subtitle,
      x: Math.round(viewCenterX - preset.width / 2 + offset),
      y: Math.round(viewCenterY - preset.height / 2 + offset),
      width: preset.width,
      height: preset.height,
      stroke: preset.accent,
      fill: '#0F172A',
    };

    handleElementsChange([...activeElements, newNode], true);
    setSelectedId(newNode.id);
    setActiveTool('select');
  };

  // Multi-page actions
  const handleAddPage = () => {
    if (isReadOnly) return;
    const newPage = {
      id: `page-${Date.now()}`,
      name: `Page ${pages.length + 1}`,
      elements: [],
    };
    const nextPages = [...pages, newPage];
    syncPages(nextPages, true);
    setActivePageId(newPage.id);
    setSelectedId(null);
  };

  const handleDeletePage = (pageId) => {
    if (isReadOnly || pages.length <= 1) return;
    const nextPages = pages.filter((p) => p.id !== pageId);
    syncPages(nextPages, true);
    if (activePageId === pageId) {
      setActivePageId(nextPages[0].id);
    }
    setSelectedId(null);
  };

  const handleClearPage = () => {
    if (isReadOnly || activeElements.length === 0) return;
    if (!window.confirm(`Clear all elements on "${activePage.name}"?`)) return;
    handleElementsChange([], true);
    setSelectedId(null);
    addToast('Canvas cleared', 'warning');
  };

  // Save & Meta actions
  const handleManualSave = async () => {
    if (isReadOnly) return;
    setSaveStatus('saving');
    try {
      await api.put(`/boards/${roomId}`, { name: boardMeta.name, pages });
      addToast('Sketch saved to cloud!', 'success');
    } catch (err) {
      console.error('Manual save failed:', err);
      addToast('Failed to save sketch', 'error');
    } finally {
      setSaveStatus('saved');
    }
  };

  const handleRenameBoard = async (newName) => {
    if (!boardMeta.isOwner) return;
    const prevName = boardMeta.name;
    setBoardMeta((prev) => ({ ...prev, name: newName }));
    try {
      await api.put(`/boards/${roomId}`, { name: newName });
      addToast(`Renamed board to '${newName}'`, 'success');
    } catch (err) {
      console.error('Rename failed:', err);
      setBoardMeta((prev) => ({ ...prev, name: prevName }));
      addToast(err.response?.data?.message || 'Failed to rename board', 'error');
    }
  };

  const handleSaveSettings = async ({
    defaultPermission,
    password,
    isClosed,
    maxMembers,
    pauseEditing,
  }) => {
    const { data } = await api.put(`/boards/${roomId}`, {
      defaultPermission,
      password,
      isClosed,
      maxMembers,
      pauseEditing,
    });
    setBoardMeta((prev) => ({
      ...prev,
      defaultPermission: data.defaultPermission,
      isLocked: Boolean(data.isLocked),
      isClosed: Boolean(data.isClosed),
      maxMembers: data.maxMembers || null,
      pauseEditing: Boolean(data.pauseEditing),
      hasPassword: data.hasPassword,
      password: data.password || '',
    }));
    addToast('Group settings updated', 'success');
  };

  const handleUpdateMemberRole = useCallback(
    (member, nextRole) => {
      if (!boardMeta.isOwner || !socket) return;
      socket.emit('member:role-updated', {
        roomId,
        targetSocketId: member.socketId,
        targetUserId: member.userId,
        permission: nextRole,
      });
      addToast(
        `${member.userName || 'Member'} is now ${nextRole === 'viewer' ? 'Viewer' : 'Editor'}`,
        'info'
      );
    },
    [boardMeta.isOwner, socket, roomId, addToast]
  );

  const handleKickMember = useCallback(
    (member) => {
      if (!boardMeta.isOwner || !socket) return;
      socket.emit('member:kick', {
        roomId,
        targetSocketId: member.socketId,
        targetUserId: member.userId,
      });
      addToast(`Removed and banned ${member.userName || 'member'}`, 'warning');
    },
    [boardMeta.isOwner, socket, roomId, addToast]
  );

  // Snapshots actions
  const handleCreateSnapshot = async (name) => {
    const { data } = await api.post(`/boards/${roomId}/snapshots`, {
      name,
      pages,
      createdBy: user?.name || 'Guest',
    });
    setSnapshots(data.snapshots || []);
    addToast('Version snapshot saved!', 'success');
  };

  const handleRestoreSnapshot = async (snapshotId) => {
    const { data } = await api.post(`/boards/${roomId}/snapshots/${snapshotId}/restore`);
    if (Array.isArray(data.pages) && data.pages.length > 0) {
      setPages(data.pages);
      setActivePageId(data.pages[0].id);
      setSelectedId(null);
      socket?.emit('snapshot-restored', { roomId, pages: data.pages });
      addToast('Snapshot restored!', 'info');
    }
  };

  const handleDeleteSnapshot = async (snapshotId) => {
    const { data } = await api.delete(`/boards/${roomId}/snapshots/${snapshotId}`);
    setSnapshots(data.snapshots || []);
    addToast('Snapshot deleted', 'warning');
  };

  // Export PNG
  const handleExportPng = () => {
    const stage = stageRef.current;
    if (!stage) return;
    setSelectedId(null);

    requestAnimationFrame(() => {
      const uri = stage.toDataURL({ pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `${(boardMeta.name || 'archboard').replace(/\s+/g, '_')}.png`;
      link.href = uri;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast('Sketch exported!', 'success');
    });
  };

  // Zoom controls
  const handleZoomIn = () => setStageScale((s) => Math.min(3, Number((s * 1.15).toFixed(2))));
  const handleZoomOut = () => setStageScale((s) => Math.max(0.25, Number((s / 1.15).toFixed(2))));
  const handleResetView = () => {
    setStageScale(1);
    setStagePos({ x: 0, y: 0 });
  };

  const handleCursorMove = ({ x, y }) => {
    socket?.emit('cursor-move', { roomId, x, y, pageId: activePageId });
  };

  const handleLaserMove = (points) => {
    socket?.emit('laser-pointer', { roomId, points, pageId: activePageId, color: laserColor });
  };

  const handleSendMessage = ({ type, text, audioData }) => {
    socket?.emit('send-message', { roomId, type, text, audioData });
  };

  // Password Gate UI
  if (needsPassword) {
    return (
      <div className="sketch-paper flex h-screen w-screen items-center justify-center px-4">
        <div className="sketch-card w-full max-w-sm p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="sketch-btn flex h-10 w-10 items-center justify-center bg-[#ffb703]/25 text-[#b45309] dark:text-[#ffb703]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Password Required</h1>
              <p className="text-xs font-bold text-[var(--ink-muted)]">{passwordRoomName}</p>
            </div>
          </div>

          {passwordError && (
            <div className="mb-3 rounded-xl border-2 border-[#ff6b6b] bg-[#ff6b6b]/15 px-3 py-2 text-xs font-bold text-[#e03131] dark:text-[#ff8787]">
              {passwordError}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              joinRoomViaApi(passwordInput);
            }}
            className="space-y-4"
          >
            <input
              type="password"
              autoFocus
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter room password"
              required
              className="sketch-input w-full px-3 py-2.5 text-sm font-bold"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="sketch-btn flex-1 bg-[var(--surface)] py-2 text-xs font-bold hover:bg-[var(--hover-bg)]"
              >
                Back
              </button>
              <button
                type="submit"
                className="sketch-btn flex-1 bg-[var(--accent)] py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
              >
                Unlock Room
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Loading UI
  if (loading) {
    return (
      <div className="sketch-paper flex h-screen w-screen items-center justify-center">
        <div className="sketch-island flex items-center gap-3 px-5 py-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
          <span className="font-hand text-base font-bold">Joining room {roomId}...</span>
        </div>
      </div>
    );
  }

  // Error UI
  if (loadError) {
    return (
      <div className="sketch-paper flex h-screen w-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="sketch-card p-6">
          <p className="mb-4 text-base font-bold">{loadError}</p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="sketch-btn mx-auto flex items-center gap-1.5 bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/svg+xml,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) placeImageFile(file);
          e.target.value = '';
        }}
      />

      <main className="relative h-full w-full">
        <CanvasBoard
          stageRef={stageRef}
          elements={activeElements}
          onElementsChange={handleElementsChange}
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          selectMode={selectMode}
          laserColor={laserColor}
          strokeColor={strokeColor}
          fillColor={fillColor}
          strokeWidth={strokeWidth}
          strokeStyle={strokeStyle}
          cornerRadius={cornerRadius}
          opacity={opacity}
          textSize={textSize}
          textFont={textFont}
          textAlign={textAlign}
          textBold={textBold}
          textItalic={textItalic}
          textUnderline={textUnderline}
          arrowCurve={arrowCurve}
          arrowHeads={arrowHeads}
          bendOffset={bendOffset}
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          stageScale={stageScale}
          setStageScale={setStageScale}
          stagePos={stagePos}
          setStagePos={setStagePos}
          isFlowPlaying={isFlowPlaying}
          flowSpeed={flowSpeed}
          isReadOnly={isReadOnly}
          cursors={cursors}
          remoteLasers={remoteLasers}
          activePageId={activePageId}
          onCursorMove={handleCursorMove}
          onLaserMove={handleLaserMove}
          theme={theme}
          canvasBg={canvasBg}
        />
      </main>

      <TopBar
        boardName={boardMeta.name}
        onRenameBoard={handleRenameBoard}
        roomId={roomId}
        activeTool={activeTool}
        setActiveTool={handleSelectTool}
        onTriggerImageUpload={() => fileInputRef.current?.click()}
        onAddTechNode={handleAddTechNode}
        isFlowPlaying={isFlowPlaying}
        flowSpeed={flowSpeed}
        onToggleFlow={handleToggleFlow}
        onChangeFlowSpeed={handleChangeFlowSpeed}
        onOpenSnapshots={() => setIsSnapshotsOpen(true)}
        onExportPng={handleExportPng}
        onOpenShare={() => setIsShareOpen(true)}
        onOpenGroupSettings={() => setIsGroupSettingsOpen(true)}
        onOpenMembersTab={handleOpenMembersTab}
        isOwner={boardMeta.isOwner}
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
        onToggleMenu={handleToggleMenu}
        onManualSave={handleManualSave}
        saveStatus={saveStatus}
        onClearPage={handleClearPage}
        roomUsers={roomUsers}
        isReadOnly={isReadOnly}
        onBackToDashboard={() => navigate('/dashboard')}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        canvasBg={canvasBg}
        onChangeCanvasBg={setCanvasBg}
      />

      <LeftToolbar
        activeTool={activeTool}
        selectMode={selectMode}
        setSelectMode={setSelectMode}
        laserColor={laserColor}
        setLaserColor={setLaserColor}
        selectedElement={selectedElement}
        selectedIds={selectedIds}
        strokeColor={strokeColor}
        setStrokeColor={setStrokeColor}
        fillColor={fillColor}
        setFillColor={setFillColor}
        strokeWidth={strokeWidth}
        setStrokeWidth={setStrokeWidth}
        strokeStyle={strokeStyle}
        setStrokeStyle={setStrokeStyle}
        cornerRadius={cornerRadius}
        setCornerRadius={setCornerRadius}
        opacity={opacity}
        setOpacity={setOpacity}
        textSize={textSize}
        setTextSize={setTextSize}
        textFont={textFont}
        setTextFont={setTextFont}
        textAlign={textAlign}
        setTextAlign={setTextAlign}
        textBold={textBold}
        setTextBold={setTextBold}
        textItalic={textItalic}
        setTextItalic={setTextItalic}
        textUnderline={textUnderline}
        setTextUnderline={setTextUnderline}
        arrowCurve={arrowCurve}
        setArrowCurve={setArrowCurve}
        arrowHeads={arrowHeads}
        setArrowHeads={setArrowHeads}
        bendOffset={bendOffset}
        setBendOffset={setBendOffset}
        onUpdateSelected={handleUpdateSelected}
        onBringForward={handleBringForward}
        onSendBackward={handleSendBackward}
        onDuplicateSelected={handleDuplicateSelected}
        selectedId={selectedId}
        onDeleteSelected={handleDeleteSelected}
        isReadOnly={isReadOnly}
        theme={theme}
      />

      <BottomBar
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        stageScale={stageScale}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetView={handleResetView}
        pages={pages}
        activePageId={activePageId}
        onSelectPage={(id) => {
          setActivePageId(id);
          setSelectedId(null);
        }}
        onAddPage={handleAddPage}
        onDeletePage={handleDeletePage}
        saveStatus={saveStatus}
        isReadOnly={isReadOnly}
      />

      <ChatDrawer
        isOpen={isChatOpen}
        onToggle={handleToggleChat}
        onClose={() => setIsChatOpen(false)}
        activeTab={chatDrawerTab}
        onTabChange={setChatDrawerTab}
        messages={messages}
        roomUsers={roomUsers}
        currentUserId={currentUserId}
        isOwner={boardMeta.isOwner}
        unreadCount={unreadCount}
        onSendMessage={handleSendMessage}
        onUpdateMemberRole={handleUpdateMemberRole}
        onKickMember={handleKickMember}
      />

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        roomId={roomId}
        boardName={boardMeta.name}
      />

      <GroupSettingsModal
        isOpen={isGroupSettingsOpen}
        onClose={() => setIsGroupSettingsOpen(false)}
        boardName={boardMeta.name}
        isOwner={boardMeta.isOwner}
        defaultPermission={boardMeta.defaultPermission}
        hasPassword={boardMeta.hasPassword}
        currentPassword={boardMeta.password}
        isClosed={boardMeta.isClosed}
        maxMembers={boardMeta.maxMembers}
        pauseEditing={boardMeta.pauseEditing}
        currentMemberCount={roomUsers.length || 1}
        onSaveSettings={handleSaveSettings}
      />

      <SnapshotsModal
        isOpen={isSnapshotsOpen}
        onClose={() => setIsSnapshotsOpen(false)}
        snapshots={snapshots}
        onCreateSnapshot={handleCreateSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
        isReadOnly={isReadOnly}
      />
    </div>
  );
}