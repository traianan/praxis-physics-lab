import React, { useRef, useState } from 'react';
import { Compass, Download, Gauge, Pause, Play, RotateCw } from 'lucide-react';
import { ComputedMetrics, Language, SimulationParams, UnitSystem } from '../types/circuit';
import {
  formatCapacitance,
  formatCurrent,
  formatInductance,
  formatOhm,
  getTopologyLabel,
} from '../utils/physics';
import { exportSvgToPng } from '../utils/exportImage';
import { soundEngine } from '../utils/sound';

interface PhasorVectorPanelProps {
  params: SimulationParams;
  metrics: ComputedMetrics;
  simTimeSec: number;
  lang: Language;
  boardMode?: boolean;
  unitSystem?: UnitSystem;
  onSelectPreset?: (preset: SimulationParams) => void;
}

export const PhasorVectorPanel: React.FC<PhasorVectorPanelProps> = ({
  params,
  metrics,
  simTimeSec,
  lang,
  boardMode = false,
  unitSystem = 'standard',
  onSelectPreset,
}) => {
  const [rotatingMode, setRotatingMode] = useState<boolean>(true);
  const [rotationPaused, setRotationPaused] = useState<boolean>(false);
  const [rotationSpeed, setRotationSpeed] = useState<number>(1);
  const [showComponents, setShowComponents] = useState<boolean>(true);
  const [showProjection, setShowProjection] = useState<boolean>(true);
  const phasorSvgRef = useRef<SVGSVGElement | null>(null);
  const phaseOffsetRef = useRef(0);
  const frozenPhaseRef = useRef(0);
  const rotationSpeedRef = useRef(1);

  const isParallel = params.topology === 'rlc-parallel';
  const showPhasorR =
    params.topology === 'r-only' || params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const showPhasorL =
    params.topology === 'l-only' || params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const showPhasorC =
    params.topology === 'c-only' || params.topology === 'rlc-series' || params.topology === 'rlc-parallel';

  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 122;

  // Origin shifts left in stationary textbook frame so full right-side polygon fits cleanly
  const originX = rotatingMode ? cx : 58;
  const originY = cy;

  // Reference axis angle: in rotating mode U is at ωt and I is at ωt - φ;
  // in stationary mode, reference axis (I for series/single, Ub for parallel) is horizontal (0 rad).
  const baseAngle = rotatingMode
    ? rotationPaused
      ? frozenPhaseRef.current
      : phaseOffsetRef.current + metrics.omega * simTimeSec * rotationSpeed
    : 0;
  const refAngle = rotatingMode ? (isParallel ? baseAngle : baseAngle - metrics.phaseRad) : 0;

  const toggleRotation = () => {
    soundEngine.playClick();
    const currentPhase = phaseOffsetRef.current + metrics.omega * simTimeSec * rotationSpeedRef.current;
    if (rotationPaused) {
      phaseOffsetRef.current = frozenPhaseRef.current - metrics.omega * simTimeSec * rotationSpeedRef.current;
      setRotationPaused(false);
    } else {
      frozenPhaseRef.current = currentPhase;
      setRotationPaused(true);
    }
  };

  const cycleRotationSpeed = () => {
    soundEngine.playClick();
    const nextSpeed = rotationSpeed === 1 ? 0.5 : rotationSpeed === 0.5 ? 0.25 : 1;
    if (!rotationPaused) {
      const currentPhase = phaseOffsetRef.current + metrics.omega * simTimeSec * rotationSpeedRef.current;
      phaseOffsetRef.current = currentPhase - metrics.omega * simTimeSec * nextSpeed;
    }
    rotationSpeedRef.current = nextSpeed;
    setRotationSpeed(nextSpeed);
  };

  // Transform polygon-local coordinates (uAxis along reference, vPerp +90° ahead) into SVG canvas coordinates
  const toCanvas = (uAxis: number, vPerp: number) => ({
    x: originX + uAxis * Math.cos(refAngle) - vPerp * Math.sin(refAngle),
    y: originY - uAxis * Math.sin(refAngle) - vPerp * Math.cos(refAngle),
  });

  // Uniform-scale tip-to-tail polygon geometry adapted by topology & active components
  const poly = (() => {
    const maxHoriz = rotatingMode ? 88 : 185;
    const maxVert = rotatingMode ? 78 : 110;

    if (params.topology === 'r-only') {
      return {
        refLen: rotatingMode ? 82 : 145,
        lenR: rotatingMode ? 105 : 178,
        lenUp: 0,
        lenDown: 0,
        sep: 0,
        downOffset: 0,
        resU: rotatingMode ? 105 : 178,
        resV: 0,
      };
    }
    if (params.topology === 'l-only') {
      const lLen = rotatingMode ? 96 : 122;
      return {
        refLen: rotatingMode ? 92 : 145,
        lenR: 0,
        lenUp: lLen,
        lenDown: 0,
        sep: 0,
        downOffset: 0,
        resU: 0,
        resV: lLen,
      };
    }
    if (params.topology === 'c-only') {
      const cLen = rotatingMode ? 96 : 122;
      return {
        refLen: rotatingMode ? 92 : 145,
        lenR: 0,
        lenUp: 0,
        lenDown: cLen,
        sep: 0,
        downOffset: 0,
        resU: 0,
        resV: -cLen,
      };
    }

    const rVal = isParallel ? metrics.iR : metrics.uR;
    const upVal = isParallel ? metrics.iC : metrics.uL;
    const downVal = isParallel ? metrics.iL : metrics.uC;
    const maxExY = Math.max(1e-6, upVal, Math.max(0, downVal - upVal));
    const scale = Math.min(maxHoriz / Math.max(1e-6, rVal), maxVert / maxExY);
    const lenR = rVal * scale;
    const lenUp = upVal * scale;
    const lenDown = downVal * scale;
    const sep = showComponents && lenUp > 3 && lenDown > 3 ? 6 : 0;
    const downOffset = isParallel ? sep : -sep;
    const refLen = rotatingMode
      ? Math.min(115, Math.max(lenR + 22, 72))
      : Math.min(238, Math.max(lenR + 34, 130));

    return {
      refLen,
      lenR,
      lenUp,
      lenDown,
      sep,
      downOffset,
      resU: lenR,
      resV: lenUp - lenDown,
    };
  })();

  // Key polygon points in SVG coordinates
  const ptOrigin = toCanvas(0, 0);
  const ptRefEnd = toCanvas(poly.refLen, 0);
  const ptRStart = toCanvas(0, -4);
  const ptREnd = toCanvas(poly.lenR, -4);
  const ptUpStart = toCanvas(poly.lenR, 0);
  const ptUpEnd = toCanvas(poly.lenR, poly.lenUp);
  const ptDownStart = toCanvas(poly.lenR + poly.downOffset, poly.lenUp);
  const ptDownEnd = toCanvas(poly.lenR + poly.downOffset, poly.lenUp - poly.lenDown);
  const ptResultant = toCanvas(poly.resU, poly.resV);

  // Instantaneous projections for rotating mode (U and I tips)
  const ptTipU = isParallel ? ptRefEnd : ptResultant;
  const ptTipI = isParallel ? ptResultant : ptRefEnd;

  // Phase angle arc φ between reference axis and resultant vector
  const resLocalAngle = Math.atan2(poly.resV, poly.resU);
  const hasPhaseArc =
    params.topology !== 'r-only' && Math.hypot(poly.resU, poly.resV) > 12 && Math.abs(resLocalAngle) > 0.025;
  const arcRadius = Math.min(46, Math.hypot(poly.resU, poly.resV) * 0.45);
  const arcStart = toCanvas(arcRadius, 0);
  const arcEnd = toCanvas(arcRadius * Math.cos(resLocalAngle), arcRadius * Math.sin(resLocalAngle));
  const arcMid = toCanvas((arcRadius + 11) * Math.cos(resLocalAngle / 2), (arcRadius + 11) * Math.sin(resLocalAngle / 2));
  const sweepFlag = resLocalAngle >= 0 ? 0 : 1;

  const quickConfigs: Array<{
    id: string;
    labelRo: string;
    labelEn: string;
    preset: SimulationParams;
  }> = [
    {
      id: 'cfg-ind',
      labelRo: 'RLC Serie Inductiv (XL > XC)',
      labelEn: 'Series Inductive (XL > XC)',
      preset: {
        topology: 'rlc-series',
        voltageRms: 12,
        frequencyHz: 140,
        resistanceOhm: 80,
        inductanceMh: 150,
        capacitanceUf: 40,
        isOpenCircuit: false,
      },
    },
    {
      id: 'cfg-res',
      labelRo: 'Rezonanță Serie (XL = XC)',
      labelEn: 'Series Resonance (XL = XC)',
      preset: {
        topology: 'rlc-series',
        voltageRms: 12,
        frequencyHz: 65,
        resistanceOhm: 80,
        inductanceMh: 150,
        capacitanceUf: 40,
        isOpenCircuit: false,
      },
    },
    {
      id: 'cfg-cap',
      labelRo: 'RLC Serie Capacitiv (XL < XC)',
      labelEn: 'Series Capacitive (XL < XC)',
      preset: {
        topology: 'rlc-series',
        voltageRms: 12,
        frequencyHz: 30,
        resistanceOhm: 80,
        inductanceMh: 150,
        capacitanceUf: 40,
        isOpenCircuit: false,
      },
    },
    {
      id: 'cfg-par',
      labelRo: 'RLC Paralel',
      labelEn: 'Parallel RLC',
      preset: {
        topology: 'rlc-parallel',
        voltageRms: 220,
        frequencyHz: 50,
        resistanceOhm: 120,
        inductanceMh: 120,
        capacitanceUf: 60,
        isOpenCircuit: false,
      },
    },
  ];

  const phaseInterpretation = (() => {
    if (params.isOpenCircuit) {
      return lang === 'ro' ? 'Circuit deschis (I = 0 A)' : 'Open circuit (I = 0 A)';
    }
    if (Math.abs(metrics.phaseDeg) < 1) {
      return lang === 'ro'
        ? 'u(t) și i(t) sunt în fază (φ ≈ 0°)'
        : 'u(t) and i(t) are in phase (φ ≈ 0°)';
    }
    if (metrics.phaseDeg > 0) {
      return lang === 'ro'
        ? `Tensiunea u este în avans cu ${metrics.phaseDeg.toFixed(1)}° față de curentul i`
        : `Voltage leads current by ${metrics.phaseDeg.toFixed(1)}°`;
    }
    return lang === 'ro'
      ? `Curentul i este în avans cu ${Math.abs(metrics.phaseDeg).toFixed(1)}° față de tensiunea u`
      : `Current leads voltage by ${Math.abs(metrics.phaseDeg).toFixed(1)}°`;
  })();

  const handleExportPhasorPng = () => {
    soundEngine.playClick();
    void exportSvgToPng(phasorSvgRef.current, {
      filename: `diagrama_fazoriala_${params.topology}_${params.frequencyHz}Hz.png`,
      title:
        lang === 'ro'
          ? `Diagramă fazorială — ${getTopologyLabel(params.topology, 'ro')}`
          : `Phasor Diagram — ${getTopologyLabel(params.topology, 'en')}`,
      subtitle: `${phaseInterpretation} · ${rotatingMode ? (lang === 'ro' ? 'Fazori rotitori' : 'Rotating frame') : (lang === 'ro' ? 'Diagramă staționară' : 'Stationary frame')}`,
      footerLines: [
        `U = ${params.voltageRms} V | ν = ${params.frequencyHz} Hz | R = ${formatOhm(params.resistanceOhm, unitSystem)} | L = ${formatInductance(params.inductanceMh, unitSystem)} | C = ${formatCapacitance(params.capacitanceUf, unitSystem)}`,
        `Z = ${formatOhm(metrics.impedance, unitSystem)} | I = ${formatCurrent(metrics.currentRms, unitSystem)} | φ = ${metrics.phaseDeg >= 0 ? '+' : ''}${metrics.phaseDeg.toFixed(1)}° | cos φ = ${metrics.powerFactor.toFixed(3)}`,
      ],
    });
  };

  return (
    <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4 sm:p-5 space-y-4">
      {/* Header Row */}
      <div className="grid grid-cols-1 gap-3 pb-3 border-b border-[#E4EAE7] dark:border-[#243630]">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="w-8 h-8 rounded-xl bg-[#E8F3EE] dark:bg-[#15362C] text-[#115E4B] dark:text-[#34D399] flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] break-words">
              {lang === 'ro'
                ? 'Panou Diagramă Fazorială (Vector Diagram) în timp real'
                : 'Real-Time Phasor Vector Diagram Panel'}
            </h3>
            <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3] break-words" title={`${getTopologyLabel(params.topology, lang)} · ${phaseInterpretation}`}>
              {getTopologyLabel(params.topology, lang)} · {phaseInterpretation}
            </p>
          </div>
        </div>

        {/* Mode Toggles */}
        <div className="flex w-full flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setRotatingMode((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              rotatingMode
                ? 'bg-[#115E4B] text-white border-[#115E4B]'
                : 'bg-white dark:bg-[#141F1C] text-[#23322D] dark:text-[#D5E1DC] border-[#D4DDD8] dark:border-[#2A3C35] hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28]'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>
              {rotatingMode
                ? lang === 'ro'
                  ? 'Fazori rotitori (ωt)'
                  : 'Rotating Phasors'
                : lang === 'ro'
                ? 'Diagramă staționară'
                : 'Stationary Frame'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleRotation}
            aria-pressed={rotationPaused}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              rotationPaused
                ? 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-[#141F1C] text-[#23322D] dark:text-[#D5E1DC] border-[#D4DDD8] dark:border-[#2A3C35] hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28]'
            }`}
            title={
              lang === 'ro'
                ? rotationPaused ? 'Reia rotația fazorilor' : 'Oprește rotația fazorilor'
                : rotationPaused ? 'Resume phasor rotation' : 'Pause phasor rotation'
            }
          >
            {rotationPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>
              {lang === 'ro'
                ? rotationPaused ? 'Reia rotația' : 'Oprește rotația'
                : rotationPaused ? 'Resume rotation' : 'Pause rotation'}
            </span>
          </button>

          <button
            type="button"
            onClick={cycleRotationSpeed}
            aria-label={lang === 'ro' ? 'Schimbă viteza rotației fazorilor' : 'Change phasor rotation speed'}
            title={lang === 'ro' ? 'Comută viteza rotației între 1×, 0,5× și 0,25×' : 'Cycle rotation speed through 1×, 0.5× and 0.25×'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              rotationSpeed < 1
                ? 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-[#141F1C] text-[#23322D] dark:text-[#D5E1DC] border-[#D4DDD8] dark:border-[#2A3C35] hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28]'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>
              {lang === 'ro' ? 'Rotație' : 'Rotation'} {lang === 'ro' ? String(rotationSpeed).replace('.', ',') : rotationSpeed}×
            </span>
          </button>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#141F1C] border border-[#D4DDD8] dark:border-[#2A3C35] text-xs font-medium text-[#23322D] dark:text-[#D5E1DC] cursor-pointer">
            <input
              type="checkbox"
              checked={showComponents}
              onChange={(e) => setShowComponents(e.target.checked)}
              className="accent-[#115E4B] w-3.5 h-3.5"
            />
            <span>{isParallel ? 'IR, IL, IC' : 'UR, UL, UC'}</span>
          </label>

          {rotatingMode && (
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#141F1C] border border-[#D4DDD8] dark:border-[#2A3C35] text-xs font-medium text-[#23322D] dark:text-[#D5E1DC] cursor-pointer">
              <input
                type="checkbox"
                checked={showProjection}
                onChange={(e) => setShowProjection(e.target.checked)}
                className="accent-[#115E4B] w-3.5 h-3.5"
              />
              <span>{lang === 'ro' ? 'Proiecții sin(ωt)' : 'sin(ωt) Projections'}</span>
            </label>
          )}

          <button
            type="button"
            onClick={handleExportPhasorPng}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] text-xs font-semibold text-[#0E5443] dark:text-[#6EE7B7] cursor-pointer whitespace-nowrap"
            title={lang === 'ro' ? 'Descarcă diagrama fazorială ca imagine PNG' : 'Download phasor diagram as PNG'}
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
        </div>
      </div>

      {/* Quick Configuration Switcher */}
      {onSelectPreset && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#5A6C65] dark:text-[#98ABA3] mr-1">
            {lang === 'ro' ? 'Configurații rapide:' : 'Quick configs:'}
          </span>
          {quickConfigs.map((cfg) => (
            <button
              key={cfg.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onSelectPreset(cfg.preset);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#141F1C] hover:border-[#115E4B] dark:hover:border-[#34D399] hover:bg-[#E8F3EE] dark:hover:bg-[#183028] text-[11px] font-semibold text-[#23322D] dark:text-[#D5E1DC] transition-colors cursor-pointer"
            >
              {lang === 'ro' ? cfg.labelRo : cfg.labelEn}
            </button>
          ))}
        </div>
      )}

      {/* Split Layout: Large Interactive Vector Canvas + Quantitative Vector Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_1fr] gap-4 items-stretch">
        {/* Vector Diagram SVG */}
        <div className="min-w-0 bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 flex flex-col items-center gap-2">
          <svg
            ref={phasorSvgRef}
            viewBox={`0 0 ${size} ${size}`}
            className="w-full max-w-[300px] aspect-square h-auto select-none shrink-0"
            role="img"
            aria-label={lang === 'ro' ? 'Diagrama fazorială a circuitului RLC' : 'RLC Phasor Vector Diagram'}
          >
            <defs>
              <marker id="vecArrowU" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <polygon points="0 0, 8 4, 0 8" fill="#10B981" />
              </marker>
              <marker id="vecArrowI" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <polygon points="0 0, 8 4, 0 8" fill="#F59E0B" />
              </marker>
              <marker id="vecArrowL" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <polygon points="0 0, 8 4, 0 8" fill="#38BDF8" />
              </marker>
              <marker id="vecArrowC" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <polygon points="0 0, 8 4, 0 8" fill="#A855F7" />
              </marker>
              <marker id="vecArrowR" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <polygon points="0 0, 8 4, 0 8" fill="#64748B" />
              </marker>
            </defs>

            {/* Coordinate Frame: Polar circles in rotating mode, clean Cartesian axes in stationary mode */}
            {rotatingMode ? (
              <>
                <circle cx={cx} cy={cy} r={maxR} className="fill-[#FAFBF9] dark:fill-[#0F1815] stroke-[#E2E8E5] dark:stroke-[#263832]" strokeWidth="1" />
                <circle cx={cx} cy={cy} r={maxR * 0.66} fill="none" className="stroke-[#ECEFEA] dark:stroke-[#1E2E29]" strokeDasharray="3 3" />
                <circle cx={cx} cy={cy} r={maxR * 0.33} fill="none" className="stroke-[#ECEFEA] dark:stroke-[#1E2E29]" strokeDasharray="3 3" />
                <line x1="16" y1={cy} x2={size - 16} y2={cy} className="stroke-[#CBD5E1] dark:stroke-[#385249]" strokeWidth="1.2" />
                <line x1={cx} y1="16" x2={cx} y2={size - 16} className="stroke-[#CBD5E1] dark:stroke-[#385249]" strokeWidth="1.2" />
                <text x={size - 18} y={cy - 6} textAnchor="end" fontSize="10" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
                  +Re
                </text>
                <text x={cx + 6} y="24" fontSize="10" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
                  +Im (sin)
                </text>
              </>
            ) : (
              <>
                <rect x="14" y="14" width={size - 28} height={size - 28} rx="10" className="fill-[#FAFBF9] dark:fill-[#0F1815] stroke-[#ECEFEA] dark:stroke-[#1E2E29]" strokeWidth="1" />
                <line x1="28" y1={originY} x2={size - 20} y2={originY} className="stroke-[#CBD5E1] dark:stroke-[#385249]" strokeWidth="1.1" strokeDasharray="3 3" />
                <line x1={originX} y1="26" x2={originX} y2={size - 26} className="stroke-[#CBD5E1] dark:stroke-[#385249]" strokeWidth="1.1" strokeDasharray="3 3" />
                <text x={originX - 13} y={originY + 14} fontSize="10" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
                  O
                </text>
              </>
            )}

            {/* Rotation direction indicator */}
            {rotatingMode && !params.isOpenCircuit && (
              <g opacity="0.65">
                <path
                  d={`M ${cx + maxR + 12} ${cy - 22} A ${maxR + 14} ${maxR + 14} 0 0 0 ${cx + maxR - 4} ${cy - 44}`}
                  fill="none"
                  className="stroke-[#115E4B] dark:stroke-[#34D399]"
                  strokeWidth="1.5"
                />
                <text x={cx + maxR + 8} y={cy - 44} fontSize="10" fontWeight="700" className="fill-[#115E4B] dark:fill-[#34D399]">
                  ω
                </text>
              </g>
            )}

            {!params.isOpenCircuit && (
              <>
                {/* Phase Angle Sector Arc φ */}
                {hasPhaseArc && (
                  <>
                    <path
                      d={`M ${ptOrigin.x} ${ptOrigin.y} L ${arcStart.x} ${arcStart.y} A ${arcRadius} ${arcRadius} 0 0 ${sweepFlag} ${arcEnd.x} ${arcEnd.y} Z`}
                      fill={metrics.phaseDeg > 0 ? '#0284C7' : '#D97706'}
                      fillOpacity="0.12"
                    />
                    <path
                      d={`M ${arcStart.x} ${arcStart.y} A ${arcRadius} ${arcRadius} 0 0 ${sweepFlag} ${arcEnd.x} ${arcEnd.y}`}
                      fill="none"
                      stroke={metrics.phaseDeg > 0 ? '#0284C7' : '#D97706'}
                      strokeWidth="1.8"
                    />
                    <text
                      x={arcMid.x}
                      y={arcMid.y + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      className="fill-[#14201C] dark:fill-[#E8EFEA]"
                    >
                      φ
                    </text>
                  </>
                )}

                {/* Right-angle marker for pure L or pure C */}
                {(params.topology === 'l-only' || params.topology === 'c-only') && (() => {
                  const s = 14;
                  const dirV = params.topology === 'l-only' ? s : -s;
                  const p1 = toCanvas(0, dirV);
                  const p2 = toCanvas(s, dirV);
                  const p3 = toCanvas(s, 0);
                  return (
                    <path
                      d={`M ${p1.x} ${p1.y} L ${p2.x} ${p2.y} L ${p3.x} ${p3.y}`}
                      fill="none"
                      className="stroke-[#64748B] dark:stroke-[#98ABA3]"
                      strokeWidth="1.3"
                    />
                  );
                })()}

                {/* Common Reference Axis Vector: Ub (parallel) or I (series / pure L / pure C / pure R) */}
                <line
                  x1={ptOrigin.x}
                  y1={ptOrigin.y}
                  x2={ptRefEnd.x}
                  y2={ptRefEnd.y}
                  stroke={isParallel ? '#0F766E' : '#475569'}
                  strokeWidth={boardMode ? 2.6 : 2.1}
                  markerEnd={isParallel ? 'url(#vecArrowU)' : 'url(#vecArrowR)'}
                />
                {(() => {
                  const lblPos = toCanvas(poly.refLen + 10, isParallel ? 10 : -11);
                  return (
                    <text
                      x={lblPos.x}
                      y={lblPos.y}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="800"
                      fill={isParallel ? '#0F766E' : '#475569'}
                    >
                      {isParallel ? 'Ub' : 'I'}
                    </text>
                  );
                })()}

                {/* Tip-to-Tail Component Vectors */}
                {showComponents && showPhasorR && poly.lenR > 3 && (
                  <>
                    <line
                      x1={ptRStart.x}
                      y1={ptRStart.y}
                      x2={ptREnd.x}
                      y2={ptREnd.y}
                      stroke={isParallel ? '#D97706' : '#0F766E'}
                      strokeWidth={boardMode ? 2.8 : 2.3}
                      markerEnd={isParallel ? 'url(#vecArrowI)' : 'url(#vecArrowU)'}
                    />
                    {(() => {
                      const lbl = toCanvas(poly.lenR * 0.55, isParallel ? -16 : 12);
                      return (
                        <text
                          x={lbl.x}
                          y={lbl.y}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill={isParallel ? '#B45309' : '#0F766E'}
                        >
                          {isParallel ? 'IR' : params.topology === 'r-only' ? 'U = UR' : 'UR'}
                        </text>
                      );
                    })()}
                  </>
                )}

                {/* +90° Tip-to-Tail Vector (IC for parallel, UL for series/L-only) */}
                {showComponents && ((isParallel && showPhasorC) || (!isParallel && showPhasorL)) && poly.lenUp > 3 && (
                  <>
                    <line
                      x1={ptUpStart.x}
                      y1={ptUpStart.y}
                      x2={ptUpEnd.x}
                      y2={ptUpEnd.y}
                      stroke={isParallel ? '#9333EA' : '#0284C7'}
                      strokeWidth="2.3"
                      markerEnd={isParallel ? 'url(#vecArrowC)' : 'url(#vecArrowL)'}
                    />
                    {(() => {
                      const upLabelOffset = !isParallel && poly.sep > 0 ? 14 : -14;
                      const lbl = toCanvas(poly.lenR + upLabelOffset, poly.lenUp * 0.58);
                      return (
                        <text
                          x={lbl.x}
                          y={lbl.y}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill={isParallel ? '#9333EA' : '#0284C7'}
                        >
                          {isParallel ? 'IC' : 'UL'}
                        </text>
                      );
                    })()}
                  </>
                )}

                {/* -90° Tip-to-Tail Vector (IL for parallel, UC for series/C-only) */}
                {showComponents && ((isParallel && showPhasorL) || (!isParallel && showPhasorC)) && poly.lenDown > 3 && (
                  <>
                    <line
                      x1={ptDownStart.x}
                      y1={ptDownStart.y}
                      x2={ptDownEnd.x}
                      y2={ptDownEnd.y}
                      stroke={isParallel ? '#0284C7' : '#9333EA'}
                      strokeWidth="2.3"
                      markerEnd={isParallel ? 'url(#vecArrowL)' : 'url(#vecArrowC)'}
                    />
                    {(() => {
                      const downLabelOffset = isParallel ? poly.sep + 14 : poly.downOffset - 14;
                      const lbl = toCanvas(poly.lenR + downLabelOffset, poly.lenUp - poly.lenDown * 0.48);
                      return (
                        <text
                          x={lbl.x}
                          y={lbl.y}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill={isParallel ? '#0284C7' : '#9333EA'}
                        >
                          {isParallel ? 'IL' : 'UC'}
                        </text>
                      );
                    })()}
                  </>
                )}

                {/* Vertical Projections on Im axis (Instantaneous values) */}
                {rotatingMode && showProjection && (
                  <>
                    <line
                      x1={ptTipU.x}
                      y1={ptTipU.y}
                      x2={cx}
                      y2={ptTipU.y}
                      stroke="#0F766E"
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                    />
                    <circle cx={cx} cy={ptTipU.y} r="2.5" fill="#0F766E" />
                    <line
                      x1={ptTipI.x}
                      y1={ptTipI.y}
                      x2={cx}
                      y2={ptTipI.y}
                      stroke="#D97706"
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                    />
                    <circle cx={cx} cy={ptTipI.y} r="2.5" fill="#D97706" />
                  </>
                )}

                {/* Resultant Polygon Closing Vector (I for parallel, U for series/reactive) */}
                {params.topology !== 'r-only' && (
                  <>
                    <line
                      x1={ptOrigin.x}
                      y1={ptOrigin.y}
                      x2={ptResultant.x}
                      y2={ptResultant.y}
                      stroke={isParallel ? '#D97706' : '#0F766E'}
                      strokeWidth={boardMode ? 3.4 : 2.9}
                      markerEnd={isParallel ? 'url(#vecArrowI)' : 'url(#vecArrowU)'}
                    />
                    {(() => {
                      const lbl = toCanvas(poly.resU * 0.48, poly.resV * 0.5 + (poly.resV >= 0 ? 12 : -14));
                      return (
                        <text
                          x={lbl.x}
                          y={lbl.y}
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="800"
                          fill={isParallel ? '#B45309' : '#0F766E'}
                        >
                          {isParallel ? 'I' : params.topology === 'l-only' ? 'U = UL' : params.topology === 'c-only' ? 'U = UC' : 'U'}
                        </text>
                      );
                    })()}
                  </>
                )}
              </>
            )}

            <circle cx={ptOrigin.x} cy={ptOrigin.y} r="2.5" className="fill-[#14201C] dark:fill-[#E8EFEA]" />
          </svg>

          {/* Legend */}
          <div className="w-full min-h-8 pt-2 border-t border-[#ECEFEA] dark:border-[#243630] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold whitespace-normal shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[#0F766E] dark:text-[#34D399]">
              <span className="w-3 h-0.5 bg-[#0F766E] dark:bg-[#34D399] inline-block" />{' '}
              {isParallel ? 'Tensiune Ub' : 'Tensiune U'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 ${
                isParallel
                  ? 'text-[#B45309] dark:text-[#FBBF24]'
                  : 'text-[#475569] dark:text-[#CBD5E1]'
              }`}
            >
              <span
                className={`w-3 h-0.5 inline-block ${
                  isParallel ? 'bg-[#D97706] dark:bg-[#FBBF24]' : 'bg-[#475569] dark:bg-[#94A3B8]'
                }`}
              />{' '}
              {isParallel ? 'Curent I, IR' : 'Curent I'}
            </span>
            {showPhasorL && (
              <span className="inline-flex items-center gap-1.5 text-[#0369A1] dark:text-[#38BDF8]">
                <span className="w-3 h-0.5 bg-[#0284C7] dark:bg-[#38BDF8] inline-block" />{' '}
                {isParallel ? 'IL' : 'UL'}
              </span>
            )}
            {showPhasorC && (
              <span className="inline-flex items-center gap-1.5 text-[#9333EA] dark:text-[#C084FC]">
                <span className="w-3 h-0.5 bg-[#9333EA] dark:bg-[#C084FC] inline-block" />{' '}
                {isParallel ? 'IC' : 'UC'}
              </span>
            )}
          </div>
        </div>

        {/* Quantitative Vector Analysis & Phase Readouts */}
        <div className="min-w-0 min-h-[366px] flex flex-col gap-2.5">
          <div className="min-h-[300px] bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3.5 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 text-xs border-b border-[#ECEFEA] dark:border-[#243630] pb-2 shrink-0">
              <span className="font-semibold text-[#23322D] dark:text-[#E8EFEA] break-words">
                {lang === 'ro' ? 'Defazaj φ = φu − φi' : 'Phase Shift φ = φu − φi'}
              </span>
              <span className="font-mono font-bold text-sm text-[#115E4B] dark:text-[#34D399] tabular-nums whitespace-nowrap shrink-0">
                {metrics.phaseDeg >= 0 ? '+' : ''}
                {metrics.phaseDeg.toFixed(1)}° ({metrics.phaseRad.toFixed(3)} rad)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs shrink-0">
            <div className="p-2 rounded-lg bg-[#FAFBF9] dark:bg-[#192622] border border-[#ECEFEA] dark:border-[#2A3C35] min-h-[54px] min-w-0 flex flex-col justify-center">
                <span className="text-[#5A6C65] dark:text-[#98ABA3] block">tg φ</span>
                <strong className="font-mono text-[#14201C] dark:text-[#E8EFEA] break-words leading-tight">
                  {Number.isFinite(Math.tan(metrics.phaseRad))
                    ? Math.tan(metrics.phaseRad).toFixed(3)
                    : '∞'}
                </strong>
              </div>
            <div className="p-2 rounded-lg bg-[#FAFBF9] dark:bg-[#192622] border border-[#ECEFEA] dark:border-[#2A3C35] min-h-[54px] min-w-0 flex flex-col justify-center">
                <span className="text-[#5A6C65] dark:text-[#98ABA3] block">cos φ</span>
                <strong className="font-mono text-[#14201C] dark:text-[#E8EFEA] break-words leading-tight">
                  {metrics.powerFactor.toFixed(3)}
                </strong>
              </div>
            </div>

            {!isParallel ? (
              <div className="space-y-1.5 pt-1 text-xs font-mono tabular-nums text-[#14201C] dark:text-[#E8EFEA] shrink-0">
                <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5">
                  <span className="text-[#475569] dark:text-[#98ABA3] break-words">UR (în fază cu I):</span>
                  <strong className="shrink-0">{metrics.uR.toFixed(2)} V</strong>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5">
                  <span className="text-[#0369A1] dark:text-[#38BDF8] break-words">UL (+π/2 înaintea lui I):</span>
                  <strong className="shrink-0">{metrics.uL.toFixed(2)} V</strong>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5">
                  <span className="text-[#9333EA] dark:text-[#C084FC] break-words">UC (−π/2 în urma lui I):</span>
                  <strong className="shrink-0">{metrics.uC.toFixed(2)} V</strong>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5 pt-1.5 border-t border-[#ECEFEA] dark:border-[#243630] text-[#0F766E] dark:text-[#34D399]">
                  <span className="break-words">U = √[UR² + (UL−UC)²]:</span>
                  <strong className="shrink-0">{params.voltageRms.toFixed(2)} V</strong>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 pt-1 text-xs font-mono tabular-nums text-[#14201C] dark:text-[#E8EFEA] shrink-0">
                <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5">
                  <span className="text-[#475569] dark:text-[#98ABA3] break-words">IR (în fază cu Ub):</span>
                  <strong className="shrink-0">{formatCurrent(metrics.iR, unitSystem)}</strong>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5">
                  <span className="text-[#9333EA] dark:text-[#C084FC] break-words">IC (+π/2 înaintea lui Ub):</span>
                  <strong className="shrink-0">{formatCurrent(metrics.iC, unitSystem)}</strong>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5">
                  <span className="text-[#0369A1] dark:text-[#38BDF8] break-words">IL (−π/2 în urma lui Ub):</span>
                  <strong className="shrink-0">{formatCurrent(metrics.iL, unitSystem)}</strong>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5 pt-1.5 border-t border-[#ECEFEA] dark:border-[#243630] text-[#B45309] dark:text-[#FBBF24]">
                  <span className="break-words">I = √[IR² + (IC−IL)²]:</span>
                  <strong className="shrink-0">{formatCurrent(metrics.currentRms, unitSystem)}</strong>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#DCE3DF] dark:border-[#263832] bg-white dark:bg-[#141F1C] px-3.5 py-2 text-xs text-[#4C5E57] dark:text-[#B3C4BC] leading-snug min-h-[66px] flex items-center shrink-0">
            <p className="break-words">
              <strong className="text-[#14201C] dark:text-[#E8EFEA]">
                {lang === 'ro' ? 'Interpretare vectorială:' : 'Vector Interpretation:'}
              </strong>{' '}
              {isParallel
                ? lang === 'ro'
                  ? 'În circuitul paralel, tensiunea Ub este comună. Când IC > IL predomină efectul capacitiv; la rezonanță (IC = IL), I devine minim.'
                  : 'In parallel RLC, Ub is common. When IC > IL, current leads voltage.'
                : lang === 'ro'
                ? 'În circuitul serie, curentul I este comun. Când XL > XC (UL > UC), U este în avans; la rezonanță (UL = UC), U = UR și φ = 0°.'
                : 'In series RLC, current I is common. When XL > XC, voltage U leads current I.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
