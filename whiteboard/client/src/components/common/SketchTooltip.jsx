import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';

export function SketchTooltip({
  content,
  shortcut,
  side = 'top',
  children,
  className = 'inline-flex',
}) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, actualSide: side });
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!visible || !triggerRef.current) return;

    const updatePos = () => {
      const rect = triggerRef.current.getBoundingClientRect();
      const pad = 10;
      let actualSide = side;

      if (side === 'top' && rect.top < 56) actualSide = 'bottom';
      if (side === 'bottom' && window.innerHeight - rect.bottom < 56) actualSide = 'top';
      if (side === 'left' && rect.left < 160) actualSide = 'right';
      if (side === 'right' && window.innerWidth - rect.right < 160) actualSide = 'left';

      let top = rect.top - pad;
      let left = rect.left + rect.width / 2;

      if (actualSide === 'bottom') {
        top = rect.bottom + pad;
      } else if (actualSide === 'left') {
        top = rect.top + rect.height / 2;
        left = rect.left - pad;
      } else if (actualSide === 'right') {
        top = rect.top + rect.height / 2;
        left = rect.right + pad;
      }

      // Clamp horizontally for top/bottom tooltips so they never overflow off-screen
      if (actualSide === 'top' || actualSide === 'bottom') {
        left = Math.max(84, Math.min(window.innerWidth - 84, left));
      }

      setCoords({ top, left, actualSide });
    };

    updatePos();
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
    };
  }, [visible, side]);

  if (!content) return children;

  const transformBySide = {
    top: 'translate(-50%, -100%)',
    bottom: 'translate(-50%, 0)',
    left: 'translate(-100%, -50%)',
    right: 'translate(0, -50%)',
  };

  return (
    <span
      ref={triggerRef}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      className={className}
    >
      {children}
      {visible &&
        createPortal(
          <div
            role="tooltip"
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              transform: transformBySide[coords.actualSide],
              borderRadius: '14px 20px 12px 18px / 16px 12px 18px 14px',
            }}
            className="pointer-events-none fixed z-[9999] flex max-w-xs items-center gap-2 border-2 border-[var(--border-ink)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink)] shadow-[3px_3px_0px_var(--shadow-ink)]"
          >
            <span className="font-hand whitespace-nowrap">{content}</span>
            {shortcut && (
              <kbd className="rounded border border-[var(--border-ink)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-soft-ink)]">
                {shortcut}
              </kbd>
            )}
          </div>,
          document.body
        )}
    </span>
  );
}

export function InfoBadge({ title, description, side = 'top' }) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, actualSide: side });
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!visible || !triggerRef.current) return;

    const updatePos = () => {
      const rect = triggerRef.current.getBoundingClientRect();
      const pad = 10;
      let actualSide = side;
      if (side === 'top' && rect.top < 110) actualSide = 'bottom';
      if (side === 'bottom' && window.innerHeight - rect.bottom < 110) actualSide = 'top';

      const top = actualSide === 'bottom' ? rect.bottom + pad : rect.top - pad;
      const left = Math.max(140, Math.min(window.innerWidth - 140, rect.left + rect.width / 2));

      setCoords({ top, left, actualSide });
    };

    updatePos();
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
    };
  }, [visible, side]);

  return (
    <span
      ref={triggerRef}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      tabIndex={0}
      aria-label={`Info: ${title}`}
      className="inline-flex cursor-help items-center justify-center rounded-full text-[var(--ink-muted)] transition hover:text-[var(--accent)] focus:outline-none"
    >
      <Info className="h-3.5 w-3.5" />
      {visible &&
        createPortal(
          <div
            role="tooltip"
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              transform:
                coords.actualSide === 'bottom'
                  ? 'translate(-50%, 0)'
                  : 'translate(-50%, -100%)',
              borderRadius: '18px 26px 16px 24px / 22px 16px 24px 18px',
            }}
            className="pointer-events-none fixed z-[9999] w-64 border-2 border-[var(--border-ink)] bg-[var(--surface)] p-3 text-left text-[var(--ink)] shadow-[4px_4px_0px_var(--shadow-ink)]"
          >
            <p className="font-display text-xs font-bold text-[var(--accent)]">
              {title}
            </p>
            <p className="font-hand mt-1 text-xs leading-snug font-medium text-[var(--ink-muted)]">
              {description}
            </p>
          </div>,
          document.body
        )}
    </span>
  );
}
