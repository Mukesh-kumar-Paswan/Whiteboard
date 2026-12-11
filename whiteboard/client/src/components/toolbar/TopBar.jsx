import { useEffect, useRef, useState } from 'react';
import {
  Menu,
  ArrowLeft,
  Play,
  Square,
  History,
  Download,
  Share2,
  Save,
  Eye,
  Pencil,
  Check,
  Sun,
  Moon,
  Trash2,
  MousePointer2,
  Hand,
  Pencil as PencilIcon,
  Square as SquareIcon,
  Circle,
  ArrowRight,
  Type,
  Boxes,
  Monitor,
  Network,
  Server,
  Database,
  Zap,
  Inbox,
  Diamond,
  Minus,
  Eraser,
  ImagePlus,
  Sparkles,
} from 'lucide-react';
import { SketchTooltip, InfoBadge } from '../common/SketchTooltip';

const DRAWING_TOOLS = [
  { id: 'select', label: 'Select / Move', shortcut: 'V / 1', keyHint: '1', icon: MousePointer2 },
  { id: 'pan', label: 'Hand / Pan', shortcut: 'H / 2', keyHint: '2', icon: Hand },
  { id: 'pencil', label: 'Freehand Pencil', shortcut: 'P / 3', keyHint: '3', icon: PencilIcon },
  { id: 'rect', label: 'Rectangle', shortcut: 'R / 4', keyHint: '4', icon: SquareIcon },
  { id: 'diamond', label: 'Diamond', shortcut: 'D / 5', keyHint: 'D', icon: Diamond },
  { id: 'circle', label: 'Circle', shortcut: 'C / 6', keyHint: '6', icon: Circle },
  { id: 'arrow', label: 'Smart Arrow', shortcut: 'A / 7', keyHint: '7', icon: ArrowRight },
  { id: 'line', label: 'Straight Line', shortcut: 'L / 8', keyHint: 'L', icon: Minus },
  { id: 'text', label: 'Text Label', shortcut: 'T / 9', keyHint: '9', icon: Type },
  { id: 'eraser', label: 'Eraser', shortcut: 'E / 0', keyHint: 'E', icon: Eraser },
  { id: 'laser', label: 'Laser Pointer', shortcut: 'K', keyHint: 'K', icon: Sparkles },
];

const TECH_BLOCKS = [
  { type: 'client', label: 'Client', icon: Monitor, color: 'text-sky-500' },
  { type: 'api-gateway', label: 'API Gateway', icon: Network, color: 'text-purple-500' },
  { type: 'server', label: 'App Server', icon: Server, color: 'text-emerald-500' },
  { type: 'database', label: 'Database', icon: Database, color: 'text-amber-500' },
  { type: 'cache', label: 'Redis Cache', icon: Zap, color: 'text-red-500' },
  { type: 'queue', label: 'Msg Queue', icon: Inbox, color: 'text-pink-500' },
];

const LIGHT_BG_SWATCHES = [
  { hex: '#FAF7F0', name: 'Warm Linen' },
  { hex: '#FFFFFF', name: 'Pure Chalk' },
  { hex: '#F3F0FF', name: 'Soft Lavender' },
  { hex: '#E6FCF5', name: 'Mint Cream' },
  { hex: '#FFF9DB', name: 'Butter Paper' },
];

const DARK_BG_SWATCHES = [
  { hex: '#13121A', name: 'Night Ink' },
  { hex: '#1E1C29', name: 'Deep Slate' },
  { hex: '#182E2B', name: 'Midnight Forest' },
  { hex: '#201B30', name: 'Plum Shadow' },
  { hex: '#121824', name: 'Twilight Navy' },
];

