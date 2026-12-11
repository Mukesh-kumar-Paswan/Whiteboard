import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  LogIn,
  LogOut,
  Lock,
  Trash2,
  ExternalLink,
  Clock,
  FileStack,
  History,
  Shield,
  Copy,
  Check,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../utils/api';
import ThemeToggle from '../components/common/ThemeToggle';
import AnimatedAnimals from '../components/common/AnimatedAnimals';
import { SketchTooltip, InfoBadge } from '../components/common/SketchTooltip';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [boards, setBoards] = useState([]);
  const [loadingBoards, setLoadingBoards] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [permissionOpen, setPermissionOpen] = useState(false);
  const permissionRef = useRef(null);

  // Create room state
  const [boardName, setBoardName] = useState('');
  const [boardPassword, setBoardPassword] = useState('');
  const [defaultPermission, setDefaultPermission] = useState('editor');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Join room state
  const [joinRoomId, setJoinRoomId] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  useEffect(() => {
    const fetchBoards = async () => {
      if (!user) return;
      setLoadingBoards(true);
      try {
        const { data } = await api.get('/boards/my-boards');
        setBoards(data);
      } catch (error) {
        console.error('Error loading boards:', error);
      } finally {
        setLoadingBoards(false);
      }
    };

    fetchBoards();
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (permissionRef.current && !permissionRef.current.contains(e.target)) {
        setPermissionOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreating(true);

    try {
      const { data } = await api.post('/boards', {
        name: boardName.trim() || 'Untitled Architecture',
        password: boardPassword.trim(),
        defaultPermission,
      });

      addToast(`Created room '${data.name}'`, 'success');
      navigate(`/room/${data.roomId}`, {
        state: {
          password: boardPassword.trim(),
          initialBoard: data,
        },
      });
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Failed to create room');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    setJoinError('');

    const normalizedId = joinRoomId.trim().toUpperCase();
    if (!normalizedId) {
      setJoinError('Please enter a Room ID');
      return;
    }

    setJoining(true);
    try {
      const { data } = await api.post(`/boards/${normalizedId}/join`, {
        password: joinPassword,
      });

      addToast(`Joined room ${data.roomId}`, 'info');
      navigate(`/room/${data.roomId}`, {
        state: {
          password: joinPassword,
          initialBoard: data,
        },
      });
    } catch (err) {
      setJoinError(err.response?.data?.message || 'Unable to join room');
    } finally {
      setJoining(false);
    }
  };

  const handleDeleteBoard = async (board) => {
    const confirmed = window.confirm(`Delete "${board.name}" permanently?`);
    if (!confirmed) return;

    try {
      await api.delete(`/boards/${board.roomId}`);
      setBoards((prev) => prev.filter((b) => b.roomId !== board.roomId));
      addToast(`Deleted '${board.name}'`, 'warning');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete board';
      addToast(msg, 'error');
    }
  };

  const handleCopyRoomId = async (roomId) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/room/${roomId}`);
      setCopiedId(roomId);
      addToast(`Room code ${roomId} copied!`, 'success');
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      addToast('Could not copy room link', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    addToast('Signed out safely', 'info');
    navigate('/login', { replace: true });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="sketch-paper relative flex h-screen w-screen flex-col overflow-y-auto">
      {/* Animated Background Animals */}
      <AnimatedAnimals variant="dashboard" />

      {/* Hand-drawn Navbar */}
      <header className="sticky top-0 z-20 border-b-[3px] border-[var(--border-ink)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <div className="sketch-btn flex h-11 w-11 items-center justify-center bg-[var(--surface-mint)]">
              <svg className="h-5 w-5 text-[var(--violet)]" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 18 L10 5 L20 19 L4 18 Z"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="15.5" cy="7.5" r="2.2" stroke="var(--coral)" strokeWidth="2.4" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl leading-none font-bold tracking-wide">ArchBoard</h1>
              <p className="font-indie text-xs font-bold text-[var(--ink-muted)]">
                Sketchbook Studio
              </p>
            </div>
          </div>

          {/* Box -> Arrow -> Circle Sketch Doodle Pill */}
          <div
            className="sketch-island order-3 flex items-center gap-2.5 bg-[var(--surface-lavender)] px-4 py-1.5 sm:order-2"
            title="Sketch, connect, and collaborate"
          >
            <svg
              className="h-6 w-28 text-[var(--ink)]"
              viewBox="0 0 130 32"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="4"
                y="5"
                width="26"
                height="22"
                rx="6"
                fill="var(--surface)"
                stroke="currentColor"
                strokeWidth="2.5"
              />
              <path
                d="M36 16 Q56 12 76 16 M69 11 L78 16 L69 21"
                stroke="var(--coral)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx="102"
                cy="16"
                r="11"
                fill="var(--surface-mint)"
                stroke="var(--teal)"
                strokeWidth="2.5"
              />
            </svg>
            <span className="font-indie hidden text-xs font-bold text-[var(--ink-muted)] md:inline">
              Sketch &amp; Connect
            </span>
          </div>

          <div className="order-2 flex items-center gap-3 sm:order-3">
            <ThemeToggle />

            <div className="hidden text-right md:block">
              <p className="font-display text-sm leading-tight font-bold">{user?.name}</p>
              <p className="text-xs text-[var(--ink-muted)]">{user?.email}</p>
            </div>

            <SketchTooltip content="Sign out of ArchBoard" side="bottom">
              <button
                type="button"
                onClick={handleLogout}
                className="sketch-btn flex items-center gap-1.5 bg-[var(--surface)] px-3.5 py-2 text-sm font-bold hover:bg-[var(--coral)]/15"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </SketchTooltip>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 space-y-8 px-6 py-8">
        {/* Hero / Action Strip */}
        <section className="sketch-card relative bg-[var(--surface-lavender)] p-6">
          <div>
            <h2 className="text-2xl font-bold tracking-wide sm:text-3xl">
              Hey {user?.name?.split(' ')[0] || 'Artist'}, ready to sketch?
            </h2>
            <p className="font-indie mt-1 text-base font-bold text-[var(--ink-muted)]">
              Start a fresh crayon diagram or hop into an existing room with your team.
            </p>
          </div>
        </section>

        {/* Create & Join Room Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Create Room Card */}
          <section className="sketch-card relative p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="sketch-btn flex h-10 w-10 items-center justify-center bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]">
                <Plus className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Create New Room</h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Start a fresh collaborative sketchbook
                </p>
              </div>
            </div>

            {createError && (
              <div
                className="mb-4 border-[3px] border-[var(--coral)] bg-[var(--coral)]/15 px-3 py-2 text-xs font-bold text-[var(--coral)]"
                style={{ borderRadius: '18px 28px 16px 26px' }}
              >
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div>
                <label className="mb-1.5 block pl-2 text-xs font-bold text-[var(--ink-muted)]">
                  Board Name
                </label>
                <input
                  type="text"
                  value={boardName}
                  onChange={(e) => setBoardName(e.target.value)}
                  placeholder="e.g., E-Commerce Microservices"
                  className="sketch-input w-full px-4 py-2.5 text-base font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 pl-2 text-xs font-bold text-[var(--ink-muted)]">
                    <span>Room Password (Optional)</span>
                    <InfoBadge
                      title="Room Password / Lock"
                      description="Add an optional passcode to keep this board private. Anyone joining with the Room ID will need to enter it."
                    />
                  </label>
                  <input
                    type="password"
                    value={boardPassword}
                    onChange={(e) => setBoardPassword(e.target.value)}
                    placeholder="Open if blank"
                    className="sketch-input w-full px-4 py-2.5 text-sm font-medium"
                  />
                </div>

                <div ref={permissionRef} className="relative">
                  <label className="mb-1.5 flex items-center gap-1.5 pl-2 text-xs font-bold text-[var(--ink-muted)]">
                    <span>Default Access</span>
                    <InfoBadge
                      title="Default Access / Role"
                      description="Sets whether teammates joining via link can draw and edit (Editor) or only view the canvas (Viewer)."
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setPermissionOpen((o) => !o)}
                    aria-haspopup="listbox"
                    aria-expanded={permissionOpen}
                    className="sketch-input flex w-full items-center justify-between px-4 py-2.5 text-left text-sm font-bold"
                  >
                    <span className="truncate">
                      {defaultPermission === 'viewer'
                        ? 'Viewer (Read Only)'
                        : 'Editor (Can Draw)'}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform ${
                        permissionOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {permissionOpen && (
                    <div
                      role="listbox"
                      className="absolute right-0 left-0 z-30 mt-2 border-2 border-[var(--border-ink)] bg-[var(--surface)] p-1.5 shadow-[4px_4px_0px_var(--shadow-ink)]"
                      style={{ borderRadius: '18px 26px 20px 24px / 22px 18px 24px 20px' }}
                    >
                      {[
                        { value: 'editor', label: 'Editor (Can Draw)' },
                        { value: 'viewer', label: 'Viewer (Read Only)' },
                      ].map((opt) => {
                        const isSelected = defaultPermission === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setDefaultPermission(opt.value);
                              setPermissionOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-bold transition ${
                              isSelected
                                ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                                : 'text-[var(--ink)] hover:bg-[var(--hover-bg)]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <SketchTooltip content="Create room and open canvas" side="bottom" className="block w-full">
                <button
                  type="submit"
                  disabled={creating}
                  className="sketch-btn flex w-full items-center justify-center gap-2 bg-[var(--accent)] py-2.5 text-base font-bold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  <span>{creating ? 'Creating Room...' : 'Create & Open Room'}</span>
                </button>
              </SketchTooltip>
            </form>
          </section>

          {/* Join Room Card */}
          <section className="sketch-card-alt relative p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="sketch-btn flex h-10 w-10 items-center justify-center bg-[var(--surface-mint)] text-[var(--teal)]">
                <LogIn className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Join Existing Room</h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Enter a Room ID shared by your teammate
                </p>
              </div>
            </div>

            {joinError && (
              <div
                className="mb-4 border-[3px] border-[var(--coral)] bg-[var(--coral)]/15 px-3 py-2 text-xs font-bold text-[var(--coral)]"
                style={{ borderRadius: '18px 28px 16px 26px' }}
              >
                {joinError}
              </div>
            )}

            <form onSubmit={handleJoinRoom} className="space-y-4">
              <div>
                <label className="mb-1.5 block pl-2 text-xs font-bold text-[var(--ink-muted)]">
                  Room ID
                </label>
                <input
                  type="text"
                  value={joinRoomId}
                  onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
                  placeholder="e.g., A1B2C3D4"
                  required
                  className="sketch-input w-full px-4 py-2.5 font-mono text-sm font-bold uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="mb-1.5 block pl-2 text-xs font-bold text-[var(--ink-muted)]">
                  Room Password (If Protected)
                </label>
                <input
                  type="password"
                  value={joinPassword}
                  onChange={(e) => setJoinPassword(e.target.value)}
                  placeholder="Enter room password"
                  className="sketch-input w-full px-4 py-2.5 text-sm font-medium"
                />
              </div>

              <SketchTooltip content="Join an existing whiteboard room" side="bottom" className="block w-full">
                <button
                  type="submit"
                  disabled={joining}
                  className="sketch-btn flex w-full items-center justify-center gap-2 bg-[var(--teal)] py-2.5 text-base font-bold text-white hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{joining ? 'Joining...' : 'Join Room'}</span>
                </button>
              </SketchTooltip>
            </form>
          </section>
        </div>

        {/* Saved Boards Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">My Sketchbooks</h2>
            <span className="sketch-island px-3.5 py-1 text-xs font-bold">
              {boards.length} {boards.length === 1 ? 'board' : 'boards'}
            </span>
          </div>

          {loadingBoards ? (
            <div className="sketch-card flex items-center justify-center py-12 text-base font-bold text-[var(--ink-muted)]">
              Flipping through your sketchbook...
            </div>
          ) : boards.length === 0 ? (
            <div className="sketch-card flex flex-col items-center justify-center p-10 text-center">
              <svg
                className="mb-3 h-24 w-24 text-[var(--violet)] opacity-80"
                viewBox="0 0 120 120"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="22"
                  y="18"
                  width="76"
                  height="84"
                  rx="14"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                <path
                  d="M36 42 H84 M36 58 H74 M36 74 H62"
                  stroke="var(--teal)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="5 5"
                />
                <circle
                  cx="88"
                  cy="84"
                  r="14"
                  fill="var(--marigold)"
                  fillOpacity="0.4"
                  stroke="var(--border-ink)"
                  strokeWidth="2.5"
                />
                <path
                  d="M88 78 V90 M82 84 H94"
                  stroke="var(--ink)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
              <p className="font-display text-xl font-bold">
                Your sketchbook is empty!
              </p>
              <p className="font-indie mt-1 text-sm font-bold text-[var(--ink-muted)]">
                Create your first room above to start sketching system architectures.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {boards.map((board, idx) => (
                <div
                  key={board._id}
                  className={`${
                    idx % 2 === 0 ? 'sketch-card' : 'sketch-card-alt'
                  } group relative flex flex-col justify-between p-5 pt-6`}
                >
                  {/* Decorative Corner Tape */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-2.5 left-7 h-4 w-16 -rotate-3 border-[2.5px] border-[var(--border-ink)] ${
                      idx % 3 === 0
                        ? 'bg-[var(--marigold)]/80'
                        : idx % 3 === 1
                        ? 'bg-[var(--coral)]/75'
                        : 'bg-[var(--teal)]/70'
                    }`}
                    style={{ borderRadius: '6px 10px 7px 9px' }}
                  />

                  <div>
                    {/* Sketchy Polaroid Thumbnail Preview */}
                    <div
                      onClick={() => navigate(`/room/${board.roomId}`)}
                      className="sketch-paper mb-3.5 flex h-24 cursor-pointer items-center justify-center border-[2.5px] border-[var(--border-ink)] transition group-hover:opacity-90"
                      style={{ borderRadius: '20px 36px 18px 32px / 28px 18px 30px 20px' }}
                    >
                      <svg
                        className="h-12 w-36 text-[var(--ink-muted)] opacity-70"
                        viewBox="0 0 160 60"
                        fill="none"
                        aria-hidden="true"
                      >
                        <rect
                          x="10"
                          y="12"
                          width="38"
                          height="28"
                          rx="8"
                          stroke="currentColor"
                          strokeWidth="2.5"
                        />
                        <path
                          d="M52 26 H86 M80 21 L88 26 L80 31"
                          stroke="var(--coral)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle cx="118" cy="26" r="16" stroke="var(--teal)" strokeWidth="2.5" />
                      </svg>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-lg font-bold">{board.name}</h3>
                      {board.hasPassword && (
                        <span
                          title="Password protected"
                          className="flex items-center gap-1 rounded-full border-2 border-[var(--border-ink)] bg-[var(--marigold)]/25 px-2 py-0.5 text-[10px] font-bold"
                        >
                          <Lock className="h-3 w-3" />
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <span className="rounded-full border-2 border-[var(--border-ink)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--accent-soft-ink)]">
                        {board.roomId}
                      </span>
                      <span className="flex items-center gap-1 rounded-full border-2 border-[var(--border-ink)] bg-[var(--surface-mint)] px-2.5 py-0.5 text-[11px] font-bold capitalize">
                        <Shield className="h-3 w-3" />
                        {board.defaultPermission}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-4 text-xs text-[var(--ink-muted)]">
                      <span className="flex items-center gap-1">
                        <FileStack className="h-3.5 w-3.5" />
                        {board.pagesCount} {board.pagesCount === 1 ? 'page' : 'pages'}
                      </span>
                      <span className="flex items-center gap-1">
                        <History className="h-3.5 w-3.5" />
                        {board.snapshotsCount} snapshots
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-[var(--border-ink)]/25 pt-3">
                    <span className="flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                      <Clock className="h-3 w-3" />
                      {formatDate(board.updatedAt)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <SketchTooltip content="Copy Room Code & Link" side="top">
                        <button
                          type="button"
                          onClick={() => handleCopyRoomId(board.roomId)}
                          className="sketch-btn bg-[var(--surface)] p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        >
                          {copiedId === board.roomId ? (
                            <Check className="h-3.5 w-3.5 text-[var(--leaf)]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </SketchTooltip>

                      <SketchTooltip content="Delete Board" side="top">
                        <button
                          type="button"
                          onClick={() => handleDeleteBoard(board)}
                          className="sketch-btn bg-[var(--surface)] p-1.5 text-[var(--ink-muted)] hover:bg-[var(--coral)]/20 hover:text-[var(--coral)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </SketchTooltip>

                      <SketchTooltip content="Open Whiteboard" side="top">
                        <button
                          type="button"
                          onClick={() => navigate(`/room/${board.roomId}`)}
                          className="sketch-btn flex items-center gap-1 bg-[var(--accent)] px-3 py-1 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
                        >
                          <span>Open</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      </SketchTooltip>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Bottom Meadow / Storybook Footer Strip */}
      <footer className="relative z-10 mt-8 border-t-[3px] border-[var(--border-ink)] bg-[var(--surface-mint)]/60 py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 text-center sm:flex-row">
          <p className="font-indie text-sm font-bold text-[var(--ink-muted)]">
            ArchBoard — Sketch your systems with joy &amp; crayons.
          </p>
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-muted)]">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--coral)]" />
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--marigold)]" />
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--teal)]" />
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--violet)]" />
          </div>
        </div>
      </footer>
    </div>
  );
}
