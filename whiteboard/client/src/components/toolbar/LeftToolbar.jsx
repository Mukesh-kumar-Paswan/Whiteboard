import {
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Underline,
  FlipHorizontal2,
} from 'lucide-react';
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

const LASER_COLORS = [
  { hex: '#FF4D4F', name: 'Coral Red Laser' },
  { hex: '#00D2FF', name: 'Electric Cyan Laser' },
  { hex: '#2CEAA3', name: 'Neon Green Laser' },
  { hex: '#FCC419', name: 'Warm Marigold Laser' },
];

const STROKE_WIDTHS = [
  { value: 2, label: 'Thin (2px)' },
  { value: 3, label: 'Bold (3px)' },
  { value: 5, label: 'Extra Bold (5px)' },
];

const STROKE_STYLES = [
  { id: 'solid', label: 'Solid' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'dotted', label: 'Dotted' },
];

const TEXT_SIZES = [
  { id: 20, label: 'S' },
  { id: 32, label: 'M' },
  { id: 48, label: 'L' },
  { id: 68, label: 'XL' },
];

const FONT_FAMILIES = [
  { value: "'Patrick Hand', cursive", label: 'Sketchy Hand' },
  { value: "'Fredoka', sans-serif", label: 'Playful Rounded' },
  { value: "'Indie Flower', cursive", label: 'Cursive Note' },
  { value: "'Inter', system-ui, sans-serif", label: 'Clean Sans' },
  { value: "'JetBrains Mono', monospace", label: 'Code Mono' },
];

