import { useState } from 'react';
import { X, Copy, Check, Link2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { SketchTooltip } from '../common/SketchTooltip';

export default function ShareModal({
  isOpen,
  onClose,
  roomId,
  boardName,
}) {
  const { addToast } = useToast();
  const [copiedField, setCopiedField] = useState('');

  if (!isOpen) return null;

  const inviteLink = `${window.location.origin}/room/${roomId}`;

  const copyText = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      const label =
        field === 'roomId'
          ? `Room code ${roomId} copied!`
          : 'Invite link copied!';
      addToast(label, 'success');
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      addToast('Copy failed. Please copy manually.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-[1px]">
      <div className="sketch-card w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] px-5 py-4">
          <div>
            <h2 className="text-xl font-bold">Share Room</h2>
            <p className="text-xs font-bold text-[var(--ink-muted)]">{boardName}</p>
          </div>
          <SketchTooltip content="Close Share Modal" side="left">
            <button
              type="button"
              onClick={onClose}
              className="sketch-btn bg-[var(--surface)] p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </SketchTooltip>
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

          {/* Single Universal Invite Link */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink-muted)]">
              <Link2 className="h-3.5 w-3.5" />
              <span>Invite Link</span>
            </label>

            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1 truncate rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-bold text-[var(--ink)]">
                {inviteLink}
              </div>
              <SketchTooltip content="Copy Invite Link" side="top">
                <button
                  type="button"
                  onClick={() => copyText(inviteLink, 'invite')}
                  className="sketch-btn flex shrink-0 items-center gap-1.5 bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
                >
                  {copiedField === 'invite' ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </SketchTooltip>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
