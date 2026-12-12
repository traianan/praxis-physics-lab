import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BatteryCharging,
  CircleDot,
  Eye,
  Gauge,
  Lightbulb,
  Minus,
  MousePointer,
  Pause,
  Play,
  RotateCcw,
  ToggleLeft,
  Trash2,
  Undo2,
  X,
  Zap,
} from 'lucide-react';
import {
  CircuitComponent,
  CircuitSolution,
  ComponentType,
  GridPoint,
} from '../types/circuit';
import {
  formatCurrent,
  formatPower,
  formatVoltage,
  pointKey,
} from '../utils/circuitSolver';
import { CIRCUIT_PRESETS } from '../data/presets';
import { NotationText } from './NotationText';

export type ToolMode = 'select' | 'delete' | ComponentType;

interface CircuitCanvasProps {
  components: CircuitComponent[];
  solution: CircuitSolution;
  selectedId: string | null;
  onSelectComponent: (id: string | null) => void;
  onUpdateComponents: (next: CircuitComponent[], pushHistory?: boolean) => void;
  onUndo: () => void;
  canUndo: boolean;
  onLoadPreset: (presetId: string) => void;
  activePresetId: string;
  belowDiagram?: React.ReactNode;
}

const GRID_COLS = 12;
const GRID_ROWS = 8;
const CELL = 68;
const PAD = 38;
const SVG_W = (GRID_COLS - 1) * CELL + PAD * 2;
const SVG_H = (GRID_ROWS - 1) * CELL + PAD * 2;
const CIRCUIT_TOOL_DRAG_TYPE = 'application/x-praxis-circuit-tool';

const CIRCUIT_MODEL_LABELS: Record<string, { ro: string; en: string }> = {
  'ohm-simplu': { ro: 'Legea lui Ohm', en: 'Ohm’s law' },
  serie: { ro: 'Rezistoare în serie', en: 'Resistors in series' },
  paralel: { ro: 'Rezistoare în paralel', en: 'Resistors in parallel' },
  'kirchhoff-2-ochiuri': {
    ro: 'Rețea Kirchhoff cu două surse',
    en: 'Two-source Kirchhoff network',
  },
  wheatstone: { ro: 'Puntea Wheatstone', en: 'Wheatstone bridge' },
  gol: { ro: 'Tablă goală', en: 'Blank workbench' },
};

function toSvg(p: GridPoint): { x: number; y: number } {
  return { x: PAD + p.x * CELL, y: PAD + p.y * CELL };
}

function getResistorBandColors(ohms: number): [string, string, string] {
  const palette = [
    '#1F2937', // 0 Black
    '#78350F', // 1 Brown
    '#DC2626', // 2 Red
    '#EA580C', // 3 Orange
    '#EAB308', // 4 Yellow
    '#16A34A', // 5 Green
    '#2563EB', // 6 Blue
    '#7C3AED', // 7 Violet
    '#6B7280', // 8 Grey
    '#F8FAFC', // 9 White
  ];
  const rounded = Math.max(1, Math.round(ohms));
  if (rounded < 10) {
    return [palette[0], palette[rounded], palette[0]];
  }
  const str = String(rounded);
  const d1 = Number(str[0]) || 1;
  const d2 = Number(str[1]) || 0;
  const mult = Math.min(9, Math.max(0, str.length - 2));
  return [palette[d1], palette[d2], palette[mult]];
}

const TOOL_ITEMS: {
  id: ToolMode;
  label: string;
  shortDesc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'select',
    label: 'Selectează',
    shortDesc: 'Editează valori',
    icon: <MousePointer className="w-4 h-4" />,
  },
  {
    id: 'wire',
    label: 'Conductor',
    shortDesc: 'Fir de legătură',
    icon: <Minus className="w-4 h-4" />,
  },
  {
    id: 'source',
    label: 'Sursă CC',
    shortDesc: 'Baterie (E, r)',
    icon: <BatteryCharging className="w-4 h-4" />,
  },
  {
    id: 'resistor',
    label: 'Rezistor',
    shortDesc: 'Rezistență R',
    icon: <Zap className="w-4 h-4" />,
  },
  {
    id: 'bulb',
    label: 'Bec',
    shortDesc: 'Lampă sarcină',
    icon: <Lightbulb className="w-4 h-4" />,
  },
  {
    id: 'switch',
    label: 'Întrerupător',
    shortDesc: 'Comutator K',
    icon: <ToggleLeft className="w-4 h-4" />,
  },
  {
    id: 'ammeter',
    label: 'Ampermetru',
    shortDesc: 'În serie (I)',
    icon: <Gauge className="w-4 h-4" />,
  },
  {
    id: 'voltmeter',
    label: 'Voltmetru',
    shortDesc: 'În paralel (U)',
    icon: <CircleDot className="w-4 h-4" />,
  },
  {
    id: 'delete',
    label: 'Șterge',
    shortDesc: 'Elimină piesa',
    icon: <Trash2 className="w-4 h-4" />,
  },
];

function isPlaceableTool(value: string): value is ComponentType {
  return TOOL_ITEMS.some(
    (item) => item.id === value && item.id !== 'select' && item.id !== 'delete',
  );
}

function hasClosedSourceLoop(components: CircuitComponent[]): boolean {
  const conductingEdges = components.filter(
    (component) => !(component.type === 'switch' && component.isClosed === false),
  );

  for (const source of conductingEdges.filter((component) => component.type === 'source')) {
    const start = pointKey(source.from);
    const target = pointKey(source.to);
    if (start === target) continue;

    const adjacent = new Map<string, string[]>();
    for (const component of conductingEdges) {
      if (component.id === source.id) continue;
      const from = pointKey(component.from);
      const to = pointKey(component.to);
      if (from === to) continue;
      adjacent.set(from, [...(adjacent.get(from) ?? []), to]);
      adjacent.set(to, [...(adjacent.get(to) ?? []), from]);
    }

    const visited = new Set([start]);
    const queue = [start];
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === target) return true;
      for (const next of adjacent.get(current) ?? []) {
        if (visited.has(next)) continue;
        visited.add(next);
        queue.push(next);
      }
    }
  }

  return false;
}

