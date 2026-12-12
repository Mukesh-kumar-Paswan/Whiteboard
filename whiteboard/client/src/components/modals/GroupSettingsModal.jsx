import { useState } from 'react';
import {
  X,
  Shield,
  Lock,
  Unlock,
  KeyRound,
  Trash2,
  Users,
  PauseCircle,
  PlayCircle,
  DoorClosed,
} from 'lucide-react';
import { SketchTooltip, InfoBadge } from '../common/SketchTooltip';

function GroupSettingsForm({
  onClose,
  boardName,
  isOwner = false,
  defaultPermission = 'editor',
  hasPassword = false,
  currentPassword = '',
  isClosed = false,
  maxMembers = null,
  pauseEditing = false,
  currentMemberCount = 1,
  onSaveSettings,
}) {
  const [permissionDraft, setPermissionDraft] = useState(defaultPermission || 'editor');
  const [passwordDraft, setPasswordDraft] = useState(currentPassword || '');
  const [closedDraft, setClosedDraft] = useState(Boolean(isClosed));
  const [hasMaxLimit, setHasMaxLimit] = useState(Boolean(maxMembers));
  const [maxMembersDraft, setMaxMembersDraft] = useState(maxMembers || 8);
  const [pauseEditingDraft, setPauseEditingDraft] = useState(Boolean(pauseEditing));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isOwner || !onSaveSettings) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await onSaveSettings({
        defaultPermission: permissionDraft,
        password: passwordDraft,
        isClosed: closedDraft,
        maxMembers: hasMaxLimit ? Math.min(20, Math.max(2, Number(maxMembersDraft) || 2)) : null,
        pauseEditing: pauseEditingDraft,
      });
      onClose?.();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update group settings');
    } finally {
      setSaving(false);
    }
  };

  const occupancyLabel = hasMaxLimit
    ? `${currentMemberCount} / ${maxMembersDraft}`
    : `${currentMemberCount} / Unlimited`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-[1px]">
      <div className="sketch-card max-h-[90vh] w-full max-w-md overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold">Group Settings</h2>
                {!isOwner && (
                  <span className="rounded-md border border-[var(--border-ink)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ink-muted)]">
                    View Only
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-[var(--ink-muted)]">{boardName}</p>
            </div>
          </div>
          <SketchTooltip content="Close Group Settings" side="left">
            <button
              type="button"
              onClick={onClose}
              className="sketch-btn bg-[var(--surface)] p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </SketchTooltip>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Default Join Role */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--ink-muted)]">
              <span>Default Join Role</span>
              <InfoBadge
                title="Default Join Role"
                description="Controls whether new collaborators joining via Room ID start as Editor (can draw) or Viewer (read-only)."
                side="right"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'editor', label: 'Editor (Can Draw)' },
                { id: 'viewer', label: 'Viewer (Read Only)' },
              ].map((role) => {
                const active = permissionDraft === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    disabled={!isOwner}
                    onClick={() => isOwner && setPermissionDraft(role.id)}
                    className={`sketch-btn px-3 py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                        : 'bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]'
                    } ${!isOwner ? 'cursor-default opacity-80' : ''}`}
                  >
                    {role.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Room Password */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink-muted)]">
                <KeyRound className="h-3.5 w-3.5" />
                <span>Room Password</span>
                <InfoBadge
                  title="Room Password"
                  description="Require a passcode before anyone (except the host) can open this room. Leave empty for no password."
                  side="right"
                />
              </label>
              {(hasPassword || passwordDraft.trim()) && (
                <span className="flex items-center gap-1 rounded-md border border-[var(--border-ink)] bg-[#ffb703]/25 px-2 py-0.5 text-[10px] font-bold">
                  <Lock className="h-3 w-3" />
                  Protected
                </span>
              )}
            </div>

            {isOwner ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={passwordDraft}
                  onChange={(e) => setPasswordDraft(e.target.value)}
                  placeholder="Empty = no password"
                  className="sketch-input min-w-0 flex-1 px-3 py-2 text-xs font-bold"
                />
                {passwordDraft && (
                  <SketchTooltip content="Remove Password" side="top">
                    <button
                      type="button"
                      onClick={() => setPasswordDraft('')}
                      className="sketch-btn flex items-center gap-1 bg-[var(--surface)] px-2.5 py-2 text-xs font-bold text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear</span>
                    </button>
                  </SketchTooltip>
                )}
              </div>
            ) : (
              <div className="rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-bold text-[var(--ink-muted)]">
                {hasPassword ? 'Password required to join' : 'No password set'}
              </div>
            )}
          </div>

          {/* Close Group */}
          <div className="flex items-center justify-between rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              {closedDraft ? (
                <DoorClosed className="h-4 w-4 text-[#e05a47]" />
              ) : (
                <Unlock className="h-4 w-4 text-[#2f9e44]" />
              )}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <span>Close Group</span>
                  <InfoBadge
                    title="Close Group"
                    description="Blocks any new members from joining. If the host leaves while closed, the session closes for everyone."
                    side="top"
                  />
                </div>
                <p className="text-[11px] font-bold text-[var(--ink-muted)]">
                  {closedDraft ? 'Closed to new joins' : 'Open for collaborators'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!isOwner}
              onClick={() => isOwner && setClosedDraft((v) => !v)}
              aria-pressed={closedDraft}
              className={`sketch-btn px-3 py-1.5 text-xs font-bold transition ${
                closedDraft
                  ? 'bg-[#ff6b6b] text-white'
                  : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--hover-bg)]'
              } ${!isOwner ? 'cursor-default opacity-80' : ''}`}
            >
              {closedDraft ? 'Closed' : 'Open'}
            </button>
          </div>

          {/* Max Members Limit */}
          <div className="rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] px-3.5 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-[var(--accent)]" />
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <span>Max Members Limit</span>
                    <InfoBadge
                      title="Max Members Limit"
                      description="Cap how many participants can be in this room at once (2 to 20), or leave Unlimited."
                      side="top"
                    />
                  </div>
                  <p className="text-[11px] font-bold text-[var(--ink-muted)]">
                    Occupancy: {occupancyLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!isOwner}
                onClick={() => isOwner && setHasMaxLimit((v) => !v)}
                className={`sketch-btn px-3 py-1.5 text-xs font-bold transition ${
                  hasMaxLimit
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--hover-bg)]'
                } ${!isOwner ? 'cursor-default opacity-80' : ''}`}
              >
                {hasMaxLimit ? `Max ${maxMembersDraft}` : 'Unlimited'}
              </button>
            </div>

            {hasMaxLimit && isOwner && (
              <div className="mt-3 flex items-center gap-3 border-t border-[var(--border-ink)]/20 pt-2.5">
                <input
                  type="range"
                  min={2}
                  max={20}
                  value={maxMembersDraft}
                  onChange={(e) => setMaxMembersDraft(Number(e.target.value))}
                  className="flex-1 accent-[var(--accent)]"
                />
                <span className="w-12 rounded-lg border-2 border-[var(--border-ink)] bg-[var(--surface)] px-2 py-0.5 text-center font-mono text-xs font-bold">
                  {maxMembersDraft}
                </span>
              </div>
            )}
          </div>

          {/* Pause Non-Owner Editing */}
          <div className="flex items-center justify-between rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              {pauseEditingDraft ? (
                <PauseCircle className="h-4 w-4 text-[#f59f00]" />
              ) : (
                <PlayCircle className="h-4 w-4 text-[#2f9e44]" />
              )}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <span>Pause Non-Owner Editing</span>
                  <InfoBadge
                    title="Pause All Non-Owner Editing"
                    description="Temporarily freezes canvas drawing and editing for everyone except the host."
                    side="top"
                  />
                </div>
                <p className="text-[11px] font-bold text-[var(--ink-muted)]">
                  {pauseEditingDraft ? 'Only host can edit right now' : 'Editors can draw freely'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!isOwner}
              onClick={() => isOwner && setPauseEditingDraft((v) => !v)}
              aria-pressed={pauseEditingDraft}
              className={`sketch-btn px-3 py-1.5 text-xs font-bold transition ${
                pauseEditingDraft
                  ? 'bg-[#fcc419] text-[#1e1b2e]'
                  : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--hover-bg)]'
              } ${!isOwner ? 'cursor-default opacity-80' : ''}`}
            >
              {pauseEditingDraft ? 'Paused' : 'Active'}
            </button>
          </div>

          {errorMsg && (
            <p className="rounded-lg border-2 border-[#ff6b6b] bg-[#ff6b6b]/15 px-3 py-2 text-xs font-bold text-[#e03131]">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="sketch-btn bg-[var(--surface)] px-4 py-2 text-xs font-bold hover:bg-[var(--hover-bg)]"
            >
              {isOwner ? 'Cancel' : 'Close'}
            </button>
            {isOwner && (
              <button
                type="submit"
                disabled={saving}
                className="sketch-btn bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default function GroupSettingsModal(props) {
  if (!props.isOpen || !props.isOwner) return null;
  return <GroupSettingsForm {...props} />;
}
