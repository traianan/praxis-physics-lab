import React, { useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { ComputedMetrics, Language, SimulationParams, UnitSystem } from '../types/circuit';
import {
  formatCapacitance,
  formatCurrent,
  formatInductance,
  formatOhm,
  formatPeriod,
  generateWaveformSamples,
  getTopologyLabel,
} from '../utils/physics';
import { exportSvgToPng } from '../utils/exportImage';
import { soundEngine } from '../utils/sound';

interface CircuitStageProps {
  params: SimulationParams;
  metrics: ComputedMetrics;
  simTimeSec: number;
  lang: Language;
  boardMode: boolean;
  unitSystem?: UnitSystem;
  playbackSpeed?: number;
  onToggleSlowMode?: () => void;
}

type StageView = 'combined' | 'circuit' | 'phasor';

export const CircuitStage: React.FC<CircuitStageProps> = ({
  params,
  metrics,
  simTimeSec,
  lang,
  boardMode,
  unitSystem = 'standard',
  playbackSpeed = 1,
  onToggleSlowMode,
}) => {
  const [view, setView] = useState<StageView>('combined');
  const [showElementTraces, setShowElementTraces] = useState(false);
  const phasorSvgRef = useRef<SVGSVGElement | null>(null);
  const scopeSvgRef = useRef<SVGSVGElement | null>(null);

  const handleExportStagePhasorPng = () => {
    soundEngine.playClick();
    void exportSvgToPng(phasorSvgRef.current, {
      filename: `fazori_${params.topology}_${params.frequencyHz}Hz.png`,
      title:
        lang === 'ro'
          ? `Diagramă fazorială — ${getTopologyLabel(params.topology, 'ro')}`
          : `Phasor Diagram — ${getTopologyLabel(params.topology, 'en')}`,
      subtitle: `φ = ${metrics.phaseDeg >= 0 ? '+' : ''}${metrics.phaseDeg.toFixed(1)}° | XL = ${formatOhm(metrics.xl, unitSystem)} | XC = ${formatOhm(metrics.xc, unitSystem)}`,
      footerLines: [
        `U = ${params.voltageRms} V | ν = ${params.frequencyHz} Hz | R = ${formatOhm(params.resistanceOhm, unitSystem)} | L = ${formatInductance(params.inductanceMh, unitSystem)} | C = ${formatCapacitance(params.capacitanceUf, unitSystem)}`,
        `Z = ${formatOhm(metrics.impedance, unitSystem)} | I = ${formatCurrent(metrics.currentRms, unitSystem)} | Q = ${metrics.qualityFactor?.toFixed(2) ?? 'N/A'} | cos φ = ${metrics.powerFactor.toFixed(3)}`,
      ],
    });
  };

  const handleExportStageScopePng = () => {
    soundEngine.playClick();
    void exportSvgToPng(scopeSvgRef.current, {
      filename: `osciloscop_live_${params.topology}_${params.frequencyHz}Hz.png`,
      title:
        lang === 'ro'
          ? `Osciloscop u(t), i(t) — ${getTopologyLabel(params.topology, 'ro')}`
          : `Oscilloscope u(t), i(t) — ${getTopologyLabel(params.topology, 'en')}`,
      subtitle: `2 perioade | T = ${formatPeriod(1000 / Math.max(0.1, params.frequencyHz), unitSystem)} | Δφ = ${metrics.phaseDeg >= 0 ? '+' : ''}${metrics.phaseDeg.toFixed(1)}°`,
      footerLines: [
        `U = ${params.voltageRms} V | ν = ${params.frequencyHz} Hz | R = ${formatOhm(params.resistanceOhm, unitSystem)} | L = ${formatInductance(params.inductanceMh, unitSystem)} | C = ${formatCapacitance(params.capacitanceUf, unitSystem)}`,
        `I = ${formatCurrent(metrics.currentRms, unitSystem)} | Z = ${formatOhm(metrics.impedance, unitSystem)} | P = ${metrics.activePowerW.toFixed(2)} W | cos φ = ${metrics.powerFactor.toFixed(3)}`,
      ],
    });
  };

  const omegaT = metrics.omega * simTimeSec;
  const instU = metrics.voltagePeak * Math.sin(omegaT);
  const instI = params.isOpenCircuit
    ? 0
    : metrics.currentPeak * Math.sin(omegaT - metrics.phaseRad);

  const instUc =
    params.isOpenCircuit
      ? 0
      : params.topology === 'rlc-parallel' || params.topology === 'c-only'
      ? instU
      : params.topology === 'rlc-series'
      ? metrics.uC * Math.SQRT2 * Math.sin(omegaT - metrics.phaseRad - Math.PI / 2)
      : 0;

  const instIl =
    params.isOpenCircuit
      ? 0
      : params.topology === 'rlc-parallel'
      ? (metrics.iL * Math.SQRT2) * Math.sin(omegaT - Math.PI / 2)
      : instI;

  // Normalized animation intensities (0..1)
  const currentNorm = params.isOpenCircuit
    ? 0
    : Math.min(1, Math.abs(instI) / Math.max(0.02, metrics.currentPeak || 1));
  const capChargeNorm =
    metrics.voltagePeak > 0
      ? Math.max(-1, Math.min(1, instUc / Math.max(1, metrics.uC * Math.SQRT2 || metrics.voltagePeak)))
      : 0;
  const resistorGlow = params.isOpenCircuit
    ? 0
    : Math.min(1, metrics.activePowerW / Math.max(1, params.voltageRms * 0.5));

  // Oscillating displacement for charge carriers along loop
  const chargeShift = params.isOpenCircuit
    ? 0
    : Math.sin(omegaT - metrics.phaseRad) * 14 * Math.min(1.3, Math.max(0.35, metrics.currentPeak / 0.25));

  // Oscilloscope waveform samples (2 full cycles)
  const samples = useMemo(() => generateWaveformSamples(params, metrics, 2, 110), [params, metrics]);

  const periodSec = 1 / Math.max(0.1, params.frequencyHz);
  const twoPeriodsSec = periodSec * 2;
  const cursorRatio = (simTimeSec % twoPeriodsSec) / twoPeriodsSec;

  // SVG dimensions for Oscilloscope
  const scopeW = 540;
  const scopeH = 190;
  const padX = 36;
  const padY = 18;
  const plotW = scopeW - padX * 2;
  const plotH = scopeH - padY * 2;
  const midY = padY + plotH / 2;

  const maxU = Math.max(1, metrics.voltagePeak, metrics.uL * Math.SQRT2, metrics.uC * Math.SQRT2);
  const maxI = Math.max(0.01, metrics.currentPeak);

  const buildPath = (getter: (s: (typeof samples)[number]) => number, scaleMax: number) => {
    return samples
      .map((s, idx) => {
        const x = padX + (idx / (samples.length - 1)) * plotW;
        const y = midY - (getter(s) / scaleMax) * (plotH * 0.42);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const uPath = buildPath((s) => s.u, Math.max(1, metrics.voltagePeak));
  const iPath = buildPath((s) => s.i, maxI);
  const uLPath = showElementTraces ? buildPath((s) => s.uL, maxU) : '';
  const uCPath = showElementTraces ? buildPath((s) => s.uC, maxU) : '';

  const showR = params.topology === 'r-only' || params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const showL = params.topology === 'l-only' || params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const showC = params.topology === 'c-only' || params.topology === 'rlc-series' || params.topology === 'rlc-parallel';

  // Phasor Diagram calculations (tip-to-tail textbook polygon construction)
  const phSize = 210;
  const cx = 32;
  const cy = phSize / 2;
  const maxPhHoriz = 118;
  const maxPhVert = 72;

  const isParallel = params.topology === 'rlc-parallel';
  const showPhasorR =
    params.topology === 'r-only' || params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const showPhasorL =
    params.topology === 'l-only' || params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const showPhasorC =
    params.topology === 'c-only' || params.topology === 'rlc-series' || params.topology === 'rlc-parallel';

  const phGeom = (() => {
    if (params.topology === 'r-only') {
      return {
        refLen: 92,
        lenR: 118,
        lenUp: 0,
        lenDown: 0,
        sep: 0,
        resX: 118,
        resY: 0,
      };
    }
    if (params.topology === 'l-only') {
      return {
        refLen: 96,
        lenR: 0,
        lenUp: 70,
        lenDown: 0,
        sep: 0,
        resX: 0,
        resY: 70,
      };
    }
    if (params.topology === 'c-only') {
      return {
        refLen: 96,
        lenR: 0,
        lenUp: 0,
        lenDown: 70,
        sep: 0,
        resX: 0,
        resY: -70,
      };
    }

    const rVal = isParallel ? metrics.iR : metrics.uR;
    const upVal = isParallel ? metrics.iC : metrics.uL;
    const downVal = isParallel ? metrics.iL : metrics.uC;
    const maxExY = Math.max(1e-6, upVal, Math.max(0, downVal - upVal));
    const scale = Math.min(
      maxPhHoriz / Math.max(1e-6, rVal),
      maxPhVert / maxExY
    );
    const lenR = rVal * scale;
    const lenUp = upVal * scale;
    const lenDown = downVal * scale;
    const sep = lenUp > 2 && lenDown > 2 ? 4.5 : 0;
    const refLen = Math.min(maxPhHoriz + 32, Math.max(lenR + 26, 90));
    return {
      refLen,
      lenR,
      lenUp,
      lenDown,
      sep,
      resX: lenR + sep,
      resY: lenUp - lenDown,
    };
  })();

  const regimeBadge = (() => {
    if (params.isOpenCircuit) {
      return {
        label: lang === 'ro' ? 'Circuit întrerupt' : 'Open circuit',
        cls: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
      };
    }
    if (metrics.regime === 'resonance') {
      return {
        label: lang === 'ro' ? 'Rezonanță (φ ≈ 0)' : 'Resonance (φ ≈ 0)',
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700',
      };
    }
    if (metrics.regime === 'inductive') {
      return {
        label: lang === 'ro' ? 'Caracter inductiv (φ > 0)' : 'Inductive (φ > 0)',
        cls: 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-700',
      };
    }
    if (metrics.regime === 'capacitive') {
      return {
        label: lang === 'ro' ? 'Caracter capacitiv (φ < 0)' : 'Capacitive (φ < 0)',
        cls: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700',
      };
    }
    return {
      label: lang === 'ro' ? 'Pur rezistiv (φ = 0)' : 'Purely resistive (φ = 0)',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700',
    };
  })();

  // Electron particle positions along series loop
  const seriesDots = [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="rounded-xl border border-[#DCE3DF] dark:border-[#263832] bg-[#F8FAF8] dark:bg-[#101917] overflow-hidden">
      {/* Stage Header Bar */}
      <div className="px-3.5 py-2 min-h-[50px] border-b border-[#E3E9E5] dark:border-[#263832] bg-white/80 dark:bg-[#141F1C]/90 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#42544D] dark:text-[#C4D3CC] min-w-0">
          <span className="shrink-0">PRAXIS · CIRCUIT C.A.</span>
          <span
            className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold max-w-full break-words ${regimeBadge.cls}`}
            title={regimeBadge.label}
          >
            {regimeBadge.label}
          </span>
          {playbackSpeed <= 0.55 && (
            <button
              type="button"
              onClick={onToggleSlowMode}
              className="px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-mono font-semibold cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors whitespace-nowrap shrink-0"
              title={
                lang === 'ro'
                  ? 'Mod simulare lentă activ pentru analiza fazelor (click pentru revenire la 1x)'
                  : 'Slow simulation mode active for phase analysis (click to return to 1x)'
              }
            >
              {lang === 'ro'
                ? `Lent ${Number(playbackSpeed.toFixed(2))}×`
                : `Slow ${Number(playbackSpeed.toFixed(2))}×`}
            </button>
          )}
        </div>

        <div className="inline-flex items-center gap-1 p-0.5 bg-[#E9EEEB] dark:bg-[#1A2723] rounded-lg">
          {[
            { id: 'combined' as StageView, ro: 'Complet', en: 'Combined' },
            { id: 'circuit' as StageView, ro: 'Schemă', en: 'Circuit' },
            { id: 'phasor' as StageView, ro: 'Fazori', en: 'Phasors' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                view === item.id
                  ? 'bg-white dark:bg-[#23352F] text-[#115E4B] dark:text-[#34D399] shadow-xs'
                  : 'text-[#556860] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-white'
              }`}
            >
              {lang === 'ro' ? item.ro : item.en}
            </button>
          ))}
        </div>
      </div>

      {/* Main Visual Canvas */}
      <div className="p-3 sm:p-4 space-y-3">
        <div
          className={`grid gap-3 ${
            view === 'combined' ? 'grid-cols-1 xl:grid-cols-[1.35fr_1fr]' : 'grid-cols-1'
          }`}
        >
          {/* Real-Time Animated Circuit Schematic */}
          {view !== 'phasor' && (
            <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 flex flex-col justify-start gap-2 min-h-[304px]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C6E67] dark:text-[#98ABA3] min-h-6 shrink-0">
                <span className="font-semibold text-[#23322D] dark:text-[#E8EFEA] break-words">
                  {params.topology === 'rlc-parallel'
                    ? lang === 'ro'
                      ? 'Schemă animată — Montaj paralel'
                      : 'Live Circuit — Parallel'
                    : lang === 'ro'
                    ? 'Schemă animată — Montaj serie'
                    : 'Live Circuit — Series'}
                </span>
                <span className="grid w-[31ch] max-w-full grid-cols-2 gap-3 text-right font-mono text-xs tabular-nums">
                  <span className="whitespace-nowrap">u(t) = {instU.toFixed(1)} V</span>
                  <span className="whitespace-nowrap">i(t) = {formatCurrent(instI, unitSystem)}</span>
                </span>
              </div>

              <svg
                viewBox="0 0 520 220"
                className="w-full h-[238px] select-none shrink-0"
                role="img"
                aria-label={lang === 'ro' ? 'Diagrama animată a circuitului de curent alternativ' : 'Animated AC circuit schematic'}
              >
                <defs>
                  <radialGradient id="resistorHeat" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.55 * resistorGlow} />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Subtle Engineering Grid */}
                <pattern id="gridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" className="stroke-[#F0F3F1] dark:stroke-[#1E2E29]" strokeWidth="1" />
                </pattern>
                <rect width="520" height="220" fill="url(#gridPattern)" rx="8" />

                {params.topology !== 'rlc-parallel' ? (
                  <>
                    {/* SERIES / SINGLE ELEMENT LOOP */}
                    {/* Top wire segments */}
                    <line x1="70" y1="62" x2="115" y2="62" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth={boardMode ? 3 : 2.2} />
                    {/* Switch k */}
                    <circle cx="115" cy="62" r="3.5" className="fill-[#115E4B] dark:fill-[#34D399]" />
                    <line
                      x1="115"
                      y1="62"
                      x2={params.isOpenCircuit ? 142 : 148}
                      y2={params.isOpenCircuit ? 42 : 62}
                      stroke={params.isOpenCircuit ? '#DC2626' : '#10B981'}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />
                    <circle cx="148" cy="62" r="3.5" className="fill-[#115E4B] dark:fill-[#34D399]" />
                    <text x="128" y="37" fontSize="11" className="fill-[#475852] dark:fill-[#98ABA3]" fontWeight="600">
                      k
                    </text>

                    <line x1="148" y1="62" x2="450" y2="62" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth={boardMode ? 3 : 2.2} />
                    {/* Right vertical wire */}
                    <line x1="450" y1="62" x2="450" y2="174" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth={boardMode ? 3 : 2.2} />
                    {/* Bottom wire */}
                    <line x1="70" y1="174" x2="450" y2="174" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth={boardMode ? 3 : 2.2} />
                    {/* Left vertical wire */}
                    <line x1="70" y1="62" x2="70" y2="174" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth={boardMode ? 3 : 2.2} />

                    {/* Animated charge carriers moving on bottom wire */}
                    {!params.isOpenCircuit &&
                      seriesDots.map((idx) => {
                        const baseX = 110 + idx * 44 + chargeShift;
                        const wrappedX = 85 + ((((baseX - 85) % 350) + 350) % 350);
                        return (
                          <circle
                            key={`bot-${idx}`}
                            cx={wrappedX}
                            cy="174"
                            r="3.2"
                            fill="#D97706"
                            opacity="0.85"
                          />
                        );
                      })}

                    {/* AC Generator on Left Wire */}
                    <circle cx="70" cy="118" r="24" className="fill-white dark:fill-[#192622] stroke-[#115E4B] dark:stroke-[#34D399]" strokeWidth="2.4" />
                    <path
                      d="M 58 118 Q 64 107, 70 118 T 82 118"
                      fill="none"
                      className="stroke-[#115E4B] dark:stroke-[#34D399]"
                      strokeWidth="2.2"
                    />
                    <text x="32" y="102" fontSize="11" fontWeight="700" fill={instU >= 0 ? '#10B981' : '#94A3B8'}>
                      {instU >= 0 ? '+' : '−'}
                    </text>
                    <text x="32" y="140" fontSize="11" fontWeight="700" fill={instU < 0 ? '#10B981' : '#94A3B8'}>
                      {instU < 0 ? '+' : '−'}
                    </text>
                    <text x="16" y="122" fontSize="11" fontWeight="700" className="fill-[#14201C] dark:fill-[#E8EFEA]">
                      u(t)
                    </text>

                    {/* Top Wire Components */}
                    {/* Resistor R */}
                    {showR && (
                      <g transform="translate(178, 48)">
                        <ellipse cx="34" cy="14" rx="44" ry="24" fill="url(#resistorHeat)" />
                        <rect
                          x="0"
                          y="2"
                          width="68"
                          height="24"
                          rx="3"
                          className="fill-[#FFFDF9] dark:fill-[#1B2925] stroke-[#1E2D28] dark:stroke-[#C9D7D1]"
                          strokeWidth="2.2"
                        />
                        <text x="34" y="18" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-[#14201C] dark:fill-[#E8EFEA]">
                          R
                        </text>
                        <text x="34" y="-6" textAnchor="middle" fontSize="11" className="font-mono fill-[#4A5B54] dark:fill-[#98ABA3]">
                          {formatOhm(params.resistanceOhm, unitSystem)}
                        </text>
                        <text x="34" y="42" textAnchor="middle" fontSize="11" fontWeight="600" className="font-mono fill-[#0F766E] dark:fill-[#34D399]">
                          UR={metrics.uR.toFixed(1)}V
                        </text>
                      </g>
                    )}

                    {/* Inductor L */}
                    {showL && (
                      <g transform={`translate(${params.topology === 'l-only' ? 235 : 272}, 44)`}>
                        {/* Magnetic field aura */}
                        <ellipse
                          cx="36"
                          cy="18"
                          rx="40"
                          ry={14 + currentNorm * 10}
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                          opacity={0.18 + currentNorm * 0.65}
                        />
                        <rect x="-2" y="12" width="76" height="12" className="fill-white dark:fill-[#141F1C]" />
                        <path
                          d="M 0 18 A 9 11 0 0 1 18 18 A 9 11 0 0 1 36 18 A 9 11 0 0 1 54 18 A 9 11 0 0 1 72 18"
                          fill="none"
                          className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]"
                          strokeWidth="2.4"
                        />
                        <text x="36" y="-3" textAnchor="middle" fontSize="11" className="fill-[#0369A1] dark:fill-[#38BDF8]" fontWeight="700">
                          L ({formatInductance(params.inductanceMh, unitSystem)})
                        </text>
                        <text x="36" y="45" textAnchor="middle" fontSize="11" fontWeight="600" className="font-mono fill-[#0284C7] dark:fill-[#38BDF8]">
                          UL={metrics.uL.toFixed(1)}V
                        </text>
                      </g>
                    )}

                    {/* Capacitor C */}
                    {showC && (
                      <g transform={`translate(${params.topology === 'c-only' ? 255 : 374}, 42)`}>
                        <rect x="4" y="10" width="20" height="20" className="fill-white dark:fill-[#141F1C]" />
                        <line
                          x1="8"
                          y1="2"
                          x2="8"
                          y2="38"
                          stroke={capChargeNorm >= 0 ? '#10B981' : '#F59E0B'}
                          strokeWidth="3.2"
                        />
                        <line
                          x1="20"
                          y1="2"
                          x2="20"
                          y2="38"
                          stroke={capChargeNorm < 0 ? '#10B981' : '#F59E0B'}
                          strokeWidth="3.2"
                        />
                        {/* Electric field lines between plates */}
                        <line
                          x1="10"
                          y1="14"
                          x2="18"
                          y2="14"
                          stroke="#F59E0B"
                          strokeWidth="1.4"
                          opacity={Math.abs(capChargeNorm) * 0.85}
                        />
                        <line
                          x1="10"
                          y1="26"
                          x2="18"
                          y2="26"
                          stroke="#F59E0B"
                          strokeWidth="1.4"
                          opacity={Math.abs(capChargeNorm) * 0.85}
                        />
                        <text x="14" y="-4" textAnchor="middle" fontSize="11" className="fill-[#B45309] dark:fill-[#FBBF24]" fontWeight="700">
                          C ({formatCapacitance(params.capacitanceUf, unitSystem)})
                        </text>
                        <text x="14" y="51" textAnchor="middle" fontSize="11" fontWeight="600" className="font-mono fill-[#B45309] dark:fill-[#FBBF24]">
                          UC={metrics.uC.toFixed(1)}V
                        </text>
                      </g>
                    )}

                    {/* Ammeter badge on right wire */}
                    <g transform="translate(450, 118)">
                      <circle cx="0" cy="0" r="18" className="fill-white dark:fill-[#192622]" stroke="#D97706" strokeWidth="2.2" />
                      <text x="0" y="4" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-[#B45309] dark:fill-[#FBBF24]">
                        A
                      </text>
                      <text x="24" y="4" fontSize="11" fontWeight="600" className="font-mono fill-[#B45309] dark:fill-[#FBBF24]">
                        {formatCurrent(metrics.currentRms, unitSystem)}
                      </text>
                    </g>
                  </>
                ) : (
                  <>
                    {/* PARALLEL RLC TOPOLOGY */}
                    <line x1="70" y1="45" x2="120" y2="45" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2.2" />
                    {/* Switch k */}
                    <circle cx="120" cy="45" r="3.5" className="fill-[#115E4B] dark:fill-[#34D399]" />
                    <line
                      x1="120"
                      y1="45"
                      x2={params.isOpenCircuit ? 148 : 154}
                      y2={params.isOpenCircuit ? 26 : 45}
                      stroke={params.isOpenCircuit ? '#DC2626' : '#10B981'}
                      strokeWidth="2.5"
                    />
                    <circle cx="154" cy="45" r="3.5" className="fill-[#115E4B] dark:fill-[#34D399]" />
                    <line x1="154" y1="45" x2="430" y2="45" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2.2" />
                    <line x1="70" y1="185" x2="430" y2="185" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2.2" />
                    <line x1="70" y1="45" x2="70" y2="185" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2.2" />

                    {/* AC Generator */}
                    <circle cx="70" cy="115" r="22" className="fill-white dark:fill-[#192622] stroke-[#115E4B] dark:stroke-[#34D399]" strokeWidth="2.4" />
                    <path d="M 59 115 Q 64.5 105, 70 115 T 81 115" fill="none" className="stroke-[#115E4B] dark:stroke-[#34D399]" strokeWidth="2.2" />
                    <text x="16" y="119" fontSize="11" fontWeight="700" className="fill-[#14201C] dark:fill-[#E8EFEA]">
                      U={params.voltageRms}V
                    </text>

                    {/* Branch 1: Resistor R */}
                    <line x1="210" y1="45" x2="210" y2="185" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <rect x="198" y="85" width="24" height="60" rx="3" className="fill-[#FFFDF9] dark:fill-[#1B2925] stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <text x="210" y="119" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-[#14201C] dark:fill-[#E8EFEA]">
                      R
                    </text>
                    <text x="210" y="34" textAnchor="middle" fontSize="10" className="font-mono fill-[#0F766E] dark:fill-[#34D399]">
                      IR={formatCurrent(metrics.iR, unitSystem)}
                    </text>

                    {/* Branch 2: Inductor L */}
                    <line x1="320" y1="45" x2="320" y2="185" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <rect x="310" y="84" width="20" height="62" className="fill-white dark:fill-[#141F1C]" />
                    <path
                      d="M 320 84 A 10 8 0 0 1 320 100 A 10 8 0 0 1 320 116 A 10 8 0 0 1 320 132 A 10 8 0 0 1 320 148"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2.4"
                    />
                    <text x="320" y="34" textAnchor="middle" fontSize="10" className="font-mono fill-[#0284C7] dark:fill-[#38BDF8]">
                      IL={formatCurrent(metrics.iL, unitSystem)}
                    </text>

                    {/* Branch 3: Capacitor C */}
                    <line x1="430" y1="45" x2="430" y2="185" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <rect x="412" y="106" width="36" height="16" className="fill-white dark:fill-[#141F1C]" />
                    <line x1="412" y1="108" x2="448" y2="108" stroke="#F59E0B" strokeWidth="3" />
                    <line x1="412" y1="120" x2="448" y2="120" stroke="#F59E0B" strokeWidth="3" />
                    <text x="430" y="34" textAnchor="middle" fontSize="10" className="font-mono fill-[#B45309] dark:fill-[#FBBF24]">
                      IC={formatCurrent(metrics.iC, unitSystem)}
                    </text>

                    {/* Animated dots on main wire & branches */}
                    {!params.isOpenCircuit && (
                      <>
                        <circle
                          cx={145 + Math.sin(omegaT - metrics.phaseRad) * 14}
                          cy="185"
                          r="3.5"
                          fill="#D97706"
                        />
                        <circle
                          cx="210"
                          cy={165 + Math.sin(omegaT) * 10}
                          r="3"
                          fill="#0F766E"
                        />
                        <circle
                          cx="320"
                          cy={165 + Math.sin(omegaT - Math.PI / 2) * 10}
                          r="3"
                          fill="#0284C7"
                        />
                        <circle
                          cx="430"
                          cy={165 + Math.sin(omegaT + Math.PI / 2) * 10}
                          r="3"
                          fill="#D97706"
                        />
                      </>
                    )}
                  </>
                )}
              </svg>

              {/* Live Element State Summary */}
              <div className="mt-1 pt-2 border-t border-[#EDF1EE] dark:border-[#243630] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C5E57] dark:text-[#98ABA3]">
                <span>
                  {lang === 'ro' ? 'Curent instantaneu bobină / circuit:' : 'Instantaneous current:'}{' '}
                  <strong className="font-mono text-[#14201C] dark:text-[#E8EFEA]">{formatCurrent(instIl, unitSystem)}</strong>
                </span>
                <span>
                  {lang === 'ro' ? 'Frecvență rezonanță ν₀:' : 'Resonance ν₀:'}{' '}
                  <strong className="font-mono text-[#115E4B] dark:text-[#34D399]">
                    {metrics.resonanceFreqHz.toFixed(1)} Hz
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* Live Phasor Diagram */}
          {view !== 'circuit' && (
            <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 min-h-[304px] flex flex-col items-center justify-start gap-2">
              <div className="w-full min-h-6 shrink-0 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C6E67] dark:text-[#98ABA3]">
                <span className="font-semibold text-[#23322D] dark:text-[#E8EFEA] break-words min-w-0">
                  {isParallel
                    ? lang === 'ro'
                      ? 'Diagrama fazorială (Triunghiul curenților)'
                      : 'Phasor Diagram (Current Triangle)'
                    : lang === 'ro'
                    ? 'Diagrama fazorială (Triunghiul tensiunilor)'
                    : 'Phasor Diagram (Voltage Triangle)'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    φ = {metrics.phaseDeg >= 0 ? '+' : ''}
                    {metrics.phaseDeg.toFixed(1)}°
                  </span>
                  <button
                    type="button"
                    onClick={handleExportStagePhasorPng}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] text-[10px] font-semibold text-[#0E5443] dark:text-[#6EE7B7] cursor-pointer"
                    title={lang === 'ro' ? 'Descarcă diagrama fazorială ca PNG' : 'Download phasor diagram as PNG'}
                    aria-label={lang === 'ro' ? 'Descarcă diagrama fazorială PNG' : 'Download phasor PNG'}
                  >
                    <Download className="w-2.5 h-2.5" />
                    <span>PNG</span>
                  </button>
                </div>
              </div>

              <svg
                ref={phasorSvgRef}
                viewBox={`0 0 ${phSize} ${phSize}`}
                className="w-full max-w-[215px] h-[215px] shrink-0 select-none"
                role="img"
                aria-label="Diagrama fazorială"
              >
                <defs>
                  <marker id="arrowGreen" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                    <polygon points="0 0, 8 4, 0 8" fill="#10B981" />
                  </marker>
                  <marker id="arrowBlue" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                    <polygon points="0 0, 8 4, 0 8" fill="#38BDF8" />
                  </marker>
                  <marker id="arrowAmber" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                    <polygon points="0 0, 8 4, 0 8" fill="#F59E0B" />
                  </marker>
                  <marker id="arrowDark" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                    <polygon points="0 0, 8 4, 0 8" className="fill-[#14201C] dark:fill-[#E8EFEA]" />
                  </marker>
                </defs>

                {/* Axes */}
                <line x1="12" y1={cy} x2={phSize - 10} y2={cy} className="stroke-[#E2E8E5] dark:stroke-[#2A3C35]" strokeWidth="1.2" />
                <line x1={cx} y1="14" x2={cx} y2={phSize - 14} className="stroke-[#E2E8E5] dark:stroke-[#2A3C35]" strokeWidth="1.2" />

                {/* Origin label */}
                <text x={cx - 12} y={cy + 12} fontSize="10" className="fill-[#64748B] dark:fill-[#98ABA3]">
                  O
                </text>

                {!params.isOpenCircuit && (
                  <>
                    {/* Reference axis vector (Ub for parallel, I for series/single) */}
                    <line
                      x1={cx}
                      y1={cy}
                      x2={cx + phGeom.refLen}
                      y2={cy}
                      className="stroke-[#475569] dark:stroke-[#94A3B8]"
                      strokeWidth="1.8"
                      markerEnd="url(#arrowGreen)"
                    />
                    <text
                      x={cx + phGeom.refLen + 4}
                      y={cy - 5}
                      fontSize="10"
                      fontWeight="700"
                      className="fill-[#0F766E] dark:fill-[#34D399]"
                    >
                      {isParallel ? 'Ub' : 'I'}
                    </text>

                    {/* Active component along reference axis (IR or UR) */}
                    {showPhasorR && phGeom.lenR > 2 && (
                      <>
                        <line
                          x1={cx}
                          y1={cy + 3.5}
                          x2={cx + phGeom.lenR}
                          y2={cy + 3.5}
                          stroke="#10B981"
                          strokeWidth="2.3"
                          markerEnd="url(#arrowGreen)"
                        />
                        <text
                          x={cx + phGeom.lenR * 0.52}
                          y={cy + 15}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="700"
                          className="fill-[#0F766E] dark:fill-[#34D399]"
                        >
                          {isParallel ? 'IR' : params.topology === 'r-only' ? 'U = UR' : 'UR'}
                        </text>
                      </>
                    )}

                    {/* Tip-to-tail +90° vector (IC for parallel, UL for series/L-only) */}
                    {((isParallel && showPhasorC) || (!isParallel && showPhasorL)) && phGeom.lenUp > 2 && (
                      <>
                        <line
                          x1={cx + phGeom.lenR}
                          y1={cy}
                          x2={cx + phGeom.lenR}
                          y2={cy - phGeom.lenUp}
                          stroke="#38BDF8"
                          strokeWidth="2.2"
                          markerEnd="url(#arrowBlue)"
                        />
                        <text
                          x={cx + phGeom.lenR - 4}
                          y={cy - phGeom.lenUp * 0.55}
                          textAnchor="end"
                          fontSize="9.5"
                          fontWeight="700"
                          className="fill-[#0284C7] dark:fill-[#38BDF8]"
                        >
                          {isParallel ? 'IC' : 'UL'}
                        </text>
                      </>
                    )}

                    {/* Tip-to-tail -90° vector (IL for parallel, UC for series/C-only) */}
                    {((isParallel && showPhasorL) || (!isParallel && showPhasorC)) && phGeom.lenDown > 2 && (
                      <>
                        <line
                          x1={cx + phGeom.lenR + phGeom.sep}
                          y1={cy - phGeom.lenUp}
                          x2={cx + phGeom.lenR + phGeom.sep}
                          y2={cy - (phGeom.lenUp - phGeom.lenDown)}
                          stroke="#F59E0B"
                          strokeWidth="2.2"
                          markerEnd="url(#arrowAmber)"
                        />
                        <text
                          x={cx + phGeom.lenR + phGeom.sep + 6}
                          y={cy - (phGeom.lenUp - phGeom.lenDown * 0.45)}
                          fontSize="9.5"
                          fontWeight="700"
                          className="fill-[#D97706] dark:fill-[#FBBF24]"
                        >
                          {isParallel ? 'IL' : 'UC'}
                        </text>
                      </>
                    )}

                    {/* Phase angle arc φ between reference axis and resultant */}
                    {(Math.abs(phGeom.resY) > 3 && phGeom.resX > 12) && (() => {
                      const ang = Math.atan2(phGeom.resY, phGeom.resX);
                      const arcR = Math.min(34, Math.hypot(phGeom.resX, phGeom.resY) * 0.45);
                      const sx = cx + arcR;
                      const sy = cy;
                      const ex = cx + arcR * Math.cos(ang);
                      const ey = cy - arcR * Math.sin(ang);
                      const sweep = phGeom.resY >= 0 ? 0 : 1;
                      return (
                        <g>
                          <path
                            d={`M ${sx} ${sy} A ${arcR} ${arcR} 0 0 ${sweep} ${ex} ${ey}`}
                            fill="none"
                            className="stroke-[#475569] dark:stroke-[#98ABA3]"
                            strokeWidth="1.3"
                          />
                          <text
                            x={cx + arcR + 5}
                            y={cy - (phGeom.resY >= 0 ? 5 : -12)}
                            fontSize="9.5"
                            fontWeight="700"
                            className="fill-[#475569] dark:fill-[#98ABA3]"
                          >
                            φ
                          </text>
                        </g>
                      );
                    })()}

                    {/* Right angle marker for pure L or pure C */}
                    {(params.topology === 'l-only' || params.topology === 'c-only') && (
                      <path
                        d={
                          params.topology === 'l-only'
                            ? `M ${cx} ${cy - 12} L ${cx + 12} ${cy - 12} L ${cx + 12} ${cy}`
                            : `M ${cx} ${cy + 12} L ${cx + 12} ${cy + 12} L ${cx + 12} ${cy}`
                        }
                        fill="none"
                        className="stroke-[#64748B] dark:stroke-[#98ABA3]"
                        strokeWidth="1.2"
                      />
                    )}

                    {/* Resultant Vector (I for parallel, U for series/reactive) */}
                    {params.topology !== 'r-only' && (
                      <>
                        <line
                          x1={cx}
                          y1={cy}
                          x2={cx + phGeom.resX}
                          y2={cy - phGeom.resY}
                          className="stroke-[#14201C] dark:stroke-[#E8EFEA]"
                          strokeWidth="2.6"
                          markerEnd="url(#arrowDark)"
                        />
                        <text
                          x={cx + Math.max(12, phGeom.resX * 0.5) - 4}
                          y={cy - phGeom.resY * 0.5 + (phGeom.resY >= 0 ? -7 : 14)}
                          fontSize="11"
                          fontWeight="800"
                          className="fill-[#14201C] dark:fill-[#E8EFEA]"
                        >
                          {isParallel ? 'I' : params.topology === 'l-only' ? 'U = UL' : params.topology === 'c-only' ? 'U = UC' : 'U'}
                        </text>
                      </>
                    )}
                  </>
                )}
              </svg>

              <div className="w-full min-h-7 py-1.5 border-t border-[#EDF1EE] dark:border-[#243630] flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-[#556860] dark:text-[#98ABA3] shrink-0">
                <span>
                  XL = <strong className="font-mono text-[#0369A1] dark:text-[#38BDF8]">{formatOhm(metrics.xl, unitSystem)}</strong>
                </span>
                <span>
                  XC = <strong className="font-mono text-[#B45309] dark:text-[#FBBF24]">{formatOhm(metrics.xc, unitSystem)}</strong>
                </span>
                <span className="shrink-0">
                  Q = <strong className="font-mono text-[#115E4B] dark:text-[#34D399]">{metrics.qualityFactor?.toFixed(2) ?? '—'}</strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Real-Time Dual-Trace Oscilloscope */}
        <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 min-h-[244px] flex flex-col justify-start gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-7 shrink-0">
            <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
              <span className="font-semibold text-[#23322D] dark:text-[#E8EFEA] break-words">
                {lang === 'ro' ? 'Osciloscop în timp real (2 perioade)' : 'Real-Time Oscilloscope (2 cycles)'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0F766E] dark:text-[#34D399] shrink-0">
                <span className="w-3 h-0.5 bg-[#0F766E] dark:bg-[#34D399] inline-block" /> u(t)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24] shrink-0">
                <span className="w-3 h-0.5 bg-[#D97706] dark:bg-[#FBBF24] inline-block" /> i(t)
              </span>
              {showElementTraces && params.topology === 'rlc-series' && (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0369A1] dark:text-[#38BDF8] shrink-0">
                    <span className="w-3 h-0.5 bg-[#0284C7] dark:bg-[#38BDF8] inline-block" /> uL(t)
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9333EA] dark:text-[#C084FC] shrink-0">
                    <span className="w-3 h-0.5 bg-[#9333EA] dark:bg-[#C084FC] inline-block" /> uC(t)
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {params.topology === 'rlc-series' && (
                <label className="inline-flex items-center gap-1.5 text-xs text-[#4C5E57] dark:text-[#B3C4BC] cursor-pointer shrink-0 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={showElementTraces}
                    onChange={(e) => setShowElementTraces(e.target.checked)}
                    className="accent-[#115E4B] w-3.5 h-3.5"
                  />
                  <span>{lang === 'ro' ? 'Afișează uL(t), uC(t)' : 'Show uL(t), uC(t)'}</span>
                </label>
              )}
              <button
                type="button"
                onClick={handleExportStageScopePng}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] text-[11px] font-semibold text-[#0E5443] dark:text-[#6EE7B7] cursor-pointer whitespace-nowrap"
                title={lang === 'ro' ? 'Descarcă osciloscopul ca imagine PNG' : 'Download oscilloscope as PNG'}
                aria-label={lang === 'ro' ? 'Descarcă osciloscop PNG' : 'Download oscilloscope PNG'}
              >
                <Download className="w-3 h-3" />
                <span>PNG</span>
              </button>
            </div>
          </div>

          <svg
            ref={scopeSvgRef}
            viewBox={`0 0 ${scopeW} ${scopeH}`}
            className="w-full h-[188px] select-none shrink-0"
            role="img"
            aria-label="Osciloscop tensiune și curent"
          >
            {/* Scope grid */}
            <rect
              x={padX}
              y={padY}
              width={plotW}
              height={plotH}
              className="fill-[#FAFBF9] dark:fill-[#0F1815] stroke-[#DCE3DF] dark:stroke-[#263832]"
              rx="4"
            />
            {[0.25, 0.5, 0.75].map((r) => (
              <line
                key={`h-${r}`}
                x1={padX}
                y1={padY + plotH * r}
                x2={padX + plotW}
                y2={padY + plotH * r}
                className={r === 0.5 ? 'stroke-[#CBD5E1] dark:stroke-[#385249]' : 'stroke-[#ECEFEA] dark:stroke-[#1E2E29]'}
                strokeDasharray={r === 0.5 ? undefined : '3 3'}
              />
            ))}
            {[0.25, 0.5, 0.75].map((r) => (
              <line
                key={`v-${r}`}
                x1={padX + plotW * r}
                y1={padY}
                x2={padX + plotW * r}
                y2={padY + plotH}
                className="stroke-[#ECEFEA] dark:stroke-[#1E2E29]"
                strokeDasharray="3 3"
              />
            ))}

            {/* Optional element traces */}
            {showElementTraces && params.topology === 'rlc-series' && (
              <>
                <path d={uLPath} fill="none" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="4 2" />
                <path d={uCPath} fill="none" stroke="#A855F7" strokeWidth="1.5" strokeDasharray="4 2" />
              </>
            )}

            {/* Main u(t) and i(t) curves */}
            <path d={uPath} fill="none" stroke="#10B981" strokeWidth={boardMode ? 2.8 : 2.2} />
            <path d={iPath} fill="none" stroke="#F59E0B" strokeWidth={boardMode ? 2.8 : 2.2} />

            {/* Moving Time Cursor */}
            <line
              x1={padX + cursorRatio * plotW}
              y1={padY}
              x2={padX + cursorRatio * plotW}
              y2={padY + plotH}
              stroke="#10B981"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <circle
              cx={padX + cursorRatio * plotW}
              cy={midY - (instU / Math.max(1, metrics.voltagePeak)) * (plotH * 0.42)}
              r="4"
              fill="#10B981"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <circle
              cx={padX + cursorRatio * plotW}
              cy={midY - (instI / maxI) * (plotH * 0.42)}
              r="4"
              fill="#F59E0B"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />

            {/* Axis labels */}
            <text x={padX - 6} y={padY + 10} textAnchor="end" fontSize="9" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
              +Um
            </text>
            <text x={padX - 6} y={midY + 3} textAnchor="end" fontSize="9" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
              0
            </text>
            <text x={padX - 6} y={padY + plotH - 4} textAnchor="end" fontSize="9" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
              −Um
            </text>
            <text x={padX} y={scopeH - 3} fontSize="9" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
              {unitSystem === 'scientific' ? '0 s' : '0 ms'}
            </text>
            <text x={padX + plotW / 2} y={scopeH - 3} textAnchor="middle" fontSize="9" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
              T = {formatPeriod(periodSec * 1000, unitSystem)}
            </text>
            <text x={padX + plotW} y={scopeH - 3} textAnchor="end" fontSize="9" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
              {formatPeriod(twoPeriodsSec * 1000, unitSystem)}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
};
