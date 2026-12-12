import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  Send,
  Mic,
  Square,
  MessageSquare,
  Users,
  Crown,
  Pencil,
  Eye,
  UserX,
  ArrowUpDown,
} from 'lucide-react';
import { SketchTooltip } from '../common/SketchTooltip';

export default function ChatDrawer({
  isOpen,
  onToggle,
  onClose,
  activeTab: controlledTab,
  onTabChange,
  messages = [],
  roomUsers = [],
  currentUserId,
  isOwner = false,
  unreadCount = 0,
  onSendMessage,
  onUpdateMemberRole,
  onKickMember,
}) {
  const [internalTab, setInternalTab] = useState('chat');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab) => {
    if (onTabChange) onTabChange(tab);
    else setInternalTab(tab);
  };
  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micError, setMicError] = useState('');
  const [confirmKickId, setConfirmKickId] = useState(null);

  const bottomRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, activeTab]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !onSendMessage) return;
    onSendMessage({ type: 'text', text: trimmed });
    setText('');
  };

  const startRecording = async () => {
    setMicError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());

        if (blob.size > 0) {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string' && onSendMessage) {
              onSendMessage({ type: 'audio', audioData: reader.result });
            }
          };
          reader.readAsDataURL(blob);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setMicError('Microphone access denied or unavailable.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordSeconds(0);
  };

  const formatTime = (isoStr) => {
    if (!isoStr) return '';
    return new Date(isoStr).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <aside
      className={`fixed top-16 bottom-16 left-0 flex w-80 max-w-[calc(100vw-52px)] flex-col border-[3px] border-l-0 border-[var(--border-ink)] bg-[var(--surface)] text-[var(--ink)] shadow-[5px_5px_0px_var(--shadow-ink)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen ? 'z-30 translate-x-0' : 'z-20 -translate-x-full'
      }`}
      style={{
        borderRadius: '0px 28px 26px 0px / 0px 24px 28px 0px',
      }}
    >
      {/* Attached Clash of Clans-style Middle-Right Pull-Tab */}
      <div className="absolute top-1/2 left-full -translate-y-1/2">
        <SketchTooltip content={isOpen ? 'Close Team Drawer' : 'Open Team Chat & Members'} side="right">
          <button
            type="button"
            onClick={() => (onToggle ? onToggle() : onClose?.())}
            aria-label={isOpen ? 'Close Team Drawer' : 'Open Team Chat & Members'}
            className="relative flex h-16 w-12 items-center justify-center rounded-l-none rounded-r-2xl border-[3px] border-l-0 border-[var(--border-ink)] bg-[var(--surface)] text-[var(--ink)] shadow-[3px_3px_0px_var(--shadow-ink)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent-soft-ink)]"
          >
            {isOpen ? (
              <ChevronLeft className="h-5 w-5 stroke-[2.5]" />
            ) : (
              <MessageSquare className="h-5 w-5 text-[var(--accent)]" />
            )}

            {!isOpen && unreadCount > 0 && (
              <span className="absolute -top-2 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[var(--border-ink)] bg-[#ff6b6b] px-1 text-[10px] font-bold text-white shadow-[1px_1px_0px_var(--shadow-ink)]">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </SketchTooltip>
      </div>

      {/* Dual-Tab Header: Team Chat | Members */}
      <div className="border-b-2 border-[var(--border-ink)] p-2.5">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold transition ${
              activeTab === 'chat'
                ? 'border-2 border-[var(--border-ink)] bg-[var(--surface)] text-[var(--ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                : 'border-2 border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Team Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold transition ${
              activeTab === 'members'
                ? 'border-2 border-[var(--border-ink)] bg-[var(--surface)] text-[var(--ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                : 'border-2 border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Members ({roomUsers.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'chat' ? (
        <>
          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <p className="font-hand text-base font-bold text-[var(--ink-muted)]">No messages yet</p>
                <p className="mt-1 text-xs font-bold text-[var(--ink-muted)] opacity-75">
                  Send a message or record a quick voice note.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.senderId === currentUserId;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-[var(--ink-muted)]">
                      <span>{isOwn ? 'You' : msg.senderName || 'User'}</span>
                      <span>{formatTime(msg.createdAt)}</span>
                    </div>

                    <div
                      className={`max-w-[85%] rounded-xl border-2 border-[var(--border-ink)] px-3 py-2 text-xs font-bold shadow-[2px_2px_0px_var(--shadow-ink)] ${
                        isOwn
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--surface-muted)] text-[var(--ink)]'
                      }`}
                    >
                      {msg.type === 'audio' && msg.audioData ? (
                        <audio
                          controls
                          src={msg.audioData}
                          className="h-8 w-52 max-w-full"
                        />
                      ) : (
                        <p className="break-words whitespace-pre-wrap">{msg.text}</p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Mic Error */}
          {micError && (
            <div className="mx-3 mb-2 rounded-lg border-2 border-[#ff6b6b] bg-[#ff6b6b]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#e03131]">
              {micError}
            </div>
          )}

          {/* Input & Voice Recorder */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t-2 border-[var(--border-ink)] p-3"
          >
            {isRecording ? (
              <div className="flex flex-1 items-center justify-between rounded-xl border-2 border-[#ff6b6b] bg-[#ff6b6b]/15 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#ff6b6b]" />
                  <span className="font-mono text-xs font-bold text-[#e03131]">
                    Recording {formatDuration(recordSeconds)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={stopRecording}
                  title="Stop & Send Voice Note"
                  className="sketch-btn flex items-center gap-1 bg-[#ff6b6b] px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>Send</span>
                </button>
              </div>
            ) : (
              <>
                <SketchTooltip content="Record Voice Note" side="top">
                  <button
                    type="button"
                    onClick={startRecording}
                    className="sketch-btn flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  >
                    <Mic className="h-4 w-4" />
                  </button>
                </SketchTooltip>

                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Type a message..."
                  className="sketch-input min-w-0 flex-1 px-3 py-2 text-xs font-bold"
                />

                <SketchTooltip content="Send Message" side="top">
                  <button
                    type="submit"
                    disabled={!text.trim()}
                    className="sketch-btn flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </SketchTooltip>
              </>
            )}
          </form>
        </>
      ) : (
        /* Members Tab */
        <div className="flex-1 space-y-2 overflow-y-auto p-3.5">
          {roomUsers.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-hand text-base font-bold text-[var(--ink-muted)]">
                No active members
              </p>
            </div>
          ) : (
            roomUsers.map((member) => {
              const isSelf = member.userId === currentUserId;
              const isMemberOwner = Boolean(member.isOwner);
              const roleLabel = isMemberOwner
                ? 'Owner'
                : member.permission === 'viewer'
                  ? 'Viewer'
                  : 'Editor';
              const canModerate = isOwner && !isMemberOwner && !isSelf;
              const isConfirmingKick = confirmKickId === member.socketId;

              return (
                <div
                  key={member.socketId}
                  className="flex flex-col gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] p-2.5 shadow-[2px_2px_0px_var(--shadow-ink)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        style={{ backgroundColor: member.color || '#6965db' }}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[var(--border-ink)] text-xs font-bold text-white"
                      >
                        {(member.userName || 'U').charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">
                          {member.userName || 'User'}
                          {isSelf ? ' (You)' : ''}
                        </p>
                        <span
                          style={
                            !isMemberOwner && member.color
                              ? {
                                  borderColor: member.color,
                                }
                              : undefined
                          }
                          className={`mt-0.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${
                            isMemberOwner
                              ? 'border-[var(--border-ink)] bg-[#ffb703]/30 text-[var(--ink)]'
                              : member.permission === 'viewer'
                                ? 'bg-[var(--surface)] text-[var(--ink-muted)]'
                                : 'bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                          }`}
                        >
                          {isMemberOwner ? (
                            <Crown className="h-2.5 w-2.5" />
                          ) : member.permission === 'viewer' ? (
                            <Eye className="h-2.5 w-2.5" />
                          ) : (
                            <Pencil className="h-2.5 w-2.5" />
                          )}
                          {roleLabel}
                        </span>
                      </div>
                    </div>

                    {canModerate && !isConfirmingKick && (
                      <div className="flex shrink-0 items-center gap-1">
                        <SketchTooltip
                          content={
                            member.permission === 'viewer'
                              ? 'Promote to Editor'
                              : 'Demote to Viewer'
                          }
                          side="top"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMemberRole?.(
                                member,
                                member.permission === 'viewer' ? 'editor' : 'viewer'
                              )
                            }
                            className="sketch-btn flex h-7 w-7 items-center justify-center bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-soft-ink)]"
                          >
                            <ArrowUpDown className="h-3.5 w-3.5" />
                          </button>
                        </SketchTooltip>

                        <SketchTooltip content="Kick & Ban from Group" side="top">
                          <button
                            type="button"
                            onClick={() => setConfirmKickId(member.socketId)}
                            className="sketch-btn flex h-7 w-7 items-center justify-center bg-[#ff6b6b]/15 text-[#e03131] hover:bg-[#ff6b6b] hover:text-white"
                          >
                            <UserX className="h-3.5 w-3.5" />
                          </button>
                        </SketchTooltip>
                      </div>
                    )}
                  </div>

                  {canModerate && isConfirmingKick && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#ff6b6b] bg-[#ff6b6b]/10 px-2.5 py-1.5">
                      <span className="text-[11px] font-bold text-[#e03131]">
                        Kick & ban {member.userName}?
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setConfirmKickId(null)}
                          className="sketch-btn bg-[var(--surface)] px-2 py-0.5 text-[10px] font-bold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmKickId(null);
                            onKickMember?.(member);
                          }}
                          className="sketch-btn bg-[#ff6b6b] px-2 py-0.5 text-[10px] font-bold text-white"
                        >
                          Ban
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </aside>
  );
}
