import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Stage,
  Layer,
  Rect,
  Circle,
  Line,
  Arrow,
  Text,
  Transformer,
  Image as KonvaImage,
} from 'react-konva';
import TechNode from './TechNode';
import LiveCursors from './LiveCursors';

const CONNECTABLE_TYPES = new Set(['rect', 'circle', 'diamond', 'tech']);

const getDashArray = (strokeStyle, strokeWidth = 2) => {
  if (strokeStyle === 'dashed') return [10, 6];
  if (strokeStyle === 'dotted') return [2, Math.max(4, strokeWidth * 2)];
  return undefined;
};

const getCurvedPoints = (pts, el) => {
  if (!pts || pts.length < 4) return pts;
  const [x1, y1, x2, y2] = pts;
  if (el?.controlPoint && typeof el.controlPoint.x === 'number' && typeof el.controlPoint.y === 'number') {
    return [x1, y1, el.controlPoint.x, el.controlPoint.y, x2, y2];
  }
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return pts;
  const offset = el?.bendOffset !== undefined ? el.bendOffset : Math.min(60, dist * 0.22);
  const nx = -dy / dist;
  const ny = dx / dist;
  return [x1, y1, mx + nx * offset, my + ny * offset, x2, y2];
};

const getPointOnArrow = (pts, isCurved, t) => {
  if (!pts || pts.length < 4) return { x: 0, y: 0 };
  if (isCurved && pts.length >= 6) {
    const [x0, y0, x1, y1, x2, y2] = pts;
    const u = 1 - t;
    return {
      x: u * u * x0 + 2 * u * t * x1 + t * t * x2,
      y: u * u * y0 + 2 * u * t * y1 + t * t * y2,
    };
  }
  const [x1, y1, x2, y2] = pts;
  return {
    x: x1 + (x2 - x1) * t,
    y: y1 + (y2 - y1) * t,
  };
};

const getElementBoundingBox = (el, elementsMap) => {
  if (el.type === 'circle') {
    const r = el.radius || 45;
    return { x: el.x - r, y: el.y - r, width: r * 2, height: r * 2 };
  }
  if (el.type === 'rect' || el.type === 'diamond' || el.type === 'image' || el.type === 'tech') {
    const w = el.width || (el.type === 'tech' ? 180 : 140);
    const h = el.height || (el.type === 'tech' ? 84 : 90);
    return { x: el.x, y: el.y, width: w, height: h };
  }
  if (el.type === 'text') {
    const w = el.width || 240;
    const lines = Math.max(1, (el.text || '').split('\n').length);
    const h = lines * (el.fontSize || 32) * 1.25;
    return { x: el.x, y: el.y, width: w, height: h };
  }
  const pts = el.type === 'arrow' ? resolveArrowPoints(el, elementsMap) : el.points || [];
  if (pts.length < 2) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    minX = Math.min(minX, pts[i]);
    maxX = Math.max(maxX, pts[i]);
    minY = Math.min(minY, pts[i + 1]);
    maxY = Math.max(maxY, pts[i + 1]);
  }
  return { x: minX, y: minY, width: Math.max(4, maxX - minX), height: Math.max(4, maxY - minY) };
};

const boxesIntersect = (a, b) => {
  if (!a || !b) return false;
  return (
    a.x <= b.x + b.width &&
    a.x + a.width >= b.x &&
    a.y <= b.y + b.height &&
    a.y + a.height >= b.y
  );
};

const distToSegment = (px, py, x1, y1, x2, y2) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
};

const hitTestAnyElement = (elements, x, y, elementsMap) => {
  for (let i = elements.length - 1; i >= 0; i -= 1) {
    const el = elements[i];
    if (el.type === 'circle') {
      if (Math.hypot(x - el.x, y - el.y) <= (el.radius || 45) + 8) return el;
    } else if (el.type === 'rect' || el.type === 'diamond' || el.type === 'image' || el.type === 'tech') {
      const w = el.width || (el.type === 'tech' ? 180 : 140);
      const h = el.height || (el.type === 'tech' ? 84 : 90);
      if (x >= el.x - 8 && x <= el.x + w + 8 && y >= el.y - 8 && y <= el.y + h + 8) return el;
    } else if (el.type === 'text') {
      const w = el.width || 220;
      const h = (el.fontSize || 18) * 1.6;
      if (x >= el.x - 8 && x <= el.x + w + 8 && y >= el.y - 8 && y <= el.y + h + 8) return el;
    } else if (el.type === 'pencil') {
      const pts = el.points || [];
      for (let j = 0; j < pts.length - 2; j += 2) {
        if (distToSegment(x, y, pts[j], pts[j + 1], pts[j + 2], pts[j + 3]) <= 12) {
          return el;
        }
      }
    } else if (el.type === 'arrow' || el.type === 'line') {
      const pts = el.type === 'arrow' ? resolveArrowPoints(el, elementsMap) : el.points || [];
      if (pts.length >= 4 && distToSegment(x, y, pts[0], pts[1], pts[2], pts[3]) <= 12) {
        return el;
      }
    }
  }
  return null;
};

function CanvasImage({ element, isSelected, isDraggable, onSelect, onDragStart, onDragMove, onDragEnd, onTransformEnd }) {
  const [img, setImg] = useState(null);

  useEffect(() => {
    if (!element.src) return;
    let mounted = true;
    const image = new window.Image();
    image.src = element.src;
    image.onload = () => {
      if (mounted) setImg(image);
    };
    return () => {
      mounted = false;
    };
  }, [element.src]);

  return (
    <KonvaImage
      id={element.id}
      image={img}
      x={element.x}
      y={element.y}
      width={element.width || 220}
      height={element.height || 160}
      scaleX={element.flipX ? -1 : 1}
      offsetX={element.flipX ? element.width || 220 : 0}
      cornerRadius={element.cornerRadius ?? 0}
      opacity={element.opacity ?? 1}
      stroke={isSelected ? '#7950F2' : undefined}
      strokeWidth={isSelected ? 2.5 : 0}
      draggable={isDraggable}
      onClick={(e) => onSelect(e, element)}
      onTap={(e) => onSelect(e, element)}
      onDragStart={(e) => onDragStart?.(e, element)}
      onDragMove={(e) => onDragMove(e, element)}
      onDragEnd={(e) => onDragEnd(e, element)}
      onTransformEnd={(e) => onTransformEnd(e, element)}
    />
  );
}

const getElementBox = (el) => {
  if (!el) return null;
  if (el.type === 'circle') {
    const r = el.radius || 45;
    return {
      cx: el.x,
      cy: el.y,
      x: el.x - r,
      y: el.y - r,
      width: r * 2,
      height: r * 2,
      isCircle: true,
      radius: r,
    };
  }
  const width = el.width || (el.type === 'tech' ? 180 : 140);
  const height = el.height || (el.type === 'tech' ? 84 : 90);
  return {
    cx: el.x + width / 2,
    cy: el.y + height / 2,
    x: el.x,
    y: el.y,
    width,
    height,
    isCircle: false,
  };
};