export default function LeftToolbar({
  activeTool,
  laserColor = '#FF4D4F',
  setLaserColor,
  selectedElement,
  selectedIds = [],
  strokeColor,
  setStrokeColor,
  fillColor,
  setFillColor,
  strokeWidth,
  setStrokeWidth,
  strokeStyle,
  setStrokeStyle,
  cornerRadius,
  setCornerRadius,
  opacity,
  setOpacity,
  textSize,
  setTextSize,
  textFont,
  setTextFont,
  textAlign,
  setTextAlign,
  textBold = false,
  setTextBold,
  textItalic = false,
  setTextItalic,
  textUnderline = false,
  setTextUnderline,
  arrowCurve,
  setArrowCurve,
  arrowHeads,
  setArrowHeads,
  bendOffset = 50,
  setBendOffset,
  onUpdateSelected,
  onBringForward,
  onSendBackward,
  onDuplicateSelected,
  selectedId,
  onDeleteSelected,
  isReadOnly = false,
  theme = 'light',
}) {
  const hasSelection = selectedIds.length > 0;
  const isMultiSelect = selectedIds.length > 1;

  // Hide panel completely in Read-Only (unless Laser is active), or on Select/Hand/Pan/Eraser when nothing is selected
  if (isReadOnly && activeTool !== 'laser') return null;
  if (!hasSelection && (activeTool === 'pan' || activeTool === 'eraser' || activeTool === 'select')) {
    return null;
  }

  const isDark = theme === 'dark';
  const strokeColors = isDark ? DARK_STROKE_COLORS : LIGHT_STROKE_COLORS;
  const fillColors = isDark ? DARK_FILL_COLORS : LIGHT_FILL_COLORS;

  const targetType = selectedElement?.type || activeTool;
  const isLaserMode = !hasSelection && activeTool === 'laser';
  const isSelectIdle = !hasSelection && activeTool === 'select';
  const isTextMode = !isMultiSelect && targetType === 'text';
  const isImageMode = !isMultiSelect && targetType === 'image';
  const isNodeMode = !isMultiSelect && targetType === 'tech';
  const isArrowOrLine = !isMultiSelect && (targetType === 'arrow' || targetType === 'line');
  const isPencil = !isMultiSelect && targetType === 'pencil';
  const isClosedShape =
    !isMultiSelect &&
    (targetType === 'rect' ||
      targetType === 'diamond' ||
      targetType === 'circle');

  const showStrokeColor = isTextMode || isArrowOrLine || isPencil || isClosedShape;
  const showFillColor = isClosedShape;
  const showStrokeWidth = isArrowOrLine || isPencil || isClosedShape;
  const showStrokeStyle = isArrowOrLine || isPencil || isClosedShape;
  const showCorners =
    !isMultiSelect && (targetType === 'rect' || targetType === 'image');

  const activeStroke =
    selectedElement?.type === 'text'
      ? selectedElement.fill || strokeColor
      : selectedElement?.stroke || strokeColor;
  const activeFill = selectedElement?.fill || fillColor;
  const activeWidth = selectedElement?.strokeWidth || strokeWidth;
  const activeStrokeStyle = selectedElement?.strokeStyle || strokeStyle;
  const activeCornerRadius =
    selectedElement?.cornerRadius !== undefined ? selectedElement.cornerRadius : cornerRadius;
  const activeOpacity = selectedElement?.opacity !== undefined ? selectedElement.opacity : opacity;
  const activeTextSize = selectedElement?.fontSize || textSize;
  const activeTextFont = selectedElement?.fontFamily || textFont;
  const activeTextAlign = selectedElement?.align || textAlign;
  const activeBold =
    selectedElement?.type === 'text' ? selectedElement.fontWeight === 'bold' : textBold;
  const activeItalic =
    selectedElement?.type === 'text' ? selectedElement.fontStyle === 'italic' : textItalic;
  const activeUnderline =
    selectedElement?.type === 'text' ? selectedElement.textDecoration === 'underline' : textUnderline;
  const activeArrowCurve = selectedElement?.arrowCurve || arrowCurve;
  const activeArrowHeads =
    targetType === 'arrow'
      ? selectedElement?.arrowHeads === 'both' || (!selectedElement && arrowHeads === 'both')
        ? 'both'
        : 'end'
      : selectedElement?.arrowHeads || (targetType === 'line' ? 'none' : arrowHeads);
  const activeBendOffset =
    selectedElement?.bendOffset !== undefined ? selectedElement.bendOffset : bendOffset;

  return (
    <aside className="sketch-island pointer-events-auto fixed top-1/2 right-4 z-20 flex max-h-[78vh] w-52 -translate-y-1/2 flex-col gap-3 overflow-y-auto p-3 select-none">

      {/* Laser Beam Color (Laser Pointer only) */}
      {isLaserMode && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--ink-muted)]">Laser beam</span>
            <InfoBadge
              title="Laser Pointer"
              description="Drag to draw a temporary glowing pointer trail that fades out automatically after ~1.5 seconds. Right-click hold works anytime!"
              side="left"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {LASER_COLORS.map((color) => (
              <SketchTooltip key={color.hex} content={color.name} side="left">
                <button
                  type="button"
                  onClick={() => setLaserColor(color.hex)}
                  aria-label={color.name}
                  style={{ backgroundColor: color.hex }}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    laserColor.toLowerCase() === color.hex.toLowerCase()
                      ? 'scale-110 border-[var(--ink)] ring-2 ring-[var(--accent)]/40'
                      : 'border-[var(--border-ink)] hover:scale-105'
                  }`}
                />
              </SketchTooltip>
            ))}
          </div>
        </div>
      )}

      {/* Multi-Select Summary */}
      {isMultiSelect && (
        <div className="rounded-lg border-2 border-dashed border-[var(--border-ink)]/30 bg-[var(--surface-muted)] px-2.5 py-1.5 text-center text-xs font-bold">
          {selectedIds.length} objects selected
        </div>
      )}

      {/* Stroke / Text Color */}
      {showStrokeColor && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--ink-muted)]">
              {isTextMode ? 'Text color' : isNodeMode ? 'Node accent' : 'Stroke'}
            </span>
            <InfoBadge
              title={isTextMode ? 'Text Color' : isNodeMode ? 'Node Accent Color' : 'Stroke Color'}
              description={
                isTextMode
                  ? 'Sets the color of your text.'
                  : isNodeMode
                  ? 'Tints the accent surfaces and highlights of the selected architecture node.'
                  : 'Sets the outline and line color for shapes, lines, arrows, and freehand drawings.'
              }
              side="left"
            />
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {strokeColors.map((color) => (
              <SketchTooltip key={color.hex} content={color.name} side="left">
                <button
                  type="button"
                  onClick={() => {
                    setStrokeColor(color.hex);
                    if (selectedElement) {
                      onUpdateSelected(
                        selectedElement.type === 'text' ? { fill: color.hex } : { stroke: color.hex }
                      );
                    }
                  }}
                  aria-label={color.name}
                  style={{ backgroundColor: color.hex }}
                  className={`h-6 w-6 rounded-md border-2 transition ${
                    activeStroke.toLowerCase() === color.hex.toLowerCase()
                      ? 'scale-105 border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                      : 'border-[var(--border-ink)] hover:scale-105'
                  }`}
                />
              </SketchTooltip>
            ))}
          </div>
        </div>
      )}

      {/* Background / Fill Color (Closed Shapes Only) */}
      {showFillColor && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--ink-muted)]">Background</span>
            <InfoBadge
              title="Background Fill"
              description="Chooses the interior fill color for rectangles, diamonds, and circles."
              side="left"
            />
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {fillColors.map((color) => (
              <SketchTooltip key={color.hex} content={color.name} side="left">
                <button
                  type="button"
                  onClick={() => {
                    setFillColor(color.hex);
                    if (selectedElement && selectedElement.type !== 'text') {
                      onUpdateSelected({ fill: color.hex });
                    }
                  }}
                  aria-label={color.name}
                  style={{
                    backgroundColor: color.hex === 'transparent' ? 'transparent' : color.hex,
                    backgroundImage:
                      color.hex === 'transparent'
                        ? 'linear-gradient(135deg, transparent 44%, #e03131 44%, #e03131 56%, transparent 56%)'
                        : 'none',
                  }}
                  className={`h-6 w-6 rounded-md border-2 transition ${
                    activeFill.toLowerCase() === color.hex.toLowerCase()
                      ? 'scale-105 border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                      : 'border-[var(--border-ink)] hover:scale-105'
                  }`}
                />
              </SketchTooltip>
            ))}
          </div>
        </div>
      )}

      {/* Stroke Width */}
      {showStrokeWidth && (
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
                  onClick={() => {
                    setStrokeWidth(item.value);
                    if (selectedElement) onUpdateSelected({ strokeWidth: item.value });
                  }}
                  aria-label={item.label}
                  className={`flex h-7 w-full items-center justify-center rounded-lg border-2 transition ${
                    activeWidth === item.value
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
      )}

      {/* Stroke Style: Solid / Dashed / Dotted */}
      {showStrokeStyle && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--ink-muted)]">Stroke style</span>
            <InfoBadge
              title="Stroke Style"
              description="Switch between solid, dashed, or dotted outlines for shapes, lines, arrows, and freehand strokes."
              side="left"
            />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {STROKE_STYLES.map((style) => (
              <SketchTooltip key={style.id} content={style.label} side="left" className="block w-full">
                <button
                  type="button"
                  onClick={() => {
                    setStrokeStyle(style.id);
                    if (selectedElement) onUpdateSelected({ strokeStyle: style.id });
                  }}
                  className={`flex h-7 w-full items-center justify-center rounded-lg border-2 text-[11px] font-bold transition ${
                    activeStrokeStyle === style.id
                      ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                      : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                  }`}
                >
                  {style.label}
                </button>
              </SketchTooltip>
            ))}
          </div>
        </div>
      )}

      {/* Corner Edges (Rectangles, Images & Nodes) */}
      {showCorners && (
        <div>
          <span className="mb-1.5 block text-xs font-bold text-[var(--ink-muted)]">
            Edges
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { value: 0, label: 'Sharp' },
              { value: 14, label: 'Rounded' },
            ].map((edge) => {
              const isSelected = (activeCornerRadius > 0 ? 14 : 0) === edge.value;
              return (
                <SketchTooltip key={edge.label} content={`${edge.label} Corners`} side="left" className="block w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setCornerRadius(edge.value);
                      if (selectedElement) onUpdateSelected({ cornerRadius: edge.value });
                    }}
                    className={`flex h-7 w-full items-center justify-center rounded-lg border-2 text-xs font-bold transition ${
                      isSelected
                        ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                        : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    {edge.label}
                  </button>
                </SketchTooltip>
              );
            })}
          </div>
        </div>
      )}

      {/* Node Properties (Color Theme, Layout, Label, Sub-label) */}
      {isNodeMode && selectedElement && (
        <div className="space-y-2.5">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--ink-muted)]">Color Theme</span>
              <InfoBadge
                title="Node Color Theme"
                description="Recolors the node's illustration accents and framed card border in both Light and Dark mode."
                side="left"
              />
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {strokeColors.map((color) => (
                <SketchTooltip key={color.hex} content={color.name} side="left">
                  <button
                    type="button"
                    onClick={() => onUpdateSelected({ stroke: color.hex })}
                    aria-label={color.name}
                    style={{ backgroundColor: color.hex }}
                    className={`h-6 w-6 rounded-md border-2 transition ${
                      (selectedElement.stroke || '').toLowerCase() === color.hex.toLowerCase()
                        ? 'scale-105 border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                        : 'border-[var(--border-ink)] hover:scale-105'
                    }`}
                  />
                </SketchTooltip>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
              Node Label
            </label>
            <input
              type="text"
              value={selectedElement.label || ''}
              onChange={(e) => onUpdateSelected({ label: e.target.value })}
              placeholder="e.g., Primary DB"
              className="sketch-input w-full px-2.5 py-1.5 text-xs font-bold"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
              Tech Stack Tag
            </label>
            <input
              type="text"
              value={selectedElement.subtitle ?? ''}
              onChange={(e) => onUpdateSelected({ subtitle: e.target.value })}
              placeholder="e.g., PostgreSQL, REST / gRPC"
              className="sketch-input w-full px-2.5 py-1.5 text-xs font-bold"
            />
          </div>
        </div>
      )}

      {/* Image Flip Horizontal */}
      {isImageMode && selectedElement && (
        <div>
          <span className="mb-1.5 block text-xs font-bold text-[var(--ink-muted)]">
            Transform
          </span>
          <SketchTooltip content="Flip Image Horizontally" side="left" className="block w-full">
            <button
              type="button"
              onClick={() => onUpdateSelected({ flipX: !selectedElement.flipX })}
              className={`flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border-2 text-xs font-bold transition ${
                selectedElement.flipX
                  ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)]'
                  : 'border-transparent bg-[var(--surface-muted)] hover:opacity-90'
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              <span>Flip Horizontal</span>
            </button>
          </SketchTooltip>
        </div>
      )}

      {/* Arrow / Line Style */}
      {isArrowOrLine && (
        <div className="space-y-2">
          <div>
            <span className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
              Line path
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'straight', label: 'Straight' },
                { id: 'curved', label: 'Curved' },
              ].map((curve) => (
                <SketchTooltip key={curve.id} content={`${curve.label} Path`} side="left" className="block w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setArrowCurve(curve.id);
                      if (selectedElement) {
                        onUpdateSelected({
                          arrowCurve: curve.id,
                          ...(curve.id === 'curved' && selectedElement.bendOffset === undefined
                            ? { bendOffset: 50 }
                            : {}),
                        });
                      }
                    }}
                    className={`flex h-7 w-full items-center justify-center rounded-lg border-2 text-xs font-bold transition ${
                      activeArrowCurve === curve.id
                        ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                        : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    {curve.label}
                  </button>
                </SketchTooltip>
              ))}
            </div>
          </div>

          {activeArrowCurve === 'curved' && (
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-bold text-[var(--ink-muted)]">
                <span>Bend / Angle</span>
                <span>{activeBendOffset}px</span>
              </div>
              <SketchTooltip content="Adjust curve bend depth & direction" side="left" className="block w-full">
                <input
                  type="range"
                  min="-180"
                  max="180"
                  step="5"
                  value={activeBendOffset}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setBendOffset(val);
                    if (selectedElement) {
                      onUpdateSelected({ bendOffset: val, controlPoint: null });
                    }
                  }}
                  className="h-2 w-full cursor-pointer accent-[var(--accent)]"
                />
              </SketchTooltip>
            </div>
          )}

          <div>
            <span className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
              Arrowheads
            </span>
            <div className={`grid gap-1 ${targetType === 'arrow' ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {(targetType === 'arrow'
                ? [
                    { id: 'end', label: 'End' },
                    { id: 'both', label: 'Both' },
                  ]
                : [
                    { id: 'none', label: 'None' },
                    { id: 'end', label: 'End' },
                    { id: 'both', label: 'Both' },
                  ]
              ).map((head) => (
                <SketchTooltip key={head.id} content={`${head.label} Arrowhead`} side="left" className="block w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setArrowHeads(head.id);
                      if (selectedElement) onUpdateSelected({ arrowHeads: head.id });
                    }}
                    className={`flex h-7 w-full items-center justify-center rounded-lg border-2 text-[11px] font-bold transition ${
                      activeArrowHeads === head.id
                        ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                        : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    {head.label}
                  </button>
                </SketchTooltip>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Text Controls */}
      {isTextMode && (
        <div className="space-y-2.5">
          <div>
            <span className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
              Font style
            </span>
            <div className="flex flex-col gap-1">
              {FONT_FAMILIES.map((f) => {
                const isSelected = activeTextFont === f.value;
                return (
                  <SketchTooltip key={f.value} content={`Font: ${f.label}`} side="left" className="block w-full">
                    <button
                      type="button"
                      onClick={() => {
                        setTextFont(f.value);
                        if (selectedElement) onUpdateSelected({ fontFamily: f.value });
                      }}
                      style={{
                        fontFamily: f.value,
                        borderRadius: '14px 22px 12px 20px / 18px 12px 20px 14px',
                      }}
                      className={`flex h-7 w-full items-center justify-between border-2 px-2.5 text-xs font-bold transition ${
                        isSelected
                          ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                          : 'border-transparent bg-[var(--surface-muted)] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <span className="truncate">{f.label}</span>
                      <span className="text-[10px] opacity-65">Aa</span>
                    </button>
                  </SketchTooltip>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
              Font size
            </span>
            <div className="grid grid-cols-4 gap-1">
              {TEXT_SIZES.map((sz) => (
                <SketchTooltip key={sz.id} content={`Size ${sz.label} (${sz.id}px)`} side="left" className="block w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setTextSize(sz.id);
                      if (selectedElement) {
                        const prevSize = selectedElement.fontSize || 32;
                        const ratio = sz.id / prevSize;
                        const nextWidth = Math.max(
                          200,
                          Math.round((selectedElement.width || 240) * Math.max(1, ratio * 0.85))
                        );
                        onUpdateSelected({ fontSize: sz.id, width: nextWidth });
                      }
                    }}
                    className={`flex h-7 w-full items-center justify-center rounded-lg border-2 text-xs font-bold transition ${
                      activeTextSize === sz.id
                        ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                        : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    {sz.label}
                  </button>
                </SketchTooltip>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
              Text align
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'left', label: 'Align Left', icon: AlignLeft },
                { id: 'center', label: 'Align Center', icon: AlignCenter },
                { id: 'right', label: 'Align Right', icon: AlignRight },
              ].map((al) => {
                const Icon = al.icon;
                return (
                  <SketchTooltip key={al.id} content={al.label} side="left" className="block w-full">
                    <button
                      type="button"
                      onClick={() => {
                        setTextAlign(al.id);
                        if (selectedElement) onUpdateSelected({ align: al.id });
                      }}
                      className={`flex h-7 w-full items-center justify-center rounded-lg border-2 transition ${
                        activeTextAlign === al.id
                          ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                          : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  </SketchTooltip>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
              Text style
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              <SketchTooltip content="Bold" side="left" className="block w-full">
                <button
                  type="button"
                  onClick={() => {
                    const next = !activeBold;
                    setTextBold(next);
                    if (selectedElement) {
                      onUpdateSelected({ fontWeight: next ? 'bold' : 'normal' });
                    }
                  }}
                  className={`flex h-7 w-full items-center justify-center rounded-lg border-2 transition ${
                    activeBold
                      ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                      : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                  }`}
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
              </SketchTooltip>

              <SketchTooltip content="Italic" side="left" className="block w-full">
                <button
                  type="button"
                  onClick={() => {
                    const next = !activeItalic;
                    setTextItalic(next);
                    if (selectedElement) {
                      onUpdateSelected({ fontStyle: next ? 'italic' : 'normal' });
                    }
                  }}
                  className={`flex h-7 w-full items-center justify-center rounded-lg border-2 transition ${
                    activeItalic
                      ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                      : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                  }`}
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
              </SketchTooltip>

              <SketchTooltip content="Underline" side="left" className="block w-full">
                <button
                  type="button"
                  onClick={() => {
                    const next = !activeUnderline;
                    setTextUnderline(next);
                    if (selectedElement) {
                      onUpdateSelected({ textDecoration: next ? 'underline' : '' });
                    }
                  }}
                  className={`flex h-7 w-full items-center justify-center rounded-lg border-2 transition ${
                    activeUnderline
                      ? 'border-[var(--border-ink)] bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] shadow-[2px_2px_0px_var(--shadow-ink)]'
                      : 'border-transparent bg-[var(--surface-muted)] opacity-75 hover:opacity-100'
                  }`}
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
              </SketchTooltip>
            </div>
          </div>
        </div>
      )}

      {/* Opacity Slider (when drawing or selecting elements, not in idle select or laser) */}
      {!isLaserMode && !isSelectIdle && (
        <div>
          <div className="mb-1 flex items-center justify-between text-xs font-bold text-[var(--ink-muted)]">
            <span>Opacity</span>
            <span>{Math.round(activeOpacity * 100)}%</span>
          </div>
          <SketchTooltip content={`Opacity: ${Math.round(activeOpacity * 100)}%`} side="left" className="block w-full">
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={Math.round(activeOpacity * 100)}
              onChange={(e) => {
                const val = Number(e.target.value) / 100;
                setOpacity(val);
                if (hasSelection) onUpdateSelected({ opacity: val });
              }}
              className="h-2 w-full cursor-pointer accent-[var(--accent)]"
            />
          </SketchTooltip>
        </div>
      )}

      {/* Layers & Quick Actions (When one or more elements are selected) */}
      {hasSelection && !isReadOnly && (
        <div className="border-t-2 border-dashed border-[var(--border-ink)]/25 pt-2.5">
          <span className="mb-1.5 block text-xs font-bold text-[var(--ink-muted)]">
            {isMultiSelect ? 'Group Actions' : 'Layers & Actions'}
          </span>
          <div className={`grid gap-1.5 ${isMultiSelect ? 'grid-cols-2' : 'grid-cols-4'}`}>
            {!isMultiSelect && selectedId && (
              <>
                <SketchTooltip content="Bring Forward" side="left">
                  <button
                    type="button"
                    onClick={onBringForward}
                    aria-label="Bring Forward"
                    className="sketch-btn flex h-8 w-full items-center justify-center bg-[var(--surface)] hover:bg-[var(--hover-bg)]"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                </SketchTooltip>

                <SketchTooltip content="Send Backward" side="left">
                  <button
                    type="button"
                    onClick={onSendBackward}
                    aria-label="Send Backward"
                    className="sketch-btn flex h-8 w-full items-center justify-center bg-[var(--surface)] hover:bg-[var(--hover-bg)]"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </SketchTooltip>
              </>
            )}

            <SketchTooltip content="Duplicate" shortcut="Ctrl+D" side="left">
              <button
                type="button"
                onClick={onDuplicateSelected}
                aria-label="Duplicate"
                className="sketch-btn flex h-8 w-full items-center justify-center bg-[var(--surface)] hover:bg-[var(--hover-bg)]"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </SketchTooltip>

            <SketchTooltip content="Delete" shortcut="Del" side="left">
              <button
                type="button"
                onClick={onDeleteSelected}
                aria-label="Delete"
                className="sketch-btn flex h-8 w-full items-center justify-center bg-[#ff6b6b]/20 text-[#e03131] hover:bg-[#ff6b6b]/30 dark:text-[#ff8787]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </SketchTooltip>
          </div>
        </div>
      )}
    </aside>
  );
}
