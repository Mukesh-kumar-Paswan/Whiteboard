import { useState } from 'react';
import { X, History, Plus, RotateCcw, Trash2, Clock, User } from 'lucide-react';
import { SketchTooltip, InfoBadge } from '../common/SketchTooltip';

export default function SnapshotsModal({
  isOpen,
  onClose,
  snapshots = [],
  onCreateSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  isReadOnly = false,
}) {
  const [snapshotName, setSnapshotName] = useState('');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (isReadOnly || !onCreateSnapshot) return;
    setError('');
    setCreating(true);

    try {
      await onCreateSnapshot(snapshotName.trim());
      setSnapshotName('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save snapshot');
    } finally {
      setCreating(false);
    }
  };

  const handleRestore = async (snapshot) => {
    if (isReadOnly || !onRestoreSnapshot) return;
    const confirmed = window.confirm(
      `Restore "${snapshot.name}"? This will replace all current pages on the board for everyone.`
    );
    if (!confirmed) return;

    setError('');
    setBusyId(snapshot.id);
    try {
      await onRestoreSnapshot(snapshot.id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to restore snapshot');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (snapshotId) => {
    if (isReadOnly || !onDeleteSnapshot) return;
    setError('');
    setBusyId(snapshotId);
    try {
      await onDeleteSnapshot(snapshotId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete snapshot');
    } finally {
      setBusyId(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-[1px]">
      <div className="sketch-card flex max-h-[85vh] w-full max-w-lg flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="sketch-btn flex h-8 w-8 items-center justify-center bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]">
              <History className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-xl font-bold">Version Snapshots</h2>
                <InfoBadge
                  title="Version Snapshots"
                  description="Bookmark your board at any milestone so you can safely roll back to earlier designs later."
                  side="bottom"
                />
              </div>
              <p className="text-xs font-bold text-[var(--ink-muted)]">
                Save milestones and roll back anytime
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="sketch-btn bg-[var(--surface)] p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <div className="rounded-xl border-2 border-[#ff6b6b] bg-[#ff6b6b]/15 px-3 py-2 text-xs font-bold text-[#e03131] dark:text-[#ff8787]">
              {error}
            </div>
          )}

          {/* Create Snapshot Form */}
          {!isReadOnly && (
            <form onSubmit={handleCreate} className="flex gap-2">
              <input
                type="text"
                value={snapshotName}
                onChange={(e) => setSnapshotName(e.target.value)}
                placeholder="Snapshot label (e.g., v1 Auth Flow)"
                className="sketch-input flex-1 px-3 py-2 text-sm font-bold"
              />
              <button
                type="submit"
                disabled={creating}
                className="sketch-btn flex shrink-0 items-center gap-1.5 bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{creating ? 'Saving...' : 'Save Now'}</span>
              </button>
            </form>
          )}

          {/* Snapshot List */}
          <div className="space-y-2.5">
            {snapshots.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-[var(--border-ink)]/40 py-10 text-center">
                <p className="font-hand text-base font-bold">No snapshots yet</p>
                <p className="mt-1 text-xs font-bold text-[var(--ink-muted)]">
                  Save a snapshot to bookmark the current architecture state.
                </p>
              </div>
            ) : (
              snapshots.map((snap) => {
                const isBusy = busyId === snap.id;
                const pageCount = Array.isArray(snap.pages) ? snap.pages.length : 1;

                return (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between gap-3 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-bold">{snap.name}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-bold text-[var(--ink-muted)]">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {snap.createdBy || 'User'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(snap.createdAt)}
                        </span>
                        <span className="rounded border border-[var(--border-ink)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px]">
                          {pageCount} {pageCount === 1 ? 'page' : 'pages'}
                        </span>
                      </div>
                    </div>

                    {!isReadOnly && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <SketchTooltip content="Restore Snapshot" side="top">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRestore(snap)}
                            className="sketch-btn flex items-center gap-1 bg-emerald-500/20 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white disabled:opacity-50 dark:text-emerald-300"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Restore</span>
                          </button>
                        </SketchTooltip>
                        <SketchTooltip content="Delete Snapshot" side="top">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(snap.id)}
                            className="sketch-btn bg-[var(--surface)] p-1.5 text-[var(--ink-muted)] hover:bg-[#ff6b6b]/20 hover:text-[#e03131] disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </SketchTooltip>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}