const getBorderPoint = (box, targetX, targetY) => {
  const dx = targetX - box.cx;
  const dy = targetY - box.cy;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return { x: box.cx, y: box.cy };

  if (box.isCircle) {
    return {
      x: box.cx + (dx / dist) * box.radius,
      y: box.cy + (dy / dist) * box.radius,
    };
  }

  const halfW = box.width / 2;
  const halfH = box.height / 2;
  const scaleX = dx !== 0 ? halfW / Math.abs(dx) : Infinity;
  const scaleY = dy !== 0 ? halfH / Math.abs(dy) : Infinity;
  const scale = Math.min(scaleX, scaleY);

  return {
    x: box.cx + dx * scale,
    y: box.cy + dy * scale,
  };
};

const resolveArrowPoints = (arrow, elementsMap) => {
  const fallback = arrow.points || [0, 0, 0, 0];
  const fromEl = arrow.fromId ? elementsMap.get(arrow.fromId) : null;
  const toEl = arrow.toId ? elementsMap.get(arrow.toId) : null;

  const fromBox = getElementBox(fromEl);
  const toBox = getElementBox(toEl);

  if (fromBox && toBox) {
    const start = getBorderPoint(fromBox, toBox.cx, toBox.cy);
    const end = getBorderPoint(toBox, fromBox.cx, fromBox.cy);
    return [start.x, start.y, end.x, end.y];
  }

  if (fromBox) {
    const endX = fallback[2] ?? fromBox.cx + 120;
    const endY = fallback[3] ?? fromBox.cy;
    const start = getBorderPoint(fromBox, endX, endY);
    return [start.x, start.y, endX, endY];
  }

  if (toBox) {
    const startX = fallback[0] ?? toBox.cx - 120;
    const startY = fallback[1] ?? toBox.cy;
    const end = getBorderPoint(toBox, startX, startY);
    return [startX, startY, end.x, end.y];
  }

  return fallback;
};

const hitTestConnectable = (elements, x, y, excludeId = null) => {
  for (let i = elements.length - 1; i >= 0; i -= 1) {
    const el = elements[i];
    if (!CONNECTABLE_TYPES.has(el.type) || el.id === excludeId) continue;
    const box = getElementBox(el);
    if (!box) continue;

    if (box.isCircle) {
      if (Math.hypot(x - box.cx, y - box.cy) <= box.radius + 8) {
        return el;
      }
    } else if (
      x >= box.x - 8 &&
      x <= box.x + box.width + 8 &&
      y >= box.y - 8 &&
      y <= box.y + box.height + 8
    ) {
      return el;
    }
  }
  return null;
};

