import { useState } from 'react';
import { X, Copy, Check, Link2, Lock, Shield, Users } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { SketchTooltip, InfoBadge } from '../common/SketchTooltip';

export default function ShareModal({
  isOpen,
  onClose,
  roomId,
  boardName,
  defaultPermission,
  hasPassword,
  currentPassword = '',
  roomUsers = [],
  canManageSettings = false,
  onSaveSettings,
}) {
  const { addToast } = useToast();
  const [copiedField, setCopiedField] = useState('');
  const [permissionDraft, setPermissionDraft] = useState(defaultPermission || 'editor');
  const [passwordDraft, setPasswordDraft] = useState(currentPassword || '');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  if (!isOpen) return null;

  const baseUrl = `${window.location.origin}/room/${roomId}`;
  const editorLink = `${baseUrl}?role=editor`;
  const viewerLink = `${baseUrl}?role=viewer`;

  const copyText = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      const label =
        field === 'roomId'
          ? `Room code ${roomId} copied!`
          : field === 'editor'
          ? 'Editor invite link copied!'
          : 'Viewer invite link copied!';
      addToast(label, 'success');
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      addToast('Copy failed. Please copy manually.', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!onSaveSettings) return;
    setSaving(true);
    setStatusMsg('');
    try {
      await onSaveSettings({
        defaultPermission: permissionDraft,
        password: passwordDraft,
      });
      setStatusMsg('Room settings updated');
      setTimeout(() => setStatusMsg(''), 2500);
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-[1px]">
      <div className="sketch-card w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] px-5 py-4">
          <div>
            <h2 className="text-xl font-bold">Share Room</h2>
            <p className="text-xs font-bold text-[var(--ink-muted)]">{boardName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="sketch-btn bg-[var(--surface)] p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Room ID */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[var(--ink-muted)]">
              Room ID
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] px-3 py-2 font-mono text-sm font-bold tracking-widest text-[var(--accent)]">
                {roomId}
              </div>
              <SketchTooltip content="Copy Room Code" side="top">
                <button
                  type="button"
                  onClick={() => copyText(roomId, 'roomId')}
                  className="sketch-btn flex items-center gap-1.5 bg-[var(--surface)] px-3 py-2 text-xs font-bold hover:bg-[var(--hover-bg)]"
                >
                  {copiedField === 'roomId' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy ID</span>
                    </>
                  )}
                </button>
              </SketchTooltip>
            </div>
          </div>

          {/* Direct Invite Links */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink-muted)]">
              <Link2 className="h-3.5 w-3.5" />
              <span>Direct Invite Links</span>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => copyText(editorLink, 'editor')}
                className="sketch-btn flex items-center justify-center gap-2 bg-[var(--accent-soft)] px-3 py-2.5 text-xs font-bold text-[var(--accent-soft-ink)]"
              >
                {copiedField === 'editor' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Copied Editor Link</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Editor Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => copyText(viewerLink, 'viewer')}
                className="sketch-btn flex items-center justify-center gap-2 bg-[var(--surface)] px-3 py-2.5 text-xs font-bold hover:bg-[var(--hover-bg)]"
              >
                {copiedField === 'viewer' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Copied Viewer Link</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Viewer Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Access & Password Settings */}
          {canManageSettings && (
            <form
              onSubmit={handleSave}
              className="space-y-3 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Room Security
                </span>
                {hasPassword && (
                  <span className="flex items-center gap-1 rounded-md border border-[var(--border-ink)] bg-[#ffb703]/25 px-2 py-0.5 text-[10px] font-bold">
                    <Lock className="h-3 w-3" />
                    Protected
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[var(--ink-muted)]">
                    <span>Default Role</span>
                    <InfoBadge
                      title="Default Role"
                      description="Controls whether people joining this room can edit (Editor) or only view (Viewer)."
                    />
                  </label>
                  <select
                    value={permissionDraft}
                    onChange={(e) => setPermissionDraft(e.target.value)}
                    className="sketch-input w-full px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="editor">Editor (Can Draw)</option>
                    <option value="viewer">Viewer (Read Only)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[var(--ink-muted)]">
                    <span>Room Password</span>
                    <InfoBadge
                      title="Room Password / Lock"
                      description="Set a passcode to require authentication before anyone can open this board."
                    />
                  </label>
                  <input
                    type="text"
                    value={passwordDraft}
                    onChange={(e) => setPasswordDraft(e.target.value)}
                    placeholder="Empty = no password"
                    className="sketch-input w-full px-2.5 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-bold text-emerald-500">{statusMsg}</span>
                <button
                  type="submit"
                  disabled={saving}
                  className="sketch-btn bg-[var(--accent)] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Update Settings'}
                </button>
              </div>
            </form>
          )}

          {/* Active Collaborators */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--ink-muted)]">
              <Users className="h-3.5 w-3.5" />
              <span>Active in Room ({roomUsers.length})</span>
            </div>
            <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] p-2.5">
              {roomUsers.length === 0 ? (
                <p className="text-xs font-bold text-[var(--ink-muted)]">No active collaborators</p>
              ) : (
                roomUsers.map((u) => (
                  <div
                    key={u.socketId}
                    className="flex items-center justify-between rounded-lg px-2 py-1 text-xs font-bold"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        style={{ backgroundColor: u.color || '#6965db' }}
                        className="h-2.5 w-2.5 rounded-full border border-[var(--border-ink)]"
                      />
                      <span>{u.userName}</span>
                    </div>
                    <span className="rounded border border-[var(--border-ink)] bg-[var(--surface)] px-2 py-0.5 text-[10px] capitalize">
                      {u.permission}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}