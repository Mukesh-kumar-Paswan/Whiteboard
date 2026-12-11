import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { SketchTooltip } from './SketchTooltip';

export default function ThemeToggle({ className = '', side = 'bottom' }) {
  const { isDark, toggleTheme } = useTheme();
  const { addToast } = useToast();

  const handleToggle = () => {
    const nextLabel = isDark ? 'Switched to Light Mode' : 'Switched to Dark Mode';
    toggleTheme();
    addToast(nextLabel, 'info');
  };

  return (
    <SketchTooltip
      content={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      side={side}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Toggle color theme"
        className={`sketch-btn flex h-10 w-10 items-center justify-center bg-[var(--surface)] text-[var(--ink)] ${className}`}
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-[var(--marigold)]" />
        ) : (
          <Moon className="h-4 w-4 text-[var(--violet)]" />
        )}
      </button>
    </SketchTooltip>
  );
}