export default function CanvasBoard({
  stageRef,
  elements,
  onElementsChange,
  activeTool,
  setActiveTool,
  selectMode = 'single',
  laserColor = '#FF4D4F',
  strokeColor,
  fillColor,
  strokeWidth,
  strokeStyle = 'solid',
  cornerRadius = 8,
  opacity = 1,
  textSize = 32,
  textFont = "'Patrick Hand', cursive",
  textAlign = 'left',
  textBold = false,
  textItalic = false,
  textUnderline = false,
  arrowCurve = 'straight',
  arrowHeads = 'end',
  bendOffset = 50,
  selectedIds = [],
  setSelectedIds,
  selectedId,
  setSelectedId,
  stageScale,
  setStageScale,
  stagePos,
  setStagePos,
  isFlowPlaying,
  flowSpeed = 1,
  isReadOnly,
  cursors,
  remoteLasers = {},
  activePageId,
  onCursorMove,
  onLaserMove,
  theme = 'light',
  canvasBg = '#ffffff',
}) {
  const containerRef = useRef(null);
  const trRef = useRef(null);
  const textareaRef = useRef(null);
  const editingTextMountTimeRef = useRef(0);
  const lastCursorEmitRef = useRef(0);
  const lastLaserEmitRef = useRef(0);
  const isErasingRef = useRef(false);
  const isLaseringRef = useRef(false);
  const marqueeStartRef = useRef(null);
  const groupDragStartRef = useRef(null);

  const [dimensions, setDimensions] = useState({ width: 1000, height: 700 });
  const [draftElement, setDraftElement] = useState(null);
  const [selectionBox, setSelectionBox] = useState(null);
  const [laserTrail, setLaserTrail] = useState([]);
  const [editingElement, setEditingElement] = useState(null);
  const [editingText, setEditingText] = useState(null);
  const [textDraft, setTextDraft] = useState('');
  const [editText, setEditText] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [flowProgress, setFlowProgress] = useState(0);

  const elementsMap = useMemo(() => {
    const map = new Map();
    elements.forEach((el) => map.set(el.id, el));
    return map;
  }, [elements]);

  // Keep stage dimensions synced with container size
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      setDimensions({
        width: container.clientWidth,
        height: container.clientHeight,
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  // Attach Konva Transformer to selected shape(s)
  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;

    if (selectedIds.length === 0 || isReadOnly || activeTool !== 'select' || editingText) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }

    const nodes = selectedIds
      .map((id) => {
        const el = elementsMap.get(id);
        if (!el || el.type === 'arrow' || el.type === 'line' || el.type === 'pencil') {
          return null;
        }
        return stage.findOne(`#${id}`);
      })
      .filter(Boolean);

    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, elements, isReadOnly, activeTool, elementsMap, stageRef, editingText]);

  // Reset transient pointer/drag states on Alt+Tab (window blur / visibilitychange)
  useEffect(() => {
    const resetTransientState = () => {
      isLaseringRef.current = false;
      isErasingRef.current = false;
      marqueeStartRef.current = null;
      groupDragStartRef.current = null;
      setDraftElement(null);
      setSelectionBox(null);
    };

    const handleVisibility = () => {
      if (document.hidden) resetTransientState();
    };

    window.addEventListener('blur', resetTransientState);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('blur', resetTransientState);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Auto-focus & auto-size inline textarea when mounted
  useEffect(() => {
    if (!editingText) return;
    const timer = setTimeout(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.style.height = 'auto';
        el.style.height = `${el.scrollHeight}px`;
      }
    }, 10);
    return () => clearTimeout(timer);
  }, [editingText]);

  // Auto-fade local laser pointer trail after ~1.5s
  useEffect(() => {
    if (laserTrail.length === 0) return;
    const timer = setInterval(() => {
      const cutoff = Date.now() - 1500;
      setLaserTrail((prev) => {
        const next = prev.filter((pt) => pt.t > cutoff);
        return next.length === prev.length ? prev : next;
      });
    }, 80);
    return () => clearInterval(timer);
  }, [laserTrail.length]);

  // Animate glowing data packets along arrows when Play Flow is enabled
  useEffect(() => {
    if (!isFlowPlaying) {
      setFlowProgress(0);
      return;
    }

    let animationFrameId;
    let lastTime = performance.now();

    const tick = (now) => {
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      setFlowProgress((prev) => (prev + delta * 0.45 * flowSpeed) % 1);
      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isFlowPlaying, flowSpeed]);

  const getPointerWorldPos = (stage) => {
    const pointer = stage.getPointerPosition();
    if (!pointer) return { x: 0, y: 0 };
    return {
      x: (pointer.x - stage.x()) / stage.scaleX(),
      y: (pointer.y - stage.y()) / stage.scaleY(),
    };
  };

  const handleWheel = (e) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const scaleBy = 1.08;
    const direction = e.evt.deltaY > 0 ? -1 : 1;
    const rawScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const newScale = Math.min(3, Math.max(0.25, Number(rawScale.toFixed(3))));

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    };

    setStageScale(newScale);
    setStagePos(newPos);
  };

  const handleStageMouseDown = (e) => {
    const stage = e.target.getStage();
    const clickedOnEmpty = e.target === stage;

    if (editingElement) {
      commitTextEdit();
    }
    if (editingText) {
      commitInlineText();
    }

    if (clickedOnEmpty && !e.evt?.shiftKey) {
      setSelectedIds([]);
    }

    const isRightClick = e.evt?.button === 2;
    if (isRightClick || activeTool === 'laser') {
      const pos = getPointerWorldPos(stage);
      isLaseringRef.current = true;
      const initialTrail = [{ x: pos.x, y: pos.y, t: Date.now() }];
      setLaserTrail(initialTrail);
      onLaserMove?.(initialTrail);
      return;
    }

    if (isReadOnly || activeTool === 'pan') {
      return;
    }

    if (activeTool === 'select') {
      if (clickedOnEmpty || selectMode === 'area') {
        const pos = getPointerWorldPos(stage);
        marqueeStartRef.current = pos;
        setSelectionBox({ x: pos.x, y: pos.y, width: 0, height: 0 });
      }
      return;
    }

    const pos = getPointerWorldPos(stage);

    if (activeTool === 'eraser') {
      isErasingRef.current = true;
      const hit = hitTestAnyElement(elements, pos.x, pos.y, elementsMap);
      if (hit) {
        onElementsChange(elements.filter((el) => el.id !== hit.id), true);
        if (selectedId === hit.id) setSelectedId(null);
      }
      return;
    }

    const id = `el-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;

    if (activeTool === 'text') {
      setDraftElement({
        id,
        type: 'text-box',
        x: pos.x,
        y: pos.y,
        width: 1,
        height: 1,
      });
      return;
    }

    if (activeTool === 'pencil') {
      setDraftElement({
        id,
        type: 'pencil',
        points: [pos.x, pos.y],
        stroke: strokeColor,
        strokeWidth: Math.max(2, strokeWidth),
        strokeStyle,
        opacity,
      });
      return;
    }

    if (activeTool === 'rect') {
      setDraftElement({
        id,
        type: 'rect',
        x: pos.x,
        y: pos.y,
        width: 1,
        height: 1,
        stroke: strokeColor,
        fill: fillColor,
        strokeWidth,
        strokeStyle,
        cornerRadius,
        opacity,
      });
      return;
    }

    if (activeTool === 'diamond') {
      setDraftElement({
        id,
        type: 'diamond',
        x: pos.x,
        y: pos.y,
        width: 1,
        height: 1,
        stroke: strokeColor,
        fill: fillColor,
        strokeWidth,
        strokeStyle,
        opacity,
      });
      return;
    }

    if (activeTool === 'circle') {
      setDraftElement({
        id,
        type: 'circle',
        x: pos.x,
        y: pos.y,
        radius: 1,
        stroke: strokeColor,
        fill: fillColor,
        strokeWidth,
        strokeStyle,
        opacity,
      });
      return;
    }

    if (activeTool === 'line') {
      setDraftElement({
        id,
        type: 'line',
        points: [pos.x, pos.y, pos.x, pos.y],
        stroke: strokeColor,
        strokeWidth: Math.max(2, strokeWidth),
        strokeStyle,
        arrowCurve,
        bendOffset,
        arrowHeads: 'none',
        opacity,
      });
      return;
    }

    if (activeTool === 'arrow') {
      const startTarget = hitTestConnectable(elements, pos.x, pos.y);
      const startBox = getElementBox(startTarget);
      const startX = startBox ? startBox.cx : pos.x;
      const startY = startBox ? startBox.cy : pos.y;

      setDraftElement({
        id,
        type: 'arrow',
        fromId: startTarget ? startTarget.id : null,
        toId: null,
        points: [startX, startY, pos.x, pos.y],
        stroke: strokeColor,
        strokeWidth: Math.max(2, strokeWidth),
        strokeStyle,
        arrowCurve,
        bendOffset,
        arrowHeads: arrowHeads === 'none' ? 'end' : arrowHeads,
        opacity,
      });
    }
  };

  const handleStageMouseMove = (e) => {
    const stage = e.target.getStage();
    const pos = getPointerWorldPos(stage);

    const now = Date.now();
    if (onCursorMove && now - lastCursorEmitRef.current > 40) {
      lastCursorEmitRef.current = now;
      onCursorMove({ x: pos.x, y: pos.y });
    }

    if (isLaseringRef.current) {
      const pt = { x: pos.x, y: pos.y, t: now };
      setLaserTrail((prev) => {
        const next = [...prev, pt].slice(-45);
        if (onLaserMove && now - lastLaserEmitRef.current > 40) {
          lastLaserEmitRef.current = now;
          onLaserMove(next);
        }
        return next;
      });
      return;
    }

    if (activeTool === 'eraser' && isErasingRef.current && !isReadOnly) {
      const hit = hitTestAnyElement(elements, pos.x, pos.y, elementsMap);
      if (hit) {
        onElementsChange(elements.filter((el) => el.id !== hit.id), true);
        if (selectedId === hit.id) setSelectedId(null);
      }
      return;
    }

    if (marqueeStartRef.current && activeTool === 'select') {
      const start = marqueeStartRef.current;
      setSelectionBox({
        x: Math.min(start.x, pos.x),
        y: Math.min(start.y, pos.y),
        width: Math.abs(pos.x - start.x),
        height: Math.abs(pos.y - start.y),
      });
      return;
    }

    if (!draftElement || isReadOnly) return;

    if (draftElement.type === 'pencil') {
      setDraftElement((prev) => ({
        ...prev,
        points: [...prev.points, pos.x, pos.y],
      }));
      return;
    }

    if (draftElement.type === 'rect' || draftElement.type === 'diamond' || draftElement.type === 'text-box') {
      setDraftElement((prev) => ({
        ...prev,
        width: pos.x - prev.x,
        height: pos.y - prev.y,
      }));
      return;
    }

    if (draftElement.type === 'circle') {
      setDraftElement((prev) => ({
        ...prev,
        radius: Math.max(4, Math.hypot(pos.x - prev.x, pos.y - prev.y)),
      }));
      return;
    }

    if (draftElement.type === 'arrow' || draftElement.type === 'line') {
      setDraftElement((prev) => ({
        ...prev,
        points: [prev.points[0], prev.points[1], pos.x, pos.y],
      }));
    }
  };

  const handleStageMouseUp = (e) => {
    if (isLaseringRef.current) {
      isLaseringRef.current = false;
      return;
    }
    if (isErasingRef.current) {
      isErasingRef.current = false;
      return;
    }
    if (marqueeStartRef.current) {
      const box = selectionBox;
      marqueeStartRef.current = null;
      setSelectionBox(null);
      if (box && (box.width > 5 || box.height > 5)) {
        const matchedIds = elements
          .filter((el) => boxesIntersect(getElementBoundingBox(el, elementsMap), box))
          .map((el) => el.id);
        setSelectedIds(matchedIds);
      }
      return;
    }
    if (!draftElement || isReadOnly) return;

    const stage = e.target.getStage();
    const pos = getPointerWorldPos(stage);
    let finalEl = { ...draftElement };

    if (finalEl.type === 'text-box') {
      const normalizedX = finalEl.width < 0 ? finalEl.x + finalEl.width : finalEl.x;
      const absW = Math.abs(finalEl.width);
      const boxWidth = absW < 20 ? 240 : Math.max(80, Math.round(absW));

      editingTextMountTimeRef.current = Date.now();
      setDraftElement(null);
      setEditingText({
        id: finalEl.id,
        type: 'text',
        x: normalizedX,
        y: finalEl.y,
        text: '',
        fontSize: textSize,
        fontFamily: textFont,
        align: textAlign,
        fontWeight: textBold ? 'bold' : 'normal',
        fontStyle: textItalic ? 'italic' : 'normal',
        textDecoration: textUnderline ? 'underline' : '',
        fill: strokeColor || (theme === 'dark' ? '#F1EFEA' : '#1E1B2E'),
        opacity,
        width: boxWidth,
        isNew: true,
      });
      setTextDraft('');
      return;
    }

    if (finalEl.type === 'rect' || finalEl.type === 'diamond') {
      const normalizedX = finalEl.width < 0 ? finalEl.x + finalEl.width : finalEl.x;
      const normalizedY = finalEl.height < 0 ? finalEl.y + finalEl.height : finalEl.y;
      const absW = Math.abs(finalEl.width);
      const absH = Math.abs(finalEl.height);

      if (absW < 6 && absH < 6) {
        finalEl.width = finalEl.type === 'diamond' ? 120 : 140;
        finalEl.height = finalEl.type === 'diamond' ? 100 : 90;
      } else {
        finalEl.x = normalizedX;
        finalEl.y = normalizedY;
        finalEl.width = Math.max(24, absW);
        finalEl.height = Math.max(24, absH);
      }
    } else if (finalEl.type === 'circle') {
      if (finalEl.radius < 8) {
        finalEl.radius = 45;
      }
    } else if (finalEl.type === 'line') {
      const dx = finalEl.points[2] - finalEl.points[0];
      const dy = finalEl.points[3] - finalEl.points[1];
      if (Math.hypot(dx, dy) < 8) {
        setDraftElement(null);
        return;
      }
    } else if (finalEl.type === 'arrow') {
      const endTarget = hitTestConnectable(elements, pos.x, pos.y, finalEl.fromId);
      if (endTarget) {
        finalEl.toId = endTarget.id;
      }
      const dx = finalEl.points[2] - finalEl.points[0];
      const dy = finalEl.points[3] - finalEl.points[1];
      if (!finalEl.toId && Math.hypot(dx, dy) < 12) {
        setDraftElement(null);
        return;
      }
    } else if (finalEl.type === 'pencil') {
      if (finalEl.points.length < 4) {
        setDraftElement(null);
        return;
      }
    }

    onElementsChange([...elements, finalEl], true);
    setDraftElement(null);

    if (finalEl.type !== 'pencil') {
      setSelectedId(finalEl.id);
      setActiveTool('select');
    }
  };

  const handleElementSelect = (e, el) => {
    if (activeTool !== 'select') return;
    e.cancelBubble = true;
    if (e.evt?.shiftKey) {
      setSelectedIds((prev) =>
        prev.includes(el.id) ? prev.filter((id) => id !== el.id) : [...prev, el.id]
      );
    } else if (!selectedIds.includes(el.id)) {
      setSelectedIds([el.id]);
    }
  };

  const applyGroupDelta = (list, snap, dx, dy) => {
    return list.map((item) => {
      const orig = snap.get(item.id);
      if (orig) {
        if (orig.type === 'arrow') {
          const fromMoved = Boolean(orig.fromId && snap.has(orig.fromId));
          const toMoved = Boolean(orig.toId && snap.has(orig.toId));
          const pts = [...(orig.points || [0, 0, 0, 0])];
          if (!orig.fromId || fromMoved) {
            pts[0] += dx;
            pts[1] += dy;
          }
          if (!orig.toId || toMoved) {
            pts[2] += dx;
            pts[3] += dy;
          }
          const shiftCtrl = (fromMoved && toMoved) || (!orig.fromId && !orig.toId);
          return {
            ...orig,
            points: pts,
            controlPoint:
              shiftCtrl && orig.controlPoint
                ? { x: orig.controlPoint.x + dx, y: orig.controlPoint.y + dy }
                : orig.controlPoint,
          };
        }
        if (orig.type === 'pencil' || orig.type === 'line') {
          return {
            ...orig,
            points: (orig.points || []).map((v, idx) => (idx % 2 === 0 ? v + dx : v + dy)),
            controlPoint: orig.controlPoint
              ? { x: orig.controlPoint.x + dx, y: orig.controlPoint.y + dy }
              : orig.controlPoint,
          };
        }
        return { ...orig, x: orig.x + dx, y: orig.y + dy };
      }

      if (
        item.type === 'arrow' &&
        item.fromId &&
        item.toId &&
        snap.has(item.fromId) &&
        snap.has(item.toId) &&
        item.controlPoint
      ) {
        return {
          ...item,
          controlPoint: { x: item.controlPoint.x + dx, y: item.controlPoint.y + dy },
        };
      }

      return item;
    });
  };

  const handleElementDragStart = (e, el) => {
    if (isReadOnly) return;
    if (selectedIds.length > 1 && selectedIds.includes(el.id)) {
      groupDragStartRef.current = {
        draggedId: el.id,
        startPos: { x: e.target.x(), y: e.target.y() },
        snapshot: new Map(
          elements
            .filter((item) => selectedIds.includes(item.id))
            .map((item) => [item.id, JSON.parse(JSON.stringify(item))])
        ),
      };
    } else {
      groupDragStartRef.current = null;
    }
  };

  const handleElementDragMove = (e, el) => {
    if (isReadOnly) return;
    const isLineLike = el.type === 'pencil' || el.type === 'line' || el.type === 'arrow';
    if (groupDragStartRef.current && groupDragStartRef.current.draggedId === el.id) {
      const dx = e.target.x() - groupDragStartRef.current.startPos.x;
      const dy = e.target.y() - groupDragStartRef.current.startPos.y;
      if (isLineLike) e.target.position({ x: 0, y: 0 });
      const updated = applyGroupDelta(elements, groupDragStartRef.current.snapshot, dx, dy);
      onElementsChange(updated, false);
      return;
    }

    if (isLineLike) return;
    const { x, y } = e.target.position();
    const updated = elements.map((item) =>
      item.id === el.id ? { ...item, x, y } : item
    );
    onElementsChange(updated, false);
  };

  const handleElementDragEnd = (e, el) => {
    if (isReadOnly) return;
    const isLineLike = el.type === 'pencil' || el.type === 'line' || el.type === 'arrow';

    if (groupDragStartRef.current && groupDragStartRef.current.draggedId === el.id) {
      const dx = e.target.x() - groupDragStartRef.current.startPos.x;
      const dy = e.target.y() - groupDragStartRef.current.startPos.y;
      if (isLineLike) e.target.position({ x: 0, y: 0 });
      const snap = groupDragStartRef.current.snapshot;
      groupDragStartRef.current = null;
      const updated = applyGroupDelta(elements, snap, dx, dy);
      onElementsChange(updated, true);
      return;
    }

    if (isLineLike) {
      const dx = e.target.x();
      const dy = e.target.y();
      e.target.position({ x: 0, y: 0 });
      if (dx === 0 && dy === 0) return;
      const updated = elements.map((item) =>
        item.id === el.id
          ? {
              ...item,
              fromId: undefined,
              toId: undefined,
              points: (item.points || []).map((v, idx) => (idx % 2 === 0 ? v + dx : v + dy)),
              controlPoint: item.controlPoint
                ? { x: item.controlPoint.x + dx, y: item.controlPoint.y + dy }
                : item.controlPoint,
            }
          : item
      );
      onElementsChange(updated, true);
      return;
    }

    const { x, y } = e.target.position();
    const updated = elements.map((item) =>
      item.id === el.id ? { ...item, x, y } : item
    );
    onElementsChange(updated, true);
  };

  const handleTransformEnd = (e, el) => {
    if (isReadOnly) return;
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    node.scaleX(1);
    node.scaleY(1);

    const updated = elements.map((item) => {
      if (item.id !== el.id) return item;

      if (item.type === 'circle') {
        const nextRadius = Math.max(15, (item.radius || 45) * Math.max(scaleX, scaleY));
        return { ...item, x: node.x(), y: node.y(), radius: nextRadius };
      }

      if (item.type === 'text') {
        const isSideResize = Math.abs(scaleY - 1) < 0.01;
        const nextWidth = Math.max(40, Math.round(node.width() * scaleX));
        const nextFontSize = isSideResize
          ? item.fontSize || 32
          : Math.max(12, Math.round((item.fontSize || 32) * scaleY));
        return {
          ...item,
          x: node.x(),
          y: node.y(),
          width: nextWidth,
          fontSize: nextFontSize,
        };
      }

      return {
        ...item,
        x: node.x(),
        y: node.y(),
        width: Math.max(60, (item.width || 140) * scaleX),
        height: Math.max(40, (item.height || 84) * scaleY),
      };
    });

    onElementsChange(updated, true);
  };

  const openTextEditor = (el, evt) => {
    if (isReadOnly) return;
    if (el.type === 'tech') {
      setEditingElement(el);
      setEditText(el.label || '');
      setEditSubtitle(el.subtitle || '');
      return;
    }
    if (el.type === 'text') {
      editingTextMountTimeRef.current = Date.now();
      setSelectedIds([el.id]);
      setActiveTool('select');
      setEditingText({ ...el, isNew: false });
      const content = el.text || '';
      setTextDraft(content);

      let caretIndex = content.length;
      if (evt && stageRef.current) {
        const pos = getPointerWorldPos(stageRef.current);
        const fontSize = el.fontSize || 32;
        const lineH = fontSize * 1.25;
        const lines = content.split('\n');
        const lineIdx = Math.max(
          0,
          Math.min(lines.length - 1, Math.floor((pos.y - el.y) / lineH))
        );
        const charW = fontSize * 0.52;
        const colIdx = Math.max(
          0,
          Math.min(lines[lineIdx].length, Math.round((pos.x - el.x) / charW))
        );
        caretIndex =
          lines.slice(0, lineIdx).reduce((acc, l) => acc + l.length + 1, 0) + colIdx;
      }

      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(caretIndex, caretIndex);
        }
      }, 15);
    }
  };

  const commitInlineText = () => {
    if (!editingText) return;
    const trimmed = textDraft.trim();

    if (!trimmed) {
      if (!editingText.isNew) {
        onElementsChange(
          elements.filter((item) => item.id !== editingText.id),
          true
        );
      }
      setEditingText(null);
      setSelectedId(null);
      setActiveTool('select');
      return;
    }

    if (editingText.isNew) {
      const created = {
        id: editingText.id,
        type: 'text',
        x: editingText.x,
        y: editingText.y,
        text: textDraft,
        fontSize: editingText.fontSize || 32,
        fontFamily: editingText.fontFamily || "'Patrick Hand', cursive",
        align: editingText.align || 'left',
        fontWeight: editingText.fontWeight || 'normal',
        fontStyle: editingText.fontStyle || 'normal',
        textDecoration: editingText.textDecoration || '',
        fill: editingText.fill,
        opacity: editingText.opacity ?? 1,
        width: editingText.width || 240,
      };
      onElementsChange([...elements, created], true);
      setSelectedId(created.id);
    } else {
      const updated = elements.map((item) =>
        item.id === editingText.id ? { ...item, text: textDraft } : item
      );
      onElementsChange(updated, true);
      setSelectedId(editingText.id);
    }

    setEditingText(null);
    setActiveTool('select');
  };

  const commitTextEdit = () => {
    if (!editingElement) return;

    const updated = elements.map((item) => {
      if (item.id !== editingElement.id) return item;
      if (item.type === 'tech') {
        return {
          ...item,
          label: editText.trim() || item.label,
          subtitle: editSubtitle.trim(),
        };
      }
      return {
        ...item,
        text: editText.trim() || 'Text',
      };
    });

    onElementsChange(updated, true);
    setEditingElement(null);
  };

  const canDragStage = (isReadOnly && activeTool !== 'laser') || activeTool === 'pan';
  const canDragShapes = !isReadOnly && activeTool === 'select';
  const showPorts = !isReadOnly && activeTool === 'arrow';

  const allRenderElements = draftElement ? [...elements, draftElement] : elements;

  const arrows = allRenderElements.filter((el) => el.type === 'arrow');
  const nonArrows = allRenderElements.filter((el) => el.type !== 'arrow');

  const gridSpacing = Math.max(12, 24 * stageScale);
  const cursorClass =
    activeTool === 'pan' || isReadOnly
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'select'
      ? 'cursor-default'
      : 'cursor-crosshair';

  const isDark = theme === 'dark';
  const dotColor = isDark ? 'rgba(151, 117, 250, 0.16)' : 'rgba(121, 80, 242, 0.14)';

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative h-full w-full overflow-hidden ${cursorClass}`}
      style={{
        backgroundColor: canvasBg,
        backgroundImage: `radial-gradient(circle, ${dotColor} 1px, transparent 1px)`,
        backgroundSize: `${gridSpacing}px ${gridSpacing}px`,
        backgroundPosition: `${stagePos.x}px ${stagePos.y}px`,
      }}
    >
      <Stage
        ref={stageRef}
        width={dimensions.width}
        height={dimensions.height}
        x={stagePos.x}
        y={stagePos.y}
        scaleX={stageScale}
        scaleY={stageScale}
        draggable={canDragStage}
        onContextMenu={(e) => e.evt.preventDefault()}
        onDragEnd={(e) => {
          if (e.target === stageRef.current) {
            setStagePos({ x: e.target.x(), y: e.target.y() });
          }
        }}
        onWheel={handleWheel}
        onMouseDown={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
      >
        <Layer>
          {/* Render Shapes, Freehand, Text, and Tech Nodes */}
          {nonArrows.map((el) => {
            const isSelected = selectedIds.includes(el.id);

            if (el.type === 'tech') {
              return (
                <TechNode
                  key={el.id}
                  element={el}
                  isSelected={isSelected}
                  isDraggable={canDragShapes}
                  showPorts={showPorts}
                  theme={theme}
                  isFlowPlaying={isFlowPlaying}
                  flowProgress={flowProgress}
                  onSelect={handleElementSelect}
                  onDragStart={handleElementDragStart}
                  onDragMove={handleElementDragMove}
                  onDragEnd={handleElementDragEnd}
                  onDblClick={(_, item) => openTextEditor(item)}
                  onTransformEnd={handleTransformEnd}
                />
              );
            }

            if (el.type === 'text-box') {
              const bx = el.width < 0 ? el.x + el.width : el.x;
              const by = el.height < 0 ? el.y + el.height : el.y;
              return (
                <Rect
                  key={el.id}
                  x={bx}
                  y={by}
                  width={Math.max(2, Math.abs(el.width))}
                  height={Math.max(24, Math.abs(el.height))}
                  stroke="#7950F2"
                  strokeWidth={1.5}
                  dash={[6, 4]}
                  listening={false}
                />
              );
            }

            if (el.type === 'rect') {
              return (
                <Rect
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  width={el.width}
                  height={el.height}
                  fill={el.fill === 'transparent' ? 'rgba(0,0,0,0.01)' : el.fill}
                  stroke={isSelected ? '#7950F2' : el.stroke}
                  strokeWidth={isSelected ? Math.max(2.5, el.strokeWidth) : el.strokeWidth}
                  dash={getDashArray(el.strokeStyle, el.strokeWidth)}
                  cornerRadius={el.cornerRadius ?? 8}
                  opacity={el.opacity ?? 1}
                  draggable={canDragShapes}
                  onClick={(e) => handleElementSelect(e, el)}
                  onTap={(e) => handleElementSelect(e, el)}
                  onDragStart={(e) => handleElementDragStart(e, el)}
                  onDragMove={(e) => handleElementDragMove(e, el)}
                  onDragEnd={(e) => handleElementDragEnd(e, el)}
                  onTransformEnd={(e) => handleTransformEnd(e, el)}
                />
              );
            }

            if (el.type === 'diamond') {
              const w = el.width || 120;
              const h = el.height || 100;
              return (
                <Line
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  points={[w / 2, 0, w, h / 2, w / 2, h, 0, h / 2]}
                  closed
                  fill={el.fill === 'transparent' ? 'rgba(0,0,0,0.01)' : el.fill}
                  stroke={isSelected ? '#7950F2' : el.stroke}
                  strokeWidth={isSelected ? Math.max(2.5, el.strokeWidth) : el.strokeWidth}
                  dash={getDashArray(el.strokeStyle, el.strokeWidth)}
                  opacity={el.opacity ?? 1}
                  draggable={canDragShapes}
                  onClick={(e) => handleElementSelect(e, el)}
                  onTap={(e) => handleElementSelect(e, el)}
                  onDragStart={(e) => handleElementDragStart(e, el)}
                  onDragMove={(e) => handleElementDragMove(e, el)}
                  onDragEnd={(e) => handleElementDragEnd(e, el)}
                  onTransformEnd={(e) => handleTransformEnd(e, el)}
                />
              );
            }

            if (el.type === 'image') {
              return (
                <CanvasImage
                  key={el.id}
                  element={el}
                  isSelected={isSelected}
                  isDraggable={canDragShapes}
                  onSelect={handleElementSelect}
                  onDragStart={handleElementDragStart}
                  onDragMove={handleElementDragMove}
                  onDragEnd={handleElementDragEnd}
                  onTransformEnd={handleTransformEnd}
                />
              );
            }

            if (el.type === 'circle') {
              return (
                <Circle
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  radius={el.radius}
                  fill={el.fill === 'transparent' ? 'rgba(0,0,0,0.01)' : el.fill}
                  stroke={isSelected ? '#7950F2' : el.stroke}
                  strokeWidth={isSelected ? Math.max(2.5, el.strokeWidth) : el.strokeWidth}
                  dash={getDashArray(el.strokeStyle, el.strokeWidth)}
                  opacity={el.opacity ?? 1}
                  draggable={canDragShapes}
                  onClick={(e) => handleElementSelect(e, el)}
                  onTap={(e) => handleElementSelect(e, el)}
                  onDragStart={(e) => handleElementDragStart(e, el)}
                  onDragMove={(e) => handleElementDragMove(e, el)}
                  onDragEnd={(e) => handleElementDragEnd(e, el)}
                  onTransformEnd={(e) => handleTransformEnd(e, el)}
                />
              );
            }

            if (el.type === 'pencil') {
              return (
                <Line
                  key={el.id}
                  id={el.id}
                  points={el.points}
                  stroke={isSelected ? '#7950F2' : el.stroke}
                  strokeWidth={el.strokeWidth || 2.5}
                  dash={getDashArray(el.strokeStyle, el.strokeWidth)}
                  opacity={el.opacity ?? 1}
                  tension={0.4}
                  lineCap="round"
                  lineJoin="round"
                  hitStrokeWidth={18}
                  draggable={canDragShapes}
                  onClick={(e) => handleElementSelect(e, el)}
                  onTap={(e) => handleElementSelect(e, el)}
                  onDragStart={(e) => handleElementDragStart(e, el)}
                  onDragMove={(e) => handleElementDragMove(e, el)}
                  onDragEnd={(e) => handleElementDragEnd(e, el)}
                />
              );
            }

            if (el.type === 'line') {
              const pts = el.arrowCurve === 'curved' ? getCurvedPoints(el.points, el) : el.points;
              const heads = el.arrowHeads || 'none';
              if (heads === 'none') {
                return (
                  <Line
                    key={el.id}
                    id={el.id}
                    points={pts}
                    stroke={isSelected ? '#7950F2' : el.stroke || '#5A5470'}
                    strokeWidth={isSelected ? Math.max(3, el.strokeWidth || 2) : el.strokeWidth || 2}
                    dash={getDashArray(el.strokeStyle, el.strokeWidth)}
                    opacity={el.opacity ?? 1}
                    tension={el.arrowCurve === 'curved' ? 0.5 : 0}
                    lineCap="round"
                    hitStrokeWidth={18}
                    draggable={canDragShapes}
                    onClick={(e) => handleElementSelect(e, el)}
                    onTap={(e) => handleElementSelect(e, el)}
                    onDragStart={(e) => handleElementDragStart(e, el)}
                    onDragMove={(e) => handleElementDragMove(e, el)}
                    onDragEnd={(e) => handleElementDragEnd(e, el)}
                  />
                );
              }
              return (
                <Arrow
                  key={el.id}
                  id={el.id}
                  points={pts}
                  stroke={isSelected ? '#7950F2' : el.stroke || '#5A5470'}
                  fill={isSelected ? '#7950F2' : el.stroke || '#5A5470'}
                  strokeWidth={isSelected ? Math.max(3, el.strokeWidth || 2) : el.strokeWidth || 2}
                  dash={getDashArray(el.strokeStyle, el.strokeWidth)}
                  opacity={el.opacity ?? 1}
                  tension={el.arrowCurve === 'curved' ? 0.5 : 0}
                  pointerAtBeginning={heads === 'both'}
                  pointerLength={10}
                  pointerWidth={9}
                  hitStrokeWidth={18}
                  draggable={canDragShapes}
                  onClick={(e) => handleElementSelect(e, el)}
                  onTap={(e) => handleElementSelect(e, el)}
                  onDragStart={(e) => handleElementDragStart(e, el)}
                  onDragMove={(e) => handleElementDragMove(e, el)}
                  onDragEnd={(e) => handleElementDragEnd(e, el)}
                />
              );
            }

            if (el.type === 'text') {
              const fontStyleParts = [];
              if (el.fontWeight === 'bold') fontStyleParts.push('bold');
              if (el.fontStyle === 'italic') fontStyleParts.push('italic');
              const konvaFontStyle = fontStyleParts.join(' ') || 'normal';

              return (
                <Text
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  width={el.width || 240}
                  text={el.text}
                  fontSize={el.fontSize || 32}
                  fontFamily={el.fontFamily || "'Patrick Hand', cursive"}
                  fontStyle={konvaFontStyle}
                  textDecoration={el.textDecoration || ''}
                  align={el.align || 'left'}
                  lineHeight={1.25}
                  wrap="word"
                  fill={el.fill || (isDark ? '#F1EFEA' : '#1E1B2E')}
                  opacity={el.opacity ?? 1}
                  visible={editingText?.id !== el.id}
                  draggable={canDragShapes}
                  onClick={(e) => handleElementSelect(e, el)}
                  onTap={(e) => handleElementSelect(e, el)}
                  onDblClick={(e) => {
                    e.cancelBubble = true;
                    openTextEditor(el, e);
                  }}
                  onDblTap={(e) => {
                    e.cancelBubble = true;
                    openTextEditor(el, e);
                  }}
                  onDragStart={(e) => handleElementDragStart(e, el)}
                  onDragMove={(e) => handleElementDragMove(e, el)}
                  onDragEnd={(e) => handleElementDragEnd(e, el)}
                  onTransform={(e) => {
                    const node = e.target;
                    const sx = node.scaleX();
                    const sy = node.scaleY();
                    if (Math.abs(sy - 1) < 0.01 && Math.abs(sx - 1) > 0.001) {
                      node.width(Math.max(40, node.width() * sx));
                      node.scaleX(1);
                    }
                  }}
                  onTransformEnd={(e) => handleTransformEnd(e, el)}
                />
              );
            }

            return null;
          })}

          {/* Render Smart Connector Arrows */}
          {arrows.map((arrow) => {
            const rawPts = resolveArrowPoints(arrow, elementsMap);
            const pts = arrow.arrowCurve === 'curved' ? getCurvedPoints(rawPts, arrow) : rawPts;
            const isSelected = selectedIds.includes(arrow.id);
            const heads = arrow.arrowHeads === 'none' ? 'end' : arrow.arrowHeads || 'end';

            if (heads === 'none') {
              return (
                <Line
                  key={arrow.id}
                  id={arrow.id}
                  points={pts}
                  stroke={isSelected ? '#7950F2' : arrow.stroke || '#5A5470'}
                  strokeWidth={isSelected ? Math.max(3, arrow.strokeWidth || 2) : arrow.strokeWidth || 2}
                  dash={getDashArray(arrow.strokeStyle, arrow.strokeWidth)}
                  opacity={arrow.opacity ?? 1}
                  tension={arrow.arrowCurve === 'curved' ? 0.5 : 0}
                  lineCap="round"
                  hitStrokeWidth={18}
                  draggable={canDragShapes}
                  onClick={(e) => handleElementSelect(e, arrow)}
                  onTap={(e) => handleElementSelect(e, arrow)}
                  onDragStart={(e) => handleElementDragStart(e, arrow)}
                  onDragMove={(e) => handleElementDragMove(e, arrow)}
                  onDragEnd={(e) => handleElementDragEnd(e, arrow)}
                />
              );
            }

            return (
              <Arrow
                key={arrow.id}
                id={arrow.id}
                points={pts}
                stroke={isSelected ? '#7950F2' : arrow.stroke || '#5A5470'}
                fill={isSelected ? '#7950F2' : arrow.stroke || '#5A5470'}
                strokeWidth={isSelected ? Math.max(3, arrow.strokeWidth || 2) : arrow.strokeWidth || 2}
                dash={getDashArray(arrow.strokeStyle, arrow.strokeWidth)}
                opacity={arrow.opacity ?? 1}
                tension={arrow.arrowCurve === 'curved' ? 0.5 : 0}
                pointerAtBeginning={heads === 'both'}
                pointerLength={10}
                pointerWidth={9}
                hitStrokeWidth={18}
                draggable={canDragShapes}
                onClick={(e) => handleElementSelect(e, arrow)}
                onTap={(e) => handleElementSelect(e, arrow)}
                onDragStart={(e) => handleElementDragStart(e, arrow)}
                onDragMove={(e) => handleElementDragMove(e, arrow)}
                onDragEnd={(e) => handleElementDragEnd(e, arrow)}
              />
            );
          })}

          {/* Draggable Bend Control Handle for Selected Curved Arrow or Line */}
          {!isReadOnly &&
            activeTool === 'select' &&
            selectedIds.length === 1 &&
            (() => {
              const sel = elementsMap.get(selectedIds[0]);
              if (!sel || (sel.type !== 'arrow' && sel.type !== 'line') || sel.arrowCurve !== 'curved') {
                return null;
              }
              const rawPts = sel.type === 'arrow' ? resolveArrowPoints(sel, elementsMap) : sel.points;
              if (!rawPts || rawPts.length < 4) return null;
              const curvedPts = getCurvedPoints(rawPts, sel);
              const handlePt = getPointOnArrow(curvedPts, true, 0.5);
              const [x1, y1, x2, y2] = rawPts;
              const dx = x2 - x1;
              const dy = y2 - y1;
              const dist = Math.hypot(dx, dy) || 1;
              const nx = -dy / dist;
              const ny = dx / dist;

              const updateBendFromHandle = (hx, hy, commit) => {
                const ctrlX = 2 * hx - (x1 + x2) / 2;
                const ctrlY = 2 * hy - (y1 + y2) / 2;
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2;
                const perp = Math.round((ctrlX - mx) * nx + (ctrlY - my) * ny);
                const next = elements.map((item) =>
                  item.id === sel.id
                    ? { ...item, controlPoint: { x: ctrlX, y: ctrlY }, bendOffset: perp }
                    : item
                );
                onElementsChange(next, commit);
              };

              return (
                <Circle
                  x={handlePt.x}
                  y={handlePt.y}
                  radius={7}
                  fill="#FFB703"
                  stroke="#1E1B2E"
                  strokeWidth={2}
                  draggable
                  onMouseDown={(e) => {
                    e.cancelBubble = true;
                  }}
                  onDragMove={(e) => {
                    updateBendFromHandle(e.target.x(), e.target.y(), false);
                  }}
                  onDragEnd={(e) => {
                    updateBendFromHandle(e.target.x(), e.target.y(), true);
                  }}
                />
              );
            })()}

          {/* Animated Data Flow Packets (supports Bidirectional Both-Ends Arrows) */}
          {isFlowPlaying &&
            arrows.map((arrow) => {
              const rawPts = resolveArrowPoints(arrow, elementsMap);
              if (rawPts.length < 4) return null;
              const isCurved = arrow.arrowCurve === 'curved';
              const pts = isCurved ? getCurvedPoints(rawPts, arrow) : rawPts;
              const t1 = flowProgress;
              const t2 = (flowProgress + 0.5) % 1;
              const p1 = getPointOnArrow(pts, isCurved, t1);
              const p2 = getPointOnArrow(pts, isCurved, t2);
              const isBidirectional = arrow.arrowHeads === 'both';
              const rp1 = isBidirectional ? getPointOnArrow(pts, isCurved, 1 - t1) : null;
              const rp2 = isBidirectional ? getPointOnArrow(pts, isCurved, 1 - t2) : null;

              return (
                <React.Fragment key={`flow-${arrow.id}`}>
                  <Circle
                    x={p1.x}
                    y={p1.y}
                    radius={5}
                    fill="#38BDF8"
                    shadowColor="#38BDF8"
                    shadowBlur={12}
                    listening={false}
                  />
                  <Circle
                    x={p2.x}
                    y={p2.y}
                    radius={4}
                    fill="#A855F7"
                    shadowColor="#A855F7"
                    shadowBlur={10}
                    listening={false}
                  />
                  {isBidirectional && rp1 && rp2 && (
                    <>
                      <Circle
                        x={rp1.x}
                        y={rp1.y}
                        radius={5}
                        fill="#FF7A66"
                        shadowColor="#FF7A66"
                        shadowBlur={12}
                        listening={false}
                      />
                      <Circle
                        x={rp2.x}
                        y={rp2.y}
                        radius={4}
                        fill="#FCC419"
                        shadowColor="#FCC419"
                        shadowBlur={10}
                        listening={false}
                      />
                    </>
                  )}
                </React.Fragment>
              );
            })}

          {/* Marquee Area Selection Box */}
          {selectionBox && (
            <Rect
              x={selectionBox.x}
              y={selectionBox.y}
              width={selectionBox.width}
              height={selectionBox.height}
              fill="rgba(121, 80, 242, 0.1)"
              stroke="#7950F2"
              strokeWidth={1.5}
              dash={[6, 4]}
              listening={false}
            />
          )}

          <Transformer
            ref={trRef}
            rotateEnabled={false}
            keepRatio={Boolean(selectedId && elementsMap.get(selectedId)?.type === 'tech')}
            enabledAnchors={
              selectedId && elementsMap.get(selectedId)?.type === 'text'
                ? [
                    'top-left',
                    'top-right',
                    'middle-left',
                    'middle-right',
                    'bottom-left',
                    'bottom-right',
                  ]
                : selectedId && elementsMap.get(selectedId)?.type === 'tech'
                ? ['top-left', 'top-right', 'bottom-left', 'bottom-right']
                : undefined
            }
            borderStroke="#7950F2"
            anchorStroke="#7950F2"
            anchorFill={isDark ? '#1E1C29' : '#FFFFFF'}
            anchorSize={8}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 40 || newBox.height < 20) {
                return oldBox;
              }
              return newBox;
            }}
          />
        </Layer>

        {/* Collaborator Live Cursors & Laser Pointer Trails Layer */}
        <Layer listening={false}>
          <LiveCursors
            cursors={cursors}
            activePageId={activePageId}
            stageScale={stageScale}
          />

          {laserTrail.length > 1 && (
            <Line
              points={laserTrail.flatMap((p) => [p.x, p.y])}
              stroke={laserColor}
              strokeWidth={4}
              tension={0.5}
              lineCap="round"
              lineJoin="round"
              shadowColor={laserColor}
              shadowBlur={14}
              opacity={0.9}
            />
          )}

          {Object.entries(remoteLasers).map(([sid, laser]) => {
            if (!laser || laser.pageId !== activePageId || !laser.points || laser.points.length < 2) {
              return null;
            }
            const rColor = laser.color || '#FF4D4F';
            return (
              <Line
                key={`laser-${sid}`}
                points={laser.points.flatMap((p) => [p.x, p.y])}
                stroke={rColor}
                strokeWidth={4}
                tension={0.5}
                lineCap="round"
                lineJoin="round"
                shadowColor={rColor}
                shadowBlur={14}
                opacity={0.85}
              />
            );
          })}
        </Layer>
      </Stage>

      {/* Direct On-Canvas Inline Textarea Overlay */}
      {editingText && !isReadOnly && (
        <textarea
          ref={textareaRef}
          autoFocus
          value={textDraft}
          onMouseDown={(e) => e.stopPropagation()}
          onMouseUp={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            setTextDraft(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${e.target.scrollHeight}px`;
          }}
          onBlur={() => {
            if (Date.now() - editingTextMountTimeRef.current < 150) {
              setTimeout(() => textareaRef.current?.focus(), 0);
              return;
            }
            commitInlineText();
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
              e.preventDefault();
              commitInlineText();
            }
          }}
          placeholder="Type here..."
          rows={1}
          style={{
            position: 'absolute',
            left: `${stagePos.x + editingText.x * stageScale}px`,
            top: `${stagePos.y + editingText.y * stageScale}px`,
            width: `${Math.max(120, (editingText.width || 240) * stageScale)}px`,
            fontSize: `${(editingText.fontSize || 32) * stageScale}px`,
            fontFamily: editingText.fontFamily || "'Patrick Hand', cursive",
            fontWeight: editingText.fontWeight || 'normal',
            fontStyle: editingText.fontStyle || 'normal',
            textDecoration: editingText.textDecoration || 'none',
            textAlign: editingText.align || 'left',
            color: editingText.fill || (isDark ? '#F1EFEA' : '#1E1B2E'),
            opacity: editingText.opacity ?? 1,
            lineHeight: 1.25,
            background: 'transparent',
            border: '1.5px dashed #7950F2',
            borderRadius: '6px',
            outline: 'none',
            resize: 'none',
            overflow: 'hidden',
            padding: '0px',
            margin: '0px',
            zIndex: 35,
          }}
        />
      )}

      {/* Inline Floating Tech Node Editor */}
      {editingElement && editingElement.type === 'tech' && !isReadOnly && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/35 backdrop-blur-[1px]">
          <div className="sketch-card w-full max-w-sm p-5">
            <h3 className="mb-3 text-lg font-bold">
              {editingElement.type === 'tech' ? 'Edit System Node' : 'Edit Text Label'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
                  {editingElement.type === 'tech' ? 'Title' : 'Text'}
                </label>
                <input
                  type="text"
                  autoFocus
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitTextEdit();
                    if (e.key === 'Escape') setEditingElement(null);
                  }}
                  className="sketch-input w-full px-3 py-2 text-sm font-bold"
                />
              </div>

              {editingElement.type === 'tech' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--ink-muted)]">
                    Subtitle / Notes
                  </label>
                  <input
                    type="text"
                    value={editSubtitle}
                    onChange={(e) => setEditSubtitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitTextEdit();
                      if (e.key === 'Escape') setEditingElement(null);
                    }}
                    placeholder="e.g., Port 5432, Read Replicas"
                    className="sketch-input w-full px-3 py-2 text-sm font-bold"
                  />
                </div>
              )}
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingElement(null)}
                className="sketch-btn bg-[var(--surface)] px-3 py-1.5 text-xs font-bold hover:bg-[var(--hover-bg)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={commitTextEdit}
                className="sketch-btn bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}