export default function TopBar({
  boardName,
  onRenameBoard,
  roomId,
  activeTool,
  setActiveTool,
  onTriggerImageUpload,
  onAddTechNode,
  isFlowPlaying,
  onToggleFlow,
  onOpenSnapshots,
  onExportPng,
  onOpenShare,
  isMenuOpen = false,
  setIsMenuOpen,
  onToggleMenu,
  onManualSave,
  saveStatus = 'saved',
  onClearPage,
  roomUsers = [],
  isReadOnly = false,
  onBackToDashboard,
  theme = 'light',
  onToggleTheme,
  canvasBg = '#ffffff',
  onChangeCanvasBg,
}) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(boardName || '');
  const [nodesOpen, setNodesOpen] = useState(false);

  const menuRef = useRef(null);
  const nodesRef = useRef(null);

  useEffect(() => {
    setTitleDraft(boardName || '');
  }, [boardName]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen?.(false);
      }
      if (nodesRef.current && !nodesRef.current.contains(e.target)) {
        setNodesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [setIsMenuOpen]);

  const commitTitle = () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== boardName && onRenameBoard) {
      onRenameBoard(trimmed);
    } else {
      setTitleDraft(boardName || '');
    }
  };

  const isDark = theme === 'dark';
  const bgSwatches = isDark ? DARK_BG_SWATCHES : LIGHT_BG_SWATCHES;

  return (
    <>
      {/* Top-Left Menu Island */}
      <div
        ref={menuRef}
        className="pointer-events-auto fixed top-3 left-3 z-40 flex items-center gap-2"
      >
        <div className="sketch-island flex items-center gap-1.5 p-1">
          <SketchTooltip content="Menu & Canvas Settings" side="bottom">
            <button
              type="button"
              onClick={() => onToggleMenu?.()}
              aria-label="Menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[var(--hover-bg)]"
            >
              <Menu className="h-4 w-4" />
            </button>
          </SketchTooltip>

          <div className="h-4 w-[2px] bg-[var(--border-ink)] opacity-20" />

          {editingTitle && !isReadOnly ? (
            <div className="flex items-center gap-1 px-1">
              <input
                type="text"
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitle();
                  if (e.key === 'Escape') {
                    setTitleDraft(boardName || '');
                    setEditingTitle(false);
                  }
                }}
                className="w-36 rounded border border-[#6965db] bg-transparent px-1.5 py-0.5 text-xs font-semibold outline-none"
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={commitTitle}
                className="rounded p-0.5 text-emerald-500 hover:bg-[var(--hover-bg)]"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isReadOnly}
              onClick={() => !isReadOnly && setEditingTitle(true)}
              title={isReadOnly ? boardName : 'Click to rename board'}
              className="group flex max-w-[150px] items-center gap-1.5 rounded-lg px-2 py-1 text-left text-xs font-semibold transition hover:bg-[var(--hover-bg)] disabled:cursor-default disabled:hover:bg-transparent"
            >
              <span className="truncate">{boardName || 'Untitled'}</span>
              {!isReadOnly && (
                <Pencil className="h-3 w-3 shrink-0 opacity-0 transition group-hover:opacity-60" />
              )}
            </button>
          )}

          <span className="hidden rounded-md border border-[var(--border-ink)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-soft-ink)] sm:inline-block">
            {roomId}
          </span>

          {isReadOnly && (
            <span className="flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-300">
              <Eye className="h-3 w-3" />
              View
            </span>
          )}
        </div>

        {/* Hamburger Dropdown */}
        {isMenuOpen && (
          <div className="sketch-card absolute top-12 left-0 w-64 p-2 text-sm font-bold">
            {/* Prominent Share / Invite Collaborators Button */}
            <div className="mb-2 flex items-center gap-1.5">
              <SketchTooltip content="Invite teammates & manage room security" side="right" className="block flex-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen?.(false);
                    onOpenShare();
                  }}
                  className="sketch-btn flex w-full items-center justify-center gap-2 bg-[var(--accent)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share / Invite Collaborators</span>
                </button>
              </SketchTooltip>
              <InfoBadge
                title="Live Collaboration Share"
                description="Copy Editor or Viewer invite links, set a room password, and see active collaborators."
                side="right"
              />
            </div>

            <div className="my-1.5 h-[2px] bg-[var(--border-ink)] opacity-15" />

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen?.(false);
                onBackToDashboard();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-[var(--hover-bg)]"
            >
              <ArrowLeft className="h-4 w-4 text-[var(--text-secondary)]" />
              <span>Back to Dashboard</span>
            </button>

            {!isReadOnly && (
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen?.(false);
                  onManualSave();
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition hover:bg-[var(--hover-bg)]"
              >
                <span className="flex items-center gap-2.5">
                  <Save className="h-4 w-4 text-[var(--text-secondary)]" />
                  <span>Save to Cloud</span>
                </span>
                <span className="text-[10px] text-[var(--text-secondary)]">
                  {saveStatus === 'saving' ? 'Saving...' : 'Synced'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen?.(false);
                onExportPng();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-[var(--hover-bg)]"
            >
              <Download className="h-4 w-4 text-[var(--text-secondary)]" />
              <span>Export PNG</span>
            </button>

            <div className="flex items-center justify-between rounded-lg px-2.5 py-2 transition hover:bg-[var(--hover-bg)]">
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen?.(false);
                  onOpenSnapshots();
                }}
                className="flex flex-1 items-center gap-2.5 text-left"
              >
                <History className="h-4 w-4 text-[var(--text-secondary)]" />
                <span>Version Snapshots</span>
              </button>
              <InfoBadge
                title="Version Snapshots"
                description="Save a milestone of your current board so you can restore it anytime later."
                side="right"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg px-2.5 py-2 transition hover:bg-[var(--hover-bg)]">
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen?.(false);
                  onToggleFlow();
                }}
                className="flex flex-1 items-center gap-2.5 text-left"
              >
                {isFlowPlaying ? (
                  <Square className="h-4 w-4 text-[#6965db]" />
                ) : (
                  <Play className="h-4 w-4 text-[var(--text-secondary)]" />
                )}
                <span>{isFlowPlaying ? 'Stop Data Flow' : 'Play Data Flow'}</span>
              </button>
              <InfoBadge
                title="Data Flow Animation"
                description="Animates glowing data packets along connector arrows to visualize traffic in your architecture."
                side="right"
              />
            </div>

            {!isReadOnly && (
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen?.(false);
                  onClearPage();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-red-500 transition hover:bg-red-500/10"
              >
                <Trash2 className="h-4 w-4" />
                <span>Reset / Clear Page</span>
              </button>
            )}

            <div className="my-1.5 h-[2px] bg-[var(--border-ink)] opacity-15" />

            <button
              type="button"
              onClick={onToggleTheme}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition hover:bg-[var(--hover-bg)]"
            >
              <span className="flex items-center gap-2.5">
                {isDark ? (
                  <Sun className="h-4 w-4 text-[#ffb703]" />
                ) : (
                  <Moon className="h-4 w-4 text-[var(--accent)]" />
                )}
                <span>{isDark ? 'Warm Sketchpad' : 'Midnight Chalk'}</span>
              </span>
              <span className="rounded-md border border-[var(--border-ink)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-bold">
                {isDark ? 'Dark' : 'Light'}
              </span>
            </button>

            <div className="px-2.5 pt-1.5 pb-1">
              <p className="mb-1.5 text-[11px] font-bold text-[var(--ink-muted)]">
                Paper Color
              </p>
              <div className="flex items-center gap-1.5">
                {bgSwatches.map((bg) => (
                  <SketchTooltip key={bg.hex} content={bg.name} side="bottom">
                    <button
                      type="button"
                      onClick={() => onChangeCanvasBg(bg.hex)}
                      aria-label={bg.name}
                      style={{ backgroundColor: bg.hex }}
                      className={`h-5 w-5 rounded-md border-2 transition ${
                        canvasBg === bg.hex
                          ? 'scale-110 border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                          : 'border-[var(--border-ink)]'
                      }`}
                    />
                  </SketchTooltip>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Top-Center Tool Dock */}
      <div
        ref={nodesRef}
        className="pointer-events-auto fixed top-3 left-1/2 z-20 flex -translate-x-1/2 items-center"
      >
        <div className="sketch-island flex items-center gap-1 p-1">
          {DRAWING_TOOLS.map((tool) => {
            const Icon = tool.icon;
            const isDisabled = isReadOnly && tool.id !== 'pan' && tool.id !== 'laser';
            const isActive = (isReadOnly && activeTool !== 'laser' ? 'pan' : activeTool) === tool.id;

            return (
              <SketchTooltip
                key={tool.id}
                content={tool.label}
                shortcut={tool.shortcut}
                side="bottom"
              >
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => setActiveTool(tool.id)}
                  aria-label={tool.label}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-lg transition ${
                    isActive
                      ? 'border-2 border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                      : 'hover:bg-[var(--hover-bg)]'
                  } disabled:cursor-not-allowed disabled:opacity-35`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="absolute right-1 bottom-0.5 text-[9px] font-bold opacity-60">
                    {tool.keyHint}
                  </span>
                </button>
              </SketchTooltip>
            );
          })}

          <SketchTooltip content="Insert Image (PNG/JPG/SVG)" shortcut="I" side="bottom">
            <button
              type="button"
              disabled={isReadOnly}
              onClick={onTriggerImageUpload}
              aria-label="Insert Image"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-[var(--hover-bg)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ImagePlus className="h-4 w-4" />
              <span className="absolute right-1 bottom-0.5 text-[9px] font-bold opacity-60">
                I
              </span>
            </button>
          </SketchTooltip>

          <div className="mx-0.5 h-5 w-[2px] bg-[var(--border-ink)] opacity-20" />

          {/* System Design Nodes Library Popover Trigger */}
          <SketchTooltip content="Insert System Architecture Nodes" side="bottom">
            <button
              type="button"
              disabled={isReadOnly}
              onClick={() => setNodesOpen((o) => !o)}
              className={`relative flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-bold transition ${
                nodesOpen
                  ? 'border-2 border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                  : 'hover:bg-[var(--hover-bg)]'
              } disabled:cursor-not-allowed disabled:opacity-35`}
            >
              <Boxes className="h-4 w-4" />
              <span className="hidden md:inline">Nodes</span>
            </button>
          </SketchTooltip>
        </div>

        {nodesOpen && !isReadOnly && (
          <div className="sketch-card absolute top-13 right-0 w-56 p-2">
            <p className="mb-1.5 px-1 text-[11px] font-bold tracking-wider text-[var(--ink-muted)] uppercase">
              System Nodes
            </p>
            <div className="grid grid-cols-2 gap-1">
              {TECH_BLOCKS.map((block) => {
                const Icon = block.icon;
                return (
                  <SketchTooltip key={block.type} content={`Add ${block.label} Node`} side="bottom" className="block w-full">
                    <button
                      type="button"
                      onClick={() => {
                        onAddTechNode(block.type);
                        setNodesOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-bold transition hover:bg-[var(--hover-bg)]"
                    >
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${block.color}`} />
                      <span className="truncate">{block.label}</span>
                    </button>
                  </SketchTooltip>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Top-Right Collaboration & Share Island */}
      <div className="pointer-events-auto fixed top-3 right-3 z-20 flex items-center gap-2">
        {roomUsers.length > 0 && (
          <div className="hidden items-center -space-x-1.5 lg:flex">
            {roomUsers.slice(0, 4).map((u) => (
              <div
                key={u.socketId}
                title={`${u.userName} (${u.permission})`}
                style={{ backgroundColor: u.color || '#6965db' }}
                className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--border-ink)] text-xs font-bold text-white shadow-[2px_2px_0px_var(--shadow-ink)]"
              >
                {(u.userName || 'U').charAt(0).toUpperCase()}
              </div>
            ))}
            {roomUsers.length > 4 && (
              <div className="sketch-island flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold">
                +{roomUsers.length - 4}
              </div>
            )}
          </div>
        )}

        <div className="sketch-island flex items-center gap-1.5 px-2 py-1.5">
          <SketchTooltip
            content={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            side="bottom"
          >
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[var(--hover-bg)]"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-[#ffb703]" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--accent)]" />
              )}
            </button>
          </SketchTooltip>

          <div className="hidden items-center gap-1 sm:flex">
            <SketchTooltip
              content={isFlowPlaying ? 'Stop Data Flow Animation' : 'Play Data Flow Animation'}
              side="bottom"
            >
              <button
                type="button"
                onClick={onToggleFlow}
                className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition ${
                  isFlowPlaying
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                    : 'hover:bg-[var(--hover-bg)]'
                }`}
              >
                {isFlowPlaying ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                <span className="hidden xl:inline">{isFlowPlaying ? 'Stop' : 'Flow'}</span>
              </button>
            </SketchTooltip>
            <InfoBadge
              title="Data Flow Mode"
              description="Animates glowing packets along arrows so you can visualize how requests flow through your system."
              side="bottom"
            />
          </div>

        </div>
      </div>
    </>
  );
}
