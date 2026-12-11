import { Trash2 } from 'lucide-react';
import { SketchTooltip, InfoBadge } from '../common/SketchTooltip';

const LIGHT_STROKE_COLORS = [
  { hex: '#1E1B2E', name: 'Plum Ink' },
  { hex: '#E05A47', name: 'Coral Red' },
  { hex: '#15AABF', name: 'Mint Teal' },
  { hex: '#F59F00', name: 'Warm Marigold' },
  { hex: '#7950F2', name: 'Periwinkle Purple' },
  { hex: '#2F9E44', name: 'Leaf Green' },
];

const DARK_STROKE_COLORS = [
  { hex: '#F1EFEA', name: 'Chalk White' },
  { hex: '#FF7A66', name: 'Soft Coral' },
  { hex: '#38D9A9', name: 'Bright Mint' },
  { hex: '#FCC419', name: 'Sunny Yellow' },
  { hex: '#9775FA', name: 'Lavender Glow' },
  { hex: '#51CF66', name: 'Spring Green' },
];

const LIGHT_FILL_COLORS = [
  { hex: 'transparent', name: 'Transparent / No Fill' },
  { hex: '#FFE3E3', name: 'Blush Pink' },
  { hex: '#E6FCF5', name: 'Mint Mist' },
  { hex: '#FFF3BF', name: 'Buttercream' },
  { hex: '#F3F0FF', name: 'Lavender Cloud' },
  { hex: '#D3F9D8', name: 'Sage Tint' },
];

const DARK_FILL_COLORS = [
  { hex: 'transparent', name: 'Transparent / No Fill' },
  { hex: '#4A2320', name: 'Deep Cocoa' },
  { hex: '#183833', name: 'Forest Teal' },
  { hex: '#4A3A14', name: 'Amber Bark' },
  { hex: '#302652', name: 'Night Plum' },
  { hex: '#1C3D26', name: 'Moss Green' },
];

const STROKE_WIDTHS = [
  { value: 2, label: 'Thin (2px)' },
  { value: 3, label: 'Bold (3px)' },
  { value: 5, label: 'Extra Bold (5px)' },
];

export default function LeftToolbar({
  strokeColor,
  setStrokeColor,
  fillColor,
  setFillColor,
  strokeWidth,
  setStrokeWidth,
  selectedId,
  onDeleteSelected,
  isReadOnly = false,
  theme = 'light',
}) {
  if (isReadOnly) return null;

  const isDark = theme === 'dark';
  const strokeColors = isDark ? DARK_STROKE_COLORS : LIGHT_STROKE_COLORS;
  const fillColors = isDark ? DARK_FILL_COLORS : LIGHT_FILL_COLORS;

  return (
    <aside className="sketch-island pointer-events-auto fixed top-1/2 right-4 z-20 flex max-h-[75vh] w-48 -translate-y-1/2 flex-col gap-3.5 overflow-y-auto p-3 select-none">
      {/* Stroke Color */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--ink-muted)]">Stroke</span>
          <InfoBadge
            title="Stroke Color"
            description="Sets the outline and line color for new shapes, arrows, freehand drawings, and text."
            side="left"
          />
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {strokeColors.map((color) => (
            <SketchTooltip key={color.hex} content={color.name} side="left">
              <button
                type="button"
                onClick={() => setStrokeColor(color.hex)}
                aria-label={color.name}
                style={{ backgroundColor: color.hex }}
                className={`h-6 w-6 rounded-md border-2 transition ${
                  strokeColor.toLowerCase() === color.hex.toLowerCase()
                    ? 'scale-105 border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                    : 'border-[var(--border-ink)] hover:scale-105'
                }`}
              />
            </SketchTooltip>
          ))}
        </div>
      </div>

      {/* Background / Fill Color */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--ink-muted)]">Background</span>
          <InfoBadge
            title="Background Fill"
            description="Chooses the interior fill color for rectangles and circles. Pick the slash swatch for no fill."
            side="left"
          />
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {fillColors.map((color) => (
            <SketchTooltip key={color.hex} content={color.name} side="left">
              <button
                type="button"
                onClick={() => setFillColor(color.hex)}
                aria-label={color.name}
                style={{
                  backgroundColor: color.hex === 'transparent' ? 'transparent' : color.hex,
                  backgroundImage:
                    color.hex === 'transparent'
                      ? 'linear-gradient(135deg, transparent 44%, #e03131 44%, #e03131 56%, transparent 56%)'
                      : 'none',
                }}
                className={`h-6 w-6 rounded-md border-2 transition ${
                  fillColor.toLowerCase() === color.hex.toLowerCase()
                    ? 'scale-105 border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                    : 'border-[var(--border-ink)] hover:scale-105'
                }`}
              />
            </SketchTooltip>
          ))}
        </div>
      </div>

      {/* Stroke Width */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--ink-muted)]">Stroke width</span>
          <InfoBadge
            title="Stroke Thickness"
            description="Controls how thick or bold your drawn lines, shapes, and arrows appear."
            side="left"
          />
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {STROKE_WIDTHS.map((item) => (
            <SketchTooltip key={item.value} content={item.label} side="left" className="block w-full">
              <button
                type="button"
                onClick={() => setStrokeWidth(item.value)}
                aria-label={item.label}
                className={`flex h-8 w-full items-center justify-center rounded-lg border-2 transition ${
                  strokeWidth === item.value
                    ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                    : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                }`}
              >
                <span
                  style={{ height: `${item.value}px` }}
                  className="w-5 rounded-full bg-current"
                />
              </button>
            </SketchTooltip>
          ))}
        </div>
      </div>

      {/* Actions for Selected Element */}
      {selectedId && (
        <div className="border-t-2 border-dashed border-[var(--border-ink)]/25 pt-2.5">
          <span className="mb-1.5 block text-xs font-bold text-[var(--ink-muted)]">
            Actions
          </span>
          <SketchTooltip content="Delete Selected" shortcut="Del" side="left" className="block w-full">
            <button
              type="button"
              onClick={onDeleteSelected}
              className="sketch-btn flex w-full items-center justify-center gap-1.5 bg-[#ff6b6b]/20 py-1.5 text-xs font-bold text-[#e03131] hover:bg-[#ff6b6b]/30 dark:text-[#ff8787]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          </SketchTooltip>
        </div>
      )}
    </aside>
  );
}
