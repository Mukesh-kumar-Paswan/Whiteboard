import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    accentClass: 'text-[var(--leaf)]',
    borderClass: 'border-[var(--leaf)]',
    badgeBg: 'bg-[var(--surface-mint)]',
  },
  info: {
    icon: Info,
    accentClass: 'text-[var(--accent)]',
    borderClass: 'border-[var(--accent)]',
    badgeBg: 'bg-[var(--accent-soft)]',
  },
  warning: {
    icon: AlertTriangle,
    accentClass: 'text-[var(--marigold)]',
    borderClass: 'border-[var(--marigold)]',
    badgeBg: 'bg-[var(--marigold)]/15',
  },
  error: {
    icon: XCircle,
    accentClass: 'text-[var(--coral)]',
    borderClass: 'border-[var(--coral)]',
    badgeBg: 'bg-[var(--coral)]/15',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 3500) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}

      {/* Global Sketchbook Toast Container */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-16 z-[9990] flex w-80 max-w-[calc(100vw-32px)] flex-col gap-2.5"
      >
        {toasts.map((toast) => {
          const cfg = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const Icon = cfg.icon;

          return (
            <div
              key={toast.id}
              role="status"
              style={{
                borderRadius: '22px 36px 20px 32px / 28px 20px 30px 22px',
              }}
              className="pointer-events-auto flex items-center gap-3 border-[3px] border-[var(--border-ink)] bg-[var(--surface)] px-3.5 py-2.5 text-[var(--ink)] shadow-[4px_4px_0px_var(--shadow-ink)] transition-all duration-200"
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[var(--border-ink)] ${cfg.badgeBg} ${cfg.accentClass}`}
              >
                <Icon className="h-4 w-4" />
              </div>

              <p className="font-hand flex-1 text-sm leading-snug font-bold">
                {toast.message}
              </p>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-[var(--ink-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
