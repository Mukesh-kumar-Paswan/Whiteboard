import { useState } from 'react';
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  HelpCircle,
  Plus,
  X,
  ShieldCheck,
} from 'lucide-react';
import { SketchTooltip, InfoBadge } from '../common/SketchTooltip';

export default function BottomBar({
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  stageScale = 1,
  onZoomIn,
  onZoomOut,
  onResetView,
  pages = [],
  activePageId,
  onSelectPage,
  onAddPage,
  onDeletePage,
  saveStatus = 'saved',
  isReadOnly = false,
}) {
  const [helpOpen, setHelpOpen] = useState(false);
  const zoomPercent = Math.round(stageScale * 100);

  return (
    <>
      {/* Bottom-Left Navigation Island: Zoom + History */}
      <div className="pointer-events-auto fixed bottom-3 left-3 z-20 flex items-center gap-2">
        {/* Zoom Controls */}
        <div className="sketch-island flex items-center gap-0.5 p-1">
          <SketchTooltip content="Zoom Out" side="top">
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom Out"
              className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[var(--hover-bg)]"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
          </SketchTooltip>

          <SketchTooltip content="Reset Zoom & Center" side="top">
            <button
              type="button"
              onClick={onResetView}
              className="min-w-[50px] rounded-lg px-2 py-1 text-center text-xs font-bold transition hover:bg-[var(--hover-bg)]"
            >
              {zoomPercent}%
            </button>
          </SketchTooltip>

          <SketchTooltip content="Zoom In" side="top">
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom In"
              className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[var(--hover-bg)]"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </SketchTooltip>
        </div>

        {/* Undo / Redo */}
        {!isReadOnly && (
          <div className="sketch-island flex items-center gap-0.5 p-1">
            <SketchTooltip content="Undo" shortcut="Ctrl+Z" side="top">
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                aria-label="Undo"
                className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[var(--hover-bg)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Undo2 className="h-4 w-4" />
              </button>
            </SketchTooltip>
            <SketchTooltip content="Redo" shortcut="Ctrl+Y" side="top">
              <button
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                aria-label="Redo"
                className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[var(--hover-bg)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Redo2 className="h-4 w-4" />
              </button>
            </SketchTooltip>
          </div>
        )}
      </div>

      {/* Bottom-Right Utility Island: Pages + Sync Status + Help */}
      <div className="pointer-events-auto fixed right-3 bottom-3 z-20 flex items-center gap-2">
        {/* Multi-Canvas Page Tabs */}
        <div className="sketch-island hidden max-w-xs items-center gap-1 overflow-x-auto p-1 sm:flex">
          {pages.map((page) => {
            const isActive = page.id === activePageId;
            return (
              <div
                key={page.id}
                className={`group flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition ${
                  isActive
                    ? 'border border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]'
                }`}
              >
                <SketchTooltip content={`Switch to ${page.name}`} side="top">
                  <button
                    type="button"
                    onClick={() => onSelectPage(page.id)}
                    className="max-w-[80px] truncate"
                  >
                    {page.name}
                  </button>
                </SketchTooltip>
                {!isReadOnly && pages.length > 1 && (
                  <SketchTooltip content={`Delete ${page.name}`} side="top">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePage(page.id);
                      }}
                      className="rounded p-0.5 opacity-0 transition hover:text-[#e03131] group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </SketchTooltip>
                )}
              </div>
            );
          })}

          {!isReadOnly && (
            <SketchTooltip content="Add New Canvas Page" side="top">
              <button
                type="button"
                onClick={onAddPage}
                aria-label="Add new canvas page"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </SketchTooltip>
          )}
        </div>

        {/* Synced Status + Help (?) */}
        <div className="sketch-island flex items-center gap-1 p-1">
          <div className="flex h-8 items-center gap-1.5 px-2 text-xs font-bold text-[var(--ink-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span className="hidden md:inline">
              {saveStatus === 'saving' ? 'Saving' : 'Synced'}
            </span>
            <InfoBadge
              title="Real-Time Cloud Sync"
              description="Your drawings automatically sync with teammates via WebSockets and save to the cloud."
              side="top"
            />
          </div>

          <SketchTooltip content="Keyboard Shortcuts" shortcut="?" side="top">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Keyboard Shortcuts"
              className="flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[var(--hover-bg)]"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </SketchTooltip>
        </div>
      </div>

      {/* Keyboard Shortcuts Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="sketch-card w-full max-w-md p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-bold">Keyboard Shortcuts</h3>
              <SketchTooltip content="Close" side="left">
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="sketch-btn bg-[var(--surface)] p-1 text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </SketchTooltip>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              {[
                ['Select / Move', 'V or 1'],
                ['Hand / Pan', 'H or 2'],
                ['Freehand Draw', 'P or 3'],
                ['Rectangle', 'R or 4'],
                ['Diamond', 'D or 5'],
                ['Circle', 'C or 6'],
                ['Smart Arrow', 'A or 7'],
                ['Straight Line', 'L or 8'],
                ['Text', 'T or 9'],
                ['Eraser', 'E or 0'],
                ['Insert Image', 'I / Ctrl+V'],
                ['Laser Pointer', 'K'],
                ['Play Data Flow', 'Space'],
                ['Duplicate', 'Ctrl + D'],
                ['Undo', 'Ctrl + Z'],
                ['Redo', 'Ctrl + Y'],
                ['Delete Selected', 'Del / Backspace'],
              ].map(([label, key]) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-ink)]/30 bg-[var(--surface-muted)] px-2.5 py-1.5"
                >
                  <span>{label}</span>
                  <kbd className="rounded border border-[var(--border-ink)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-bold">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