function nextLabelForType(type: ComponentType, existing: CircuitComponent[]): string {
  const prefixes: Record<ComponentType, string> = {
    source: 'E',
    resistor: 'R',
    bulb: 'B',
    switch: 'K',
    ammeter: 'A',
    voltmeter: 'V',
    wire: 'Fir',
  };
  if (type === 'wire') return 'Fir';
  const count = existing.filter((c) => c.type === type).length + 1;
  return `${prefixes[type]}${count}`;
}

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({
  components,
  solution,
  selectedId,
  onSelectComponent,
  onUpdateComponents,
  onUndo,
  canUndo,
  onLoadPreset,
  activePresetId,
  belowDiagram,
}) => {
  const [tool, setTool] = useState<ToolMode>('select');
  const [visualMode, setVisualMode] = useState<'schematic' | 'realistic'>('realistic');
  const [flowMode, setFlowMode] = useState<'conventional' | 'electrons'>('conventional');
  const [isFlowAnimated, setIsFlowAnimated] = useState(true);
  const [dragStart, setDragStart] = useState<GridPoint | null>(null);
  const [hoverNode, setHoverNode] = useState<GridPoint | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (tool === 'select' || tool === 'delete') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setDragStart(null);
      setTool('select');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dragStart, tool]);

  const selectedComp = useMemo(
    () => components.find((c) => c.id === selectedId) ?? null,
    [components, selectedId]
  );
  const activeCircuitLabel = CIRCUIT_MODEL_LABELS[activePresetId] ?? {
    ro: 'Circuit personalizat',
    en: 'Custom circuit',
  };
  const showOpenCircuitHint = useMemo(
    () => components.length > 0 && !hasClosedSourceLoop(components),
    [components],
  );

  // Node degree map for solder junction dots
  const nodeDegrees = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of components) {
      const k1 = pointKey(c.from);
      const k2 = pointKey(c.to);
      map.set(k1, (map.get(k1) ?? 0) + 1);
      map.set(k2, (map.get(k2) ?? 0) + 1);
    }
    return map;
  }, [components]);

  const diagramCenter = useMemo(() => {
    const points = components.flatMap((component) => [toSvg(component.from), toSvg(component.to)]);
    if (points.length === 0) return { x: SVG_W / 2, y: SVG_H / 2 };
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    return {
      x: (Math.min(...xs) + Math.max(...xs)) / 2,
      y: (Math.min(...ys) + Math.max(...ys)) / 2,
    };
  }, [components]);

  const getNearestGridPoint = (clientX: number, clientY: number): GridPoint | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const svgX = ((clientX - rect.left) / rect.width) * SVG_W;
    const svgY = ((clientY - rect.top) / rect.height) * SVG_H;
    const gx = Math.round((svgX - PAD) / CELL);
    const gy = Math.round((svgY - PAD) / CELL);
    if (gx < 0 || gx >= GRID_COLS || gy < 0 || gy >= GRID_ROWS) return null;
    return { x: gx, y: gy };
  };

  const placeComponent = (from: GridPoint, to: GridPoint, type: ComponentType) => {
    if (from.x === to.x && from.y === to.y) return;

    const id = `${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newComp: CircuitComponent = {
      id,
      type,
      label: nextLabelForType(type, components),
      from,
      to,
      ...(type === 'source' ? { emf: 12, resistance: 0 } : {}),
      ...(type === 'resistor' ? { resistance: 20 } : {}),
      ...(type === 'bulb' ? { resistance: 25 } : {}),
      ...(type === 'switch' ? { isClosed: true } : {}),
      ...(type === 'ammeter' ? { resistance: 0.0001 } : {}),
    };

    onUpdateComponents([...components, newComp], true);
    onSelectComponent(id);
  };

  const handlePaletteDragStart = (
    e: React.DragEvent<HTMLButtonElement>,
    type: ToolMode,
  ) => {
    if (type === 'select' || type === 'delete') {
      e.preventDefault();
      return;
    }
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData(CIRCUIT_TOOL_DRAG_TYPE, type);
  };

  const handleSvgDragOver = (e: React.DragEvent<SVGSVGElement>) => {
    if (!Array.from(e.dataTransfer.types).includes(CIRCUIT_TOOL_DRAG_TYPE)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleSvgDrop = (e: React.DragEvent<SVGSVGElement>) => {
    const droppedTool = e.dataTransfer.getData(CIRCUIT_TOOL_DRAG_TYPE);
    if (!isPlaceableTool(droppedTool)) return;
    e.preventDefault();
    const point = getNearestGridPoint(e.clientX, e.clientY);
    if (!point) return;
    setTool(droppedTool);
    setDragStart(point);
    setHoverNode(point);
    onSelectComponent(null);
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool === 'select' || tool === 'delete') return;
    const pt = getNearestGridPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (!dragStart) {
      setDragStart(pt);
    } else {
      if (dragStart.x === pt.x && dragStart.y === pt.y) {
        setDragStart(null);
      } else {
        placeComponent(dragStart, pt, tool);
        setDragStart(null);
      }
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = getNearestGridPoint(e.clientX, e.clientY);
    setHoverNode(pt);
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool === 'select' || tool === 'delete' || !dragStart) return;
    const pt = getNearestGridPoint(e.clientX, e.clientY);
    if (pt && (pt.x !== dragStart.x || pt.y !== dragStart.y)) {
      placeComponent(dragStart, pt, tool);
      setDragStart(null);
    }
  };

  const handleComponentClick = (e: React.MouseEvent, comp: CircuitComponent) => {
    e.stopPropagation();
    if (tool === 'delete') {
      const next = components.filter((c) => c.id !== comp.id);
      onUpdateComponents(next, true);
      if (selectedId === comp.id) onSelectComponent(null);
      return;
    }

    if (comp.type === 'switch' && tool === 'select') {
      const next = components.map((c) =>
        c.id === comp.id ? { ...c, isClosed: !c.isClosed } : c
      );
      onUpdateComponents(next, true);
    }

    onSelectComponent(comp.id);
  };

  const updateSelectedField = (patch: Partial<CircuitComponent>) => {
    if (!selectedComp) return;
    const next = components.map((c) =>
      c.id === selectedComp.id ? { ...c, ...patch } : c
    );
    onUpdateComponents(next, false);
  };

  const flipSelectedPolarity = () => {
    if (!selectedComp) return;
    const next = components.map((c) =>
      c.id === selectedComp.id ? { ...c, from: c.to, to: c.from } : c
    );
    onUpdateComponents(next, true);
  };

  const deleteSelected = () => {
    if (!selectedComp) return;
    onUpdateComponents(
      components.filter((c) => c.id !== selectedComp.id),
      true
    );
    onSelectComponent(null);
  };

  const hoveredVoltage = hoverNode
    ? solution.nodeVoltages[pointKey(hoverNode)]
    : undefined;
  const hoveredKirchhoffNode = hoverNode
    ? solution.kirchhoffNodes.find(
        (node) => node.x === hoverNode.x && node.y === hoverNode.y
      )
    : undefined;

  const selectedResult = selectedComp
    ? solution.components[selectedComp.id]
    : undefined;

  const renderComponentVisual = (comp: CircuitComponent) => {
    const p1 = toSvg(comp.from);
    const p2 = toSvg(comp.to);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const normalX = len ? -dy / len : 0;
    const normalY = len ? dx / len : -1;
    const labelSide = normalX * (midX - diagramCenter.x) + normalY * (midY - diagramCenter.y) >= 0 ? 1 : -1;
    const labelWidth = comp.type === 'source' ? 98 : 64;
    const labelHeight = comp.type === 'source' ? 30 : 16;
    const labelHalfWidth = labelWidth / 2;
    const labelHalfHeight = labelHeight / 2;
    const labelGap = 8;
    const symbolHalfExtent = comp.type === 'source' ? 14 : 18;
    const labelDistance =
      symbolHalfExtent +
      Math.abs(normalX) * labelHalfWidth +
      Math.abs(normalY) * labelHalfHeight +
      labelGap;
    const preferredLabel = {
      x: midX + normalX * labelSide * labelDistance,
      y: midY + normalY * labelSide * labelDistance,
    };
    const alternateLabel = {
      x: midX - normalX * labelSide * labelDistance,
      y: midY - normalY * labelSide * labelDistance,
    };
    const labelFits = (point: { x: number; y: number }) =>
      point.x >= labelHalfWidth + 4 &&
      point.x <= SVG_W - labelHalfWidth - 4 &&
      point.y >= labelHalfHeight + 4 &&
      point.y <= SVG_H - labelHalfHeight - 4;
    const labelPosition = labelFits(preferredLabel)
      ? preferredLabel
      : labelFits(alternateLabel)
        ? alternateLabel
        : preferredLabel;
    const labelX = labelPosition.x;
    const labelY = labelPosition.y;

    const res = solution.components[comp.id];
    const isSelected = comp.id === selectedId;
    const current = res?.current ?? 0;
    const currentAbs = res?.currentAbs ?? 0;
    const isMoving =
      isFlowAnimated &&
      !solution.shortCircuit &&
      comp.type !== 'voltmeter' &&
      currentAbs > 0.001;

    // Determine particle animation direction:
    // Conventional: from -> to when current > 0; to -> from when current < 0
    // Electrons: opposite
    const dirSign =
      (current >= 0 ? 1 : -1) * (flowMode === 'conventional' ? 1 : -1);

    const animDurSec = Math.max(0.35, Math.min(3.5, 1.4 / Math.max(0.18, currentAbs)));

    // Normalize upright label rotation so text never renders upside down
    const labelAngle = angleDeg > 90 || angleDeg < -90 ? angleDeg + 180 : angleDeg;

    const isOpenSwitch = comp.type === 'switch' && !comp.isClosed;
    const wireStroke = isSelected
      ? '#0E4D3A'
      : isOpenSwitch
        ? '#94A3B8'
        : res?.isEnergized
          ? '#1E3A32'
          : '#475569';

    return (
      <g
        key={comp.id}
        className="cursor-pointer group"
        onClick={(e) => handleComponentClick(e, comp)}
      >
        {/* Invisible wide hit target */}
        <line
          x1={p1.x}
          y1={p1.y}
          x2={p2.x}
          y2={p2.y}
          stroke="transparent"
          strokeWidth={24}
        />

        {/* Selection halo */}
        {isSelected && (
          <line
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke="#0E4D3A"
            strokeOpacity={0.18}
            strokeWidth={18}
            strokeLinecap="round"
          />
        )}

        {/* Base conductor line */}
        {comp.type === 'wire' ? (
          <line
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={wireStroke}
            strokeWidth={isSelected ? 4 : 3}
            strokeLinecap="round"
          />
        ) : (
          <g transform={`translate(${midX}, ${midY}) rotate(${angleDeg})`}>
            {/* Lead wires from component center body to terminals */}
            <line
              x1={-len / 2}
              y1={0}
              x2={-22}
              y2={0}
              stroke={wireStroke}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <line
              x1={22}
              y1={0}
              x2={len / 2}
              y2={0}
              stroke={wireStroke}
              strokeWidth={3}
              strokeLinecap="round"
            />

            {/* Component body centered at (0,0), oriented along +X from '-' to '+' */}
            {comp.type === 'source' && (
              <g>
                {visualMode === 'realistic' ? (
                  <>
                    {/* Battery cylinder */}
                    <rect
                      x={-22}
                      y={-13}
                      width={44}
                      height={26}
                      rx={4}
                      fill="#0E4D3A"
                      stroke="#0A3628"
                      strokeWidth={1.5}
                    />
                    {/* Copper positive cap on right ('to' side) */}
                    <rect
                      x={10}
                      y={-13}
                      width={12}
                      height={26}
                      rx={2}
                      fill="#D97706"
                    />
                    <rect x={22} y={-5} width={4} height={10} rx={1} fill="#B45309" />
                    <text
                      x={16}
                      y={4}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={700}
                      fill="#FFFFFF"
                    >
                      +
                    </text>
                    <text
                      x={-11}
                      y={4}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={700}
                      fill="#D1FAE5"
                    >
                      −
                    </text>
                  </>
                ) : (
                  <>
                    <rect x={-10} y={-16} width={20} height={32} fill="#FFFFFF" fillOpacity={0.9} />
                    {/* Negative plate (left, short & thick) */}
                    <line
                      x1={-6}
                      y1={-9}
                      x2={-6}
                      y2={9}
                      stroke="#142922"
                      strokeWidth={4}
                      strokeLinecap="round"
                    />
                    {/* Positive plate (right, long & thin) */}
                    <line
                      x1={6}
                      y1={-17}
                      x2={6}
                      y2={17}
                      stroke="#0E4D3A"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />
                    <text x={13} y={-9} fontSize={10} fontWeight={700} fill="#0E4D3A">
                      +
                    </text>
                    <text x={-16} y={-9} fontSize={10} fontWeight={700} fill="#475569">
                      −
                    </text>
                  </>
                )}
              </g>
            )}

            {comp.type === 'resistor' && (() => {
              const [b1, b2, b3] = getResistorBandColors(comp.resistance ?? 10);
              return visualMode === 'realistic' ? (
                <g>
                  <rect
                    x={-22}
                    y={-10}
                    width={44}
                    height={20}
                    rx={6}
                    fill="#F3E5CE"
                    stroke="#A17F53"
                    strokeWidth={1.5}
                  />
                  <rect x={-14} y={-10} width={4.5} height={20} fill={b1} />
                  <rect x={-5} y={-10} width={4.5} height={20} fill={b2} />
                  <rect x={4} y={-10} width={4.5} height={20} fill={b3} />
                  <rect x={14} y={-10} width={3} height={20} fill="#CA8A04" />
                </g>
              ) : (
                <g>
                  <rect
                    x={-21}
                    y={-9}
                    width={42}
                    height={18}
                    rx={2}
                    fill="#FFFFFF"
                    stroke="#1E3A32"
                    strokeWidth={2.2}
                  />
                </g>
              );
            })()}

            {comp.type === 'bulb' && (() => {
              const power = res?.power ?? 0;
              const glowRatio = Math.min(1, Math.sqrt(power / 12));
              return (
                <g>
                  {glowRatio > 0.05 && (
                    <circle
                      cx={0}
                      cy={0}
                      r={18 + glowRatio * 14}
                      fill="#F59E0B"
                      fillOpacity={0.18 + glowRatio * 0.35}
                    />
                  )}
                  <circle
                    cx={0}
                    cy={0}
                    r={16}
                    fill={
                      glowRatio > 0.05
                        ? `rgba(253, 224, 71, ${0.25 + glowRatio * 0.7})`
                        : '#FFFFFF'
                    }
                    stroke="#1E3A32"
                    strokeWidth={2}
                  />
                  {visualMode === 'realistic' ? (
                    <path
                      d="M -9 3 Q -4 -9 0 0 Q 4 -9 9 3"
                      fill="none"
                      stroke={glowRatio > 0.2 ? '#B45309' : '#475569'}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  ) : (
                    <>
                      <line x1={-10} y1={-10} x2={10} y2={10} stroke="#1E3A32" strokeWidth={2} />
                      <line x1={-10} y1={10} x2={10} y2={-10} stroke="#1E3A32" strokeWidth={2} />
                    </>
                  )}
                </g>
              );
            })()}

            {comp.type === 'switch' && (
              <g>
                <rect x={-22} y={-12} width={44} height={24} fill="#FFFFFF" fillOpacity={0.01} />
                <circle cx={-16} cy={0} r={3.5} fill="#0E4D3A" />
                <circle cx={16} cy={0} r={3.5} fill="#0E4D3A" />
                {comp.isClosed ? (
                  <line
                    x1={-16}
                    y1={0}
                    x2={16}
                    y2={0}
                    stroke="#0E4D3A"
                    strokeWidth={3.2}
                    strokeLinecap="round"
                  />
                ) : (
                  <line
                    x1={-16}
                    y1={0}
                    x2={13}
                    y2={-15}
                    stroke="#D97706"
                    strokeWidth={3.2}
                    strokeLinecap="round"
                  />
                )}
              </g>
            )}

            {(comp.type === 'ammeter' || comp.type === 'voltmeter') && (
              <g>
                {visualMode === 'realistic' ? (
                  <rect
                    x={-22}
                    y={-14}
                    width={44}
                    height={28}
                    rx={6}
                    fill={comp.type === 'ammeter' ? '#0F3D2E' : '#1E293B'}
                    stroke="#0A291F"
                    strokeWidth={1.5}
                  />
                ) : (
                  <circle
                    cx={0}
                    cy={0}
                    r={17}
                    fill="#FFFFFF"
                    stroke={comp.type === 'ammeter' ? '#0E4D3A' : '#1D4ED8'}
                    strokeWidth={2.2}
                  />
                )}
              </g>
            )}
          </g>
        )}

        {/* Animated current flow markers along wire / active components */}
        {isMoving && comp.type !== 'switch' && (
          <g>
            {[0, 0.33, 0.66].map((offset) => {
              const beginStr = `-${(offset * animDurSec).toFixed(2)}s`;
              const pathD =
                dirSign > 0
                  ? `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`
                  : `M ${p2.x} ${p2.y} L ${p1.x} ${p1.y}`;
              return (
                <circle
                  key={offset}
                  r={3.2}
                  fill={flowMode === 'conventional' ? '#D97706' : '#0284C7'}
                  stroke="#FFFFFF"
                  strokeWidth={0.8}
                >
                  <animateMotion
                    dur={`${animDurSec.toFixed(2)}s`}
                    repeatCount="indefinite"
                    begin={beginStr}
                    path={pathD}
                  />
                </circle>
              );
            })}
          </g>
        )}

        {/* Upright Digital Readout / Value Label */}
        {comp.type !== 'wire' && (
          <g transform={`translate(${midX}, ${midY})`}>
            {(comp.type === 'ammeter' || comp.type === 'voltmeter') ? (
              <g transform={`rotate(${labelAngle})`}>
                {visualMode === 'realistic' ? (
                  <>
                    <text
                      x={0}
                      y={-3}
                      textAnchor="middle"
                      fontSize={8.5}
                      fontWeight={700}
                      fill={comp.type === 'ammeter' ? '#A7F3D0' : '#93C5FD'}
                    >
                      {comp.label} ({comp.type === 'ammeter' ? 'A' : 'V'})
                    </text>
                    <text
                      x={0}
                      y={8.5}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                      fill="#FFFFFF"
                    >
                      {comp.type === 'ammeter'
                        ? formatCurrent(res?.currentAbs ?? 0)
                        : formatVoltage(res?.voltageAbs ?? 0)}
                    </text>
                  </>
                ) : (
                  <>
                    <text
                      x={0}
                      y={4}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={700}
                      fill={comp.type === 'ammeter' ? '#0E4D3A' : '#1D4ED8'}
                    >
                      {comp.type === 'ammeter' ? 'A' : 'V'}
                    </text>
                    <g transform="translate(0, -24)">
                      <rect
                        x={-30}
                        y={-10}
                        width={60}
                        height={17}
                        rx={4}
                        fill={comp.type === 'ammeter' ? '#0E4D3A' : '#1E3A8A'}
                      />
                      <text
                        x={0}
                        y={2}
                        textAnchor="middle"
                        fontSize={9.5}
                        fontWeight={600}
                        fontFamily="JetBrains Mono, monospace"
                        fill="#FFFFFF"
                      >
                        {comp.type === 'ammeter'
                          ? formatCurrent(res?.currentAbs ?? 0)
                          : formatVoltage(res?.voltageAbs ?? 0)}
                      </text>
                    </g>
                  </>
                )}
              </g>
            ) : (
              <g transform={`translate(${labelX - midX}, ${labelY - midY})`}>
                <rect
                  x={-labelHalfWidth}
                  y={-labelHalfHeight}
                  width={labelWidth}
                  height={labelHeight}
                  rx={4}
                  fill="#FFFFFF"
                  fillOpacity={0.92}
                  stroke="#DCE5DF"
                  strokeWidth={1}
                />
                {comp.type === 'source' ? (
                  <text
                    x={0}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={600}
                    fontFamily="JetBrains Mono, monospace"
                    fill="#142922"
                  >
                    <tspan x={0} y={-3}>{`${comp.label}: ${comp.emf ?? 12} V`}</tspan>
                    <tspan x={0} y={9}>{`r = ${(comp.resistance ?? 0).toFixed(1)} Ω`}</tspan>
                  </text>
                ) : (
                  <text
                    x={0}
                    y={1.5}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={600}
                    fontFamily="JetBrains Mono, monospace"
                    fill="#142922"
                  >
                    {comp.type === 'switch'
                      ? `${comp.label}: ${comp.isClosed ? 'Închis' : 'Deschis'}`
                      : `${comp.label}: ${comp.resistance ?? 10}Ω`}
                  </text>
                )}
              </g>
            )}
          </g>
        )}
      </g>
    );
  };

  return (
    <div className="space-y-4">
      {/* Preset & Workbench Toolbar */}
      <div className="bg-white border border-[#D9E3DD] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-[#4B665C] mr-1.5 whitespace-nowrap">
            Circuite model:
          </span>
          {CIRCUIT_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onLoadPreset(preset.id)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0E4D3A] text-white'
                    : 'bg-[#F3F7F4] text-[#1E3A32] hover:bg-[#E5EFE9] border border-[#DCE6E0]'
                }`}
              >
                <NotationText text={preset.title.split(' (')[0]} />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() =>
              setVisualMode((m) => (m === 'realistic' ? 'schematic' : 'realistic'))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F3F7F4] text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#E5EFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            {visualMode === 'realistic' ? 'Aspect: Realist' : 'Aspect: Schematic'}
          </button>

          <button
            type="button"
            onClick={() =>
              setFlowMode((f) =>
                f === 'conventional' ? 'electrons' : 'conventional'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F3F7F4] text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#E5EFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {flowMode === 'conventional' ? 'Sens: + → −' : 'Sens: Electroni (− → +)'}
          </button>

          <button
            type="button"
            onClick={() => setIsFlowAnimated((a) => !a)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F3F7F4] text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#E5EFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFlowAnimated ? (
              <>
                <Pause className="w-3.5 h-3.5" /> Pauză flux
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" /> Pornește flux
              </>
            )}
          </button>
        </div>
      </div>

      {/* Short Circuit Warning */}
      {solution.shortCircuit && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-300 text-rose-900 rounded-xl px-4 py-3 flex items-center gap-3 text-sm"
        >
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <span className="font-semibold">Atenție — Scurtcircuit: </span>
            <span>{solution.shortCircuitMessage}</span>
          </div>
        </div>
      )}

      {/* Main 3-Column Lab Workspace: Toolbox | SVG Canvas | Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Trusa de scule */}
        <div className="lg:col-span-12 2xl:col-span-2 bg-white border border-[#D9E3DD] rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between border-b border-[#E8EFEA] pb-2">
            <h2 className="text-sm font-bold text-[#142922]">Trusa de scule</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-1 gap-1.5">
            {TOOL_ITEMS.map((item) => {
              const active = tool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  draggable={item.id !== 'select' && item.id !== 'delete'}
                  onDragStart={(event) => handlePaletteDragStart(event, item.id)}
                  onClick={() => {
                    setTool(item.id);
                    setDragStart(null);
                  }}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                    item.id === 'select' || item.id === 'delete'
                      ? 'cursor-pointer'
                      : 'cursor-grab active:cursor-grabbing'
                  } ${
                    active
                      ? item.id === 'delete'
                        ? 'bg-rose-700 text-white'
                        : 'bg-[#0E4D3A] text-white'
                      : 'bg-[#F7FAF8] text-[#1D3B32] hover:bg-[#EAF2ED] border border-[#E2EBE5]'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold truncate">
                      {item.label}
                    </span>
                    <span
                      className={`block text-[11px] truncate ${
                        active ? 'text-white/80' : 'text-[#5A756B]'
                      }`}
                    >
                      {item.shortDesc}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#E8EFEA] grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="w-full inline-flex items-center justify-start gap-2 px-3 py-2 min-h-11 rounded-lg text-xs font-medium whitespace-nowrap bg-[#F3F7F4] text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#E5EFE9] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Înapoi
            </button>
            <button
              type="button"
              onClick={() => onLoadPreset('gol')}
              className="w-full inline-flex items-center justify-start gap-2 px-3 py-2 min-h-11 rounded-lg text-xs font-medium whitespace-nowrap bg-[#F3F7F4] text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#E5EFE9] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Golește
            </button>
          </div>

        </div>

        {/* Center: Interactive Circuit Board */}
        <div className="lg:col-span-8 2xl:col-span-7 bg-white border border-[#D9E3DD] rounded-xl p-3">
          <div className="circuit-canvas-toolbar grid gap-1 pb-2 mb-2 border-b border-[#E8EFEA] text-xs text-[#4B665C]">
            <div className="grid grid-cols-1 items-center gap-2 min-h-11 sm:grid-cols-[minmax(0,1fr)_max-content]">
              <span className="block leading-5 min-h-11 min-w-0">
                {tool === 'select' ? (
                  <NotationText
                    text="Mod Selectare: apasă pe un element pentru a-i modifica valorile sau pe un întrerupător pentru a-l comuta."
                    textEn="Select mode: tap a component to edit its values, or tap a switch to toggle it."
                  />
                ) : tool === 'delete' ? (
                  <NotationText
                    text="Mod Ștergere: apasă pe orice element sau fir pentru a-l elimina de pe placă."
                    textEn="Delete mode: tap a component or wire to remove it from the board."
                  />
                ) : dragStart ? (
                  <NotationText
                    text={`Punct de plecare pe grilă (${dragStart.x}, ${dragStart.y}) selectat — alege al doilea punct pe grilă pentru a plasa piesa.`}
                    textEn={`Starting grid point (${dragStart.x}, ${dragStart.y}) selected — choose a second grid point to place the component.`}
                  />
                ) : (
                  <NotationText
                    text="Trage o piesă din Trusa de scule pe un punct al grilei, apoi alege al doilea punct. Sau selectează piesa și alege două puncte. Apasă „Încheie plasarea” sau Esc ca să revii la Selectare."
                    textEn="Drag a component from the toolbox to a grid point, then choose a second point. Or select a component and choose two points. Tap “Finish placement” or press Esc to return to Select."
                  />
                )}
              </span>
              <button
                type="button"
                aria-keyshortcuts="Escape"
                aria-hidden={tool === 'select' || tool === 'delete'}
                tabIndex={tool === 'select' || tool === 'delete' ? -1 : 0}
                disabled={tool === 'select' || tool === 'delete'}
                onClick={() => {
                  setDragStart(null);
                  setTool('select');
                }}
                className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-lg border border-[#C6DDD0] bg-white text-[#0E4D3A] font-semibold whitespace-nowrap hover:bg-[#EEF5F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4D3A] ${tool === 'select' || tool === 'delete' ? 'invisible pointer-events-none' : ''}`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <NotationText text="Încheie plasarea · Esc" textEn="Finish placement · Esc" />
              </button>
            </div>
            <span className="block min-h-5 whitespace-nowrap font-mono tabular-nums font-semibold text-[#0E4D3A]">
              {hoverNode && hoveredVoltage !== undefined ? (
                <NotationText
                  text={`Punct pe grilă (${hoverNode.x}, ${hoverNode.y})${hoveredKirchhoffNode ? ' | Nod' : ''}: V = ${formatVoltage(hoveredVoltage)}`}
                  textEn={`Grid point (${hoverNode.x}, ${hoverNode.y})${hoveredKirchhoffNode ? ' | Node' : ''}: V = ${formatVoltage(hoveredVoltage)}`}
                />
              ) : (
                <span aria-hidden="true" className="invisible">Grid point (0, 0): V = 00.00 V</span>
              )}
            </span>
          </div>

          <div className="relative bg-[#FAFDFB] border border-[#E3ECE6] rounded-lg overflow-hidden">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className={`w-full h-auto select-none touch-none ${
                tool === 'select'
                  ? 'cursor-default'
                  : tool === 'delete'
                    ? 'cursor-not-allowed'
                    : 'cursor-crosshair'
              }`}
              onDragOver={handleSvgDragOver}
              onDrop={handleSvgDrop}
              onPointerDown={handleSvgPointerDown}
              onPointerMove={handleSvgPointerMove}
              onPointerUp={handleSvgPointerUp}
              onPointerLeave={() => setHoverNode(null)}
              onClick={() => {
                if (tool === 'select') onSelectComponent(null);
              }}
            >
              {/* Grid dots */}
              {Array.from({ length: GRID_ROWS }).map((_, gy) =>
                Array.from({ length: GRID_COLS }).map((__, gx) => {
                  const pt = toSvg({ x: gx, y: gy });
                  const key = `${gx},${gy}`;
                  const deg = nodeDegrees.get(key) ?? 0;
                  const isStart =
                    dragStart && dragStart.x === gx && dragStart.y === gy;
                  const isHover =
                    hoverNode && hoverNode.x === gx && hoverNode.y === gy;

                  return (
                    <g key={key}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={deg >= 3 ? 4.8 : deg > 0 ? 3.2 : 1.8}
                        fill={
                          deg >= 3
                            ? '#0E4D3A'
                            : deg > 0
                              ? '#334155'
                              : '#CBD5E1'
                        }
                      />
                      {(isStart || (isHover && tool !== 'select' && tool !== 'delete')) && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={8}
                          fill="none"
                          stroke="#0E4D3A"
                          strokeWidth={2}
                          strokeOpacity={isStart ? 0.9 : 0.45}
                        />
                      )}
                    </g>
                  );
                })
              )}

              {/* Ghost preview line while wiring */}
              {dragStart &&
                hoverNode &&
                (dragStart.x !== hoverNode.x || dragStart.y !== hoverNode.y) && (
                  <line
                    x1={toSvg(dragStart).x}
                    y1={toSvg(dragStart).y}
                    x2={toSvg(hoverNode).x}
                    y2={toSvg(hoverNode).y}
                    stroke="#0E4D3A"
                    strokeWidth={3}
                    strokeDasharray="6 5"
                    strokeOpacity={0.65}
                  />
                )}

              {/* Wires first, then active components on top */}
              {components
                .filter((c) => c.type === 'wire')
                .map((c) => renderComponentVisual(c))}
              {components
                .filter((c) => c.type !== 'wire')
                .map((c) => renderComponentVisual(c))}
            </svg>

            {showOpenCircuitHint && (
              <div
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="pointer-events-none absolute right-2 top-2 z-10 flex w-fit max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50/95 px-2.5 py-1.5 text-amber-950 shadow-sm sm:max-w-48"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <strong className="text-[11px] leading-4">
                  <NotationText text="Închide circuitul!" textEn="Close the circuit!" />
                </strong>
              </div>
            )}

            {components.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="bg-white/90 border border-[#D9E3DD] rounded-xl px-5 py-3 text-center max-w-sm shadow-xs">
                  <p className="text-sm font-semibold text-[#142922]">
                    Tabla de montaj este goală
                  </p>
                  <p className="text-xs text-[#4B665C] mt-1">
                    <NotationText
                      text="Trage o piesă din Trusa de scule pe un punct al grilei, apoi alege al doilea punct; sau alege un circuit model de sus."
                      textEn="Drag a component from the toolbox to a grid point, then choose a second point; or choose a circuit preset above."
                    />
                  </p>
                </div>
              </div>
            )}
          </div>

          {belowDiagram}
        </div>

        {/* Right: Component Inspector & Global Summary */}
        <div className="lg:col-span-4 2xl:col-span-3 space-y-3">
          {/* Selected Component Card */}
          <div className="bg-white border border-[#D9E3DD] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E8EFEA] pb-2">
              <h2 className="text-sm font-bold text-[#142922]">
                {selectedComp
                  ? `Inspector: ${selectedComp.label}`
                  : 'Inspector componentă'}
              </h2>
              {selectedComp && (
                <button
                  type="button"
                  onClick={deleteSelected}
                  title="Șterge elementul"
                  className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {selectedComp ? (
              <div className="space-y-3">
                <div>
                  <label htmlFor="selected-component-label" className="block text-xs font-medium text-[#4B665C] mb-1">
                    Etichetă element
                  </label>
                  <input
                    id="selected-component-label"
                    type="text"
                    maxLength={10}
                    value={selectedComp.label}
                    onChange={(e) => updateSelectedField({ label: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm font-mono bg-[#F7FAF8] border border-[#D4E0D9] rounded-lg focus:outline-none focus:border-[#0E4D3A]"
                  />
                </div>

                {selectedComp.type === 'source' && (
                  <>
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="source-emf-slider" className="font-medium text-[#4B665C]">
                          T.e.m. (E)
                        </label>
                        <span className="font-mono tabular-nums font-bold text-[#0E4D3A]">
                          {(selectedComp.emf ?? 12).toFixed(1)} V
                        </span>
                      </div>
                      <input
                        id="source-emf-slider"
                        type="range"
                        min={0.5}
                        max={24}
                        step={0.5}
                        value={selectedComp.emf ?? 12}
                        onChange={(e) =>
                          updateSelectedField({ emf: Number(e.target.value) })
                        }
                        className="w-full lab-slider"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="source-resistance-slider" className="font-medium text-[#4B665C]">
                          Rezistență internă (r)
                        </label>
                        <span className="font-mono tabular-nums font-bold text-[#0E4D3A]">
                          {(selectedComp.resistance ?? 0).toFixed(1)} Ω
                        </span>
                      </div>
                      <input
                        id="source-resistance-slider"
                        type="range"
                        min={0}
                        max={10}
                        step={0.5}
                        value={selectedComp.resistance ?? 0}
                        onChange={(e) =>
                          updateSelectedField({
                            resistance: Number(e.target.value),
                          })
                        }
                        className="w-full lab-slider"
                      />
                    </div>
                  </>
                )}

                {(selectedComp.type === 'resistor' ||
                  selectedComp.type === 'bulb') && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label htmlFor="load-resistance-slider" className="font-medium text-[#4B665C]">
                        Rezistență (R)
                      </label>
                      <span className="font-mono tabular-nums font-bold text-[#0E4D3A]">
                        {selectedComp.resistance ?? 10} Ω
                      </span>
                    </div>
                    <input
                      id="load-resistance-slider"
                      type="range"
                      min={1}
                      max={150}
                      step={1}
                      value={Math.min(150, selectedComp.resistance ?? 10)}
                      onChange={(e) =>
                        updateSelectedField({
                          resistance: Number(e.target.value),
                        })
                      }
                      className="w-full lab-slider"
                    />
                    <div className="flex items-center gap-2 mt-2">
                      <label htmlFor="load-resistance-exact" className="text-xs text-[#5A756B]">Valoare exactă:</label>
                      <input
                        id="load-resistance-exact"
                        type="number"
                        min={1}
                        max={10000}
                        value={selectedComp.resistance ?? 10}
                        onChange={(e) => {
                          const v = Math.max(1, Number(e.target.value) || 1);
                          updateSelectedField({ resistance: v });
                        }}
                        className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-[#F7FAF8] border border-[#D4E0D9] rounded-md"
                      />
                      <span className="text-xs font-mono text-[#5A756B]">Ω</span>
                    </div>
                  </div>
                )}

                {selectedComp.type === 'switch' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedField({ isClosed: !selectedComp.isClosed })
                    }
                    className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      selectedComp.isClosed
                        ? 'bg-[#0E4D3A] text-white'
                        : 'bg-amber-100 text-amber-900 border border-amber-300'
                    }`}
                  >
                    {selectedComp.isClosed
                      ? 'Stare: ÎNCHIS (Click pentru a deschide)'
                      : 'Stare: DESCHIS (Click pentru a închide)'}
                  </button>
                )}

                {selectedComp.type !== 'wire' && (
                  <button
                    type="button"
                    onClick={flipSelectedPolarity}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-medium bg-[#F3F7F4] text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#E5EFE9] transition-colors cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Inversează bornele (+ / −)
                  </button>
                )}

                {/* Instant live measurements */}
                {selectedResult && (
                  <div className="pt-2 border-t border-[#E8EFEA] space-y-1.5">
                    <div className="text-xs font-semibold text-[#4B665C]">
                      Măsurători automate
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="bg-[#F7FAF8] border border-[#E2EBE5] rounded-lg p-2">
                        <div className="text-[11px] text-[#5A756B]">Tensiune</div>
                        <div className="text-xs font-mono tabular-nums font-bold text-[#142922]">
                          {formatVoltage(selectedResult.voltageAbs)}
                        </div>
                      </div>
                      <div className="bg-[#F7FAF8] border border-[#E2EBE5] rounded-lg p-2">
                        <div className="text-[11px] text-[#5A756B]">Curent</div>
                        <div className="text-xs font-mono tabular-nums font-bold text-[#0E4D3A]">
                          {formatCurrent(selectedResult.currentAbs)}
                        </div>
                      </div>
                      <div className="bg-[#F7FAF8] border border-[#E2EBE5] rounded-lg p-2">
                        <div className="text-[11px] text-[#5A756B]">Putere</div>
                        <div className="text-xs font-mono tabular-nums font-bold text-amber-700">
                          {formatPower(selectedResult.power)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#5A756B] leading-relaxed">
                Apasă pe orice componentă de pe placa de montaj pentru a-i ajusta
                parametrii (E, r, R) și a citi tensiunea, curentul și puterea.
              </p>
            )}
          </div>

          {/* Active circuit measurements */}
          <div className="bg-white border border-[#D9E3DD] rounded-xl p-4 space-y-2.5">
            <div className="border-b border-[#E8EFEA] pb-2">
              <h2 className="text-sm font-bold text-[#142922]">
                <NotationText text="Măsurători circuit" textEn="Circuit measurements" />
              </h2>
              <p className="mt-0.5 text-[11px] text-[#5A756B]">
                <NotationText text={activeCircuitLabel.ro} textEn={activeCircuitLabel.en} />
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#DCE6E0] bg-[#F7FAF8] p-2">
                <div className="text-[11px] text-[#5A756B]">
                  <NotationText text="Curent total" textEn="Total current" />
                </div>
                <div className="font-mono tabular-nums text-sm font-bold text-[#0E4D3A]">
                  {formatCurrent(solution.totalCurrent)}
                </div>
              </div>
              <div className="rounded-lg border border-[#DCE6E0] bg-[#F7FAF8] p-2">
                <div className="text-[11px] text-[#5A756B]">
                  <NotationText text="Putere pe sarcini (disipată)" textEn="Load power (dissipated)" />
                </div>
                <div className="font-mono tabular-nums text-sm font-bold text-amber-700">
                  {formatPower(solution.totalLoadPower)}
                </div>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#4B665C]">
                  <NotationText text="Rezistență echivalentă:" textEn="Equivalent resistance:" />
                </span>
                <span className="font-mono tabular-nums font-bold text-[#142922]">
                  {solution.equivalentResistance !== null
                    ? `${solution.equivalentResistance.toFixed(2)} Ω`
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#4B665C]">
                  <NotationText text="Putere furnizată:" textEn="Power supplied:" />
                </span>
                <span className="font-mono tabular-nums font-bold text-[#142922]">
                  {formatPower(solution.totalSourcePower)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
