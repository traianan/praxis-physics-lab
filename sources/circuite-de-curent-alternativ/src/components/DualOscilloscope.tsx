import React, { useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Download,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { ComputedMetrics, Language, SimulationParams, UnitSystem } from '../types/circuit';
import {
  formatCapacitance,
  formatCurrent,
  formatInductance,
  formatOhm,
  formatPeriod,
  getTopologyLabel,
} from '../utils/physics';
import { exportSvgToPng } from '../utils/exportImage';
import { soundEngine } from '../utils/sound';

interface DualOscilloscopeProps {
  params: SimulationParams;
  metrics: ComputedMetrics;
  simTimeSec: number;
  isRunning: boolean;
  lang: Language;
  unitSystem?: UnitSystem;
  playbackSpeed?: number;
  isOverlay?: boolean;
  onToggleRun: () => void;
  onCloseOverlay?: () => void;
  onExpandOverlay?: () => void;
}

const TIMEBASE_OPTIONS_MS = [0.5, 1, 2, 5, 10, 20, 50];
const CH1_VDIV_OPTIONS = [1, 2, 5, 10, 20, 50, 100, 150, 200];
const CH2_ADIV_OPTIONS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];

function formatScaleA(ampsPerDiv: number, unitSystem: UnitSystem = 'standard'): string {
  if (unitSystem === 'scientific') {
    return `${ampsPerDiv} A/div`;
  }
  if (ampsPerDiv < 1) {
    return `${Math.round(ampsPerDiv * 1000)} mA/div`;
  }
  return `${ampsPerDiv} A/div`;
}

function formatTimebase(msPerDiv: number, unitSystem: UnitSystem = 'standard'): string {
  if (unitSystem === 'scientific') {
    return `${Number((msPerDiv * 1e-3).toFixed(4))} s/div`;
  }
  return `${msPerDiv} ms/div`;
}

function closestOption(val: number, options: number[]): number {
  for (const opt of options) {
    if (opt >= val) return opt;
  }
  return options[options.length - 1];
}

export const DualOscilloscope: React.FC<DualOscilloscopeProps> = ({
  params,
  metrics,
  simTimeSec,
  isRunning,
  lang,
  unitSystem = 'standard',
  playbackSpeed = 1,
  isOverlay = false,
  onToggleRun,
  onCloseOverlay,
  onExpandOverlay,
}) => {
  // Oscilloscope X & Y scales
  const [msPerDiv, setMsPerDiv] = useState<number>(5);
  const [ch1VPerDiv, setCh1VPerDiv] = useState<number>(5);
  const [ch2APerDiv, setCh2APerDiv] = useState<number>(0.02);

  // Channel states & vertical offsets (in divisions)
  const [ch1Enabled, setCh1Enabled] = useState<boolean>(true);
  const [ch2Enabled, setCh2Enabled] = useState<boolean>(true);
  const [ch1Source, setCh1Source] = useState<'u' | 'uR' | 'uL' | 'uC'>('u');
  const [ch1OffsetDiv, setCh1OffsetDiv] = useState<number>(0);
  const [ch2OffsetDiv, setCh2OffsetDiv] = useState<number>(0);
  const [ch2Inverted, setCh2Inverted] = useState<boolean>(false);
  const [triggerLock, setTriggerLock] = useState<boolean>(true);
  const [cursorRatio, setCursorRatio] = useState<number>(0.35);

  const numDivX = 10;
  const numDivY = 8; // -4 to +4 div

  const autoScale = () => {
    soundEngine.playClick();
    const periodMs = 1000 / Math.max(0.1, params.frequencyHz);
    // Fit ~2.5 cycles across 10 horizontal divisions
    const idealMsPerDiv = (periodMs * 2.5) / numDivX;
    setMsPerDiv(closestOption(idealMsPerDiv, TIMEBASE_OPTIONS_MS));

    // Peak amplitude fits within ~3 divisions
    const targetVPeak =
      ch1Source === 'u'
        ? metrics.voltagePeak
        : ch1Source === 'uR'
        ? metrics.uR * Math.SQRT2
        : ch1Source === 'uL'
        ? metrics.uL * Math.SQRT2
        : metrics.uC * Math.SQRT2;
    setCh1VPerDiv(closestOption(Math.max(0.5, targetVPeak / 3.0), CH1_VDIV_OPTIONS));
    setCh2APerDiv(
      closestOption(Math.max(0.002, metrics.currentPeak / 2.8), CH2_ADIV_OPTIONS)
    );
    setCh1OffsetDiv(0);
    setCh2OffsetDiv(0);
  };

  const resetScope = () => {
    soundEngine.playClick();
    setMsPerDiv(5);
    setCh1VPerDiv(5);
    setCh2APerDiv(0.02);
    setCh1OffsetDiv(0);
    setCh2OffsetDiv(0);
    setCh1Source('u');
    setCh2Inverted(false);
    setCh1Enabled(true);
    setCh2Enabled(true);
    setTriggerLock(true);
  };

  const stepOption = (
    current: number,
    options: number[],
    dir: -1 | 1,
    setter: (v: number) => void
  ) => {
    soundEngine.playClick();
    const idx = options.indexOf(current);
    const curIdx = idx >= 0 ? idx : 0;
    const nextIdx = Math.min(options.length - 1, Math.max(0, curIdx + dir));
    setter(options[nextIdx]);
  };

  // Compute waveform geometry on 10x8 graticule
  const svgW = 640;
  const svgH = 380;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const midY = padT + plotH / 2;
  const pxPerDivY = plotH / numDivY;

  const totalWindowMs = msPerDiv * numDivX;
  const totalWindowSec = totalWindowMs / 1000;
  const timeShiftSec = triggerLock ? 0 : simTimeSec;

  const evalCh1 = (tSec: number): number => {
    const wt = metrics.omega * tSec;
    if (ch1Source === 'u') {
      return metrics.voltagePeak * Math.sin(wt);
    }
    if (params.isOpenCircuit) return 0;
    if (params.topology === 'rlc-parallel') {
      return metrics.voltagePeak * Math.sin(wt);
    }
    if (ch1Source === 'uR') {
      if (params.topology === 'c-only' || params.topology === 'l-only') return 0;
      return metrics.uR * Math.SQRT2 * Math.sin(wt - metrics.phaseRad);
    }
    if (ch1Source === 'uL') {
      if (params.topology === 'r-only' || params.topology === 'c-only') return 0;
      return metrics.uL * Math.SQRT2 * Math.sin(wt - metrics.phaseRad + Math.PI / 2);
    }
    // uC
    if (params.topology === 'r-only' || params.topology === 'l-only') return 0;
    return metrics.uC * Math.SQRT2 * Math.sin(wt - metrics.phaseRad - Math.PI / 2);
  };

  const evalCh2 = (tSec: number): number => {
    if (params.isOpenCircuit) return 0;
    const wt = metrics.omega * tSec;
    const raw = metrics.currentPeak * Math.sin(wt - metrics.phaseRad);
    return ch2Inverted ? -raw : raw;
  };

  const { ch1Path, ch2Path, ch1ValAtCursor, ch2ValAtCursor, cursorTimeMs } = useMemo(() => {
    const N = 260;
    const pts1: string[] = [];
    const pts2: string[] = [];

    for (let k = 0; k <= N; k++) {
      const ratio = k / N;
      const tSec = timeShiftSec + ratio * totalWindowSec;
      const x = padL + ratio * plotW;

      const v1 = evalCh1(tSec);
      const div1 = v1 / ch1VPerDiv + ch1OffsetDiv;
      const y1 = midY - div1 * pxPerDivY;
      const clampedY1 = Math.max(padT + 2, Math.min(padT + plotH - 2, y1));
      pts1.push(`${k === 0 ? 'M' : 'L'}${x.toFixed(1)},${clampedY1.toFixed(1)}`);

      const i2 = evalCh2(tSec);
      const div2 = i2 / ch2APerDiv + ch2OffsetDiv;
      const y2 = midY - div2 * pxPerDivY;
      const clampedY2 = Math.max(padT + 2, Math.min(padT + plotH - 2, y2));
      pts2.push(`${k === 0 ? 'M' : 'L'}${x.toFixed(1)},${clampedY2.toFixed(1)}`);
    }

    const cTimeSec = timeShiftSec + cursorRatio * totalWindowSec;
    return {
      ch1Path: pts1.join(' '),
      ch2Path: pts2.join(' '),
      ch1ValAtCursor: evalCh1(cTimeSec),
      ch2ValAtCursor: evalCh2(cTimeSec),
      cursorTimeMs: cursorRatio * totalWindowMs,
    };
  }, [
    timeShiftSec,
    totalWindowSec,
    totalWindowMs,
    ch1VPerDiv,
    ch2APerDiv,
    ch1OffsetDiv,
    ch2OffsetDiv,
    ch1Source,
    ch2Inverted,
    cursorRatio,
    params,
    metrics,
  ]);

  // Moving time sweep dot when triggerLock is on
  const sweepRatio = ((simTimeSec % totalWindowSec) / totalWindowSec + 1) % 1;
  const sweepT = timeShiftSec + sweepRatio * totalWindowSec;
  const sweepX = padL + sweepRatio * plotW;
  const sweepY1 = Math.max(
    padT + 4,
    Math.min(padT + plotH - 4, midY - (evalCh1(sweepT) / ch1VPerDiv + ch1OffsetDiv) * pxPerDivY)
  );
  const sweepY2 = Math.max(
    padT + 4,
    Math.min(padT + plotH - 4, midY - (evalCh2(sweepT) / ch2APerDiv + ch2OffsetDiv) * pxPerDivY)
  );

  const cursorX = padL + cursorRatio * plotW;

  const handleScreenPointer = (e: React.MouseEvent<SVGSVGElement> | React.TouchEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const clientX =
      'touches' in e && e.touches.length > 0
        ? e.touches[0].clientX
        : 'clientX' in e
        ? e.clientX
        : rect.left;
    const normSvgX = ((clientX - rect.left) / rect.width) * svgW;
    const ratio = (normSvgX - padL) / plotW;
    setCursorRatio(Math.max(0, Math.min(1, ratio)));
  };

  const scopeSvgRef = useRef<SVGSVGElement | null>(null);

  const handleExportScopePng = () => {
    soundEngine.playClick();
    void exportSvgToPng(scopeSvgRef.current, {
      filename: `osciloscop_${params.topology}_${params.frequencyHz}Hz.png`,
      title:
        lang === 'ro'
          ? `Osciloscop 2 canale — ${getTopologyLabel(params.topology, 'ro')}`
          : `2-Ch Oscilloscope — ${getTopologyLabel(params.topology, 'en')}`,
      subtitle: `CH1 (${ch1Source}): ${ch1VPerDiv} V/div | CH2 (i): ${formatScaleA(ch2APerDiv, unitSystem)} | X: ${formatTimebase(msPerDiv, unitSystem)}`,
      theme: 'crt',
      footerLines: [
        `U = ${params.voltageRms} V | ν = ${params.frequencyHz} Hz | R = ${formatOhm(params.resistanceOhm, unitSystem)} | L = ${formatInductance(params.inductanceMh, unitSystem)} | C = ${formatCapacitance(params.capacitanceUf, unitSystem)}`,
        `I = ${formatCurrent(metrics.currentRms, unitSystem)} | Δφ = ${metrics.phaseDeg >= 0 ? '+' : ''}${metrics.phaseDeg.toFixed(1)}° | Cursor t = ${cursorTimeMs.toFixed(1)} ms: u = ${ch1ValAtCursor.toFixed(2)} V, i = ${formatCurrent(ch2ValAtCursor, unitSystem)}`,
      ],
    });
  };

  return (
    <div
      className={`bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] ${
        isOverlay ? 'p-4 sm:p-6 shadow-2xl max-w-6xl w-full max-h-[92vh] overflow-y-auto' : 'p-4 sm:p-5 shadow-xs'
      } space-y-4`}
    >
      {/* Oscilloscope Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E6ECE8] dark:border-[#243630] min-h-[60px]">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="min-w-0 font-display font-bold text-base sm:text-lg text-[#14201C] dark:text-[#E8EFEA] break-words">
              {lang === 'ro'
                ? 'Osciloscop cu două canale (CH1 & CH2)'
                : 'Dual-Channel Oscilloscope (CH1 & CH2)'}
            </span>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[#E8F3EE] dark:bg-[#15362C] text-[#115E4B] dark:text-[#34D399] whitespace-normal break-words">
              {formatTimebase(msPerDiv, unitSystem)} · {ch1VPerDiv} V/div · {formatScaleA(ch2APerDiv, unitSystem)}
            </span>
            {playbackSpeed <= 0.55 && (
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 whitespace-normal break-words">
                {lang === 'ro'
                  ? `Lent ${Number(playbackSpeed.toFixed(2))}×`
                  : `Slow ${Number(playbackSpeed.toFixed(2))}×`}
              </span>
            )}
          </div>
          <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3] mt-0.5 break-words">
            {lang === 'ro'
              ? 'Atinge sau glisează pe ecranul osciloscopului pentru a măsura valorile instantanee cu cursorul.'
              : 'Tap or drag across the oscilloscope screen to measure instantaneous values.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={autoScale}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] text-xs font-semibold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'ro' ? 'Auto-scalare' : 'Auto-scale'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleRun();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              isRunning
                ? 'bg-[#B45309] text-white hover:bg-[#92400E]'
                : 'bg-[#115E4B] text-white hover:bg-[#0E4D3D]'
            }`}
          >
            {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isRunning ? 'Hold / Pauză' : 'Run / Pornire'}</span>
          </button>

          <button
            type="button"
            onClick={resetScope}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] text-xs font-semibold text-[#23322D] dark:text-[#D5E1DC] cursor-pointer"
            title="Resetează scalele osciloscopului"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleExportScopePng}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] text-xs font-semibold text-[#0E5443] dark:text-[#6EE7B7] cursor-pointer whitespace-nowrap"
            title={lang === 'ro' ? 'Descarcă ecranul osciloscopului ca imagine PNG' : 'Download oscilloscope screen as PNG'}
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>

          {!isOverlay && onExpandOverlay && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onExpandOverlay();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] text-xs font-semibold text-[#115E4B] dark:text-[#34D399] cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Overlay' : 'Overlay'}</span>
            </button>
          )}

          {isOverlay && onCloseOverlay && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onCloseOverlay();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#14201C] dark:bg-[#22332D] text-white text-xs font-semibold hover:bg-black dark:hover:bg-[#2C423A] cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Phosphor Screen + X/Y Scale Knobs Deck */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-4 items-start">
        {/* Oscilloscope CRT/LCD Screen */}
        <div className="space-y-2.5">
          <div className="rounded-xl bg-[#0D211C] border border-[#1B3B33] p-2.5 sm:p-3 shadow-inner">
            {/* Screen Top Readout Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono px-1 pb-2 text-[#B8D0C8] min-h-6">
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <span className={`${ch1Enabled ? 'text-[#34D399] font-semibold' : 'text-slate-500'}`}>
                  CH1 ({ch1Source}): {ch1VPerDiv} V/div
                </span>
                <span className={`${ch2Enabled ? 'text-[#FBBF24] font-semibold' : 'text-slate-500'}`}>
                  CH2 (i): {formatScaleA(ch2APerDiv, unitSystem)}
                  {ch2Inverted ? ' [INV]' : ''}
                </span>
              </div>
              <div className="shrink-0">
                <span>X: {formatTimebase(msPerDiv, unitSystem)}</span>
                <span className="mx-2 text-[#476A60]">|</span>
                <span className="text-white">
                  {triggerLock ? 'TRIG: AUTO (t=0)' : 'MODE: ROLL'}
                </span>
              </div>
            </div>

            <svg
              ref={scopeSvgRef}
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto cursor-crosshair select-none touch-none"
              onClick={handleScreenPointer}
              onMouseMove={(e) => {
                if (e.buttons === 1) handleScreenPointer(e);
              }}
              onTouchMove={handleScreenPointer}
              role="img"
              aria-label="Ecran osciloscop cu două canale"
            >
              <rect
                x={padL}
                y={padT}
                width={plotW}
                height={plotH}
                fill="#071713"
                stroke="#254C42"
                strokeWidth="1.5"
                rx="4"
              />

              {/* 10x8 Graticule Grid */}
              {Array.from({ length: numDivX + 1 }).map((_, i) => {
                const x = padL + (i / numDivX) * plotW;
                const isCenter = i === numDivX / 2;
                return (
                  <line
                    key={`gx-${i}`}
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={padT + plotH}
                    stroke={isCenter ? '#2F6557' : '#15342C'}
                    strokeWidth={isCenter ? 1.3 : 1}
                    strokeDasharray={isCenter ? undefined : '2 3'}
                  />
                );
              })}
              {Array.from({ length: numDivY + 1 }).map((_, j) => {
                const y = padT + (j / numDivY) * plotH;
                const isCenter = j === numDivY / 2;
                return (
                  <line
                    key={`gy-${j}`}
                    x1={padL}
                    y1={y}
                    x2={padL + plotW}
                    y2={y}
                    stroke={isCenter ? '#2F6557' : '#15342C'}
                    strokeWidth={isCenter ? 1.3 : 1}
                    strokeDasharray={isCenter ? undefined : '2 3'}
                  />
                );
              })}

              {/* Center Sub-ticks */}
              {Array.from({ length: numDivX * 5 + 1 }).map((_, i) => {
                const x = padL + (i / (numDivX * 5)) * plotW;
                return (
                  <line
                    key={`tx-${i}`}
                    x1={x}
                    y1={midY - 3}
                    x2={x}
                    y2={midY + 3}
                    stroke="#2F6557"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Baseline markers for CH1 & CH2 */}
              {ch1Enabled && (
                <text
                  x={padL - 5}
                  y={midY - ch1OffsetDiv * pxPerDivY + 3}
                  textAnchor="end"
                  fontSize="9"
                  fontWeight="700"
                  fill="#34D399"
                  className="font-mono"
                >
                  1▸
                </text>
              )}
              {ch2Enabled && (
                <text
                  x={padL - 21}
                  y={midY - ch2OffsetDiv * pxPerDivY + 3}
                  textAnchor="end"
                  fontSize="9"
                  fontWeight="700"
                  fill="#FBBF24"
                  className="font-mono"
                >
                  2▸
                </text>
              )}

              {/* Channel 1 Waveform (Green Phosphor) */}
              {ch1Enabled && (
                <path
                  d={ch1Path}
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Channel 2 Waveform (Amber Phosphor) */}
              {ch2Enabled && (
                <path
                  d={ch2Path}
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Live Time Sweep Marker when trigger locked */}
              {triggerLock && (
                <>
                  <line
                    x1={sweepX}
                    y1={padT}
                    x2={sweepX}
                    y2={padT + plotH}
                    stroke="#94A3B8"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                  />
                  {ch1Enabled && (
                    <circle cx={sweepX} cy={sweepY1} r="4" fill="#34D399" stroke="#071713" strokeWidth="1.5" />
                  )}
                  {ch2Enabled && (
                    <circle cx={sweepX} cy={sweepY2} r="4" fill="#FBBF24" stroke="#071713" strokeWidth="1.5" />
                  )}
                </>
              )}

              {/* Interactive Measurement Crosshair Cursor */}
              <line
                x1={cursorX}
                y1={padT}
                x2={cursorX}
                y2={padT + plotH}
                stroke="#E2E8F0"
                strokeWidth="1.3"
                strokeDasharray="4 3"
              />
              <rect
                x={Math.min(padL + plotW - 64, Math.max(padL, cursorX - 30))}
                y={padT + 4}
                width="60"
                height="16"
                rx="3"
                fill="#115E4B"
              />
              <text
                x={Math.min(padL + plotW - 34, Math.max(padL + 30, cursorX))}
                y={padT + 15}
                textAnchor="middle"
                fontSize="9"
                fontWeight="600"
                fill="#FFFFFF"
                className="font-mono"
              >
                {cursorTimeMs.toFixed(1)} ms
              </text>

              {/* X Axis Time Labels */}
              {[0, 2, 4, 6, 8, 10].map((div) => (
                <text
                  key={`xl-${div}`}
                  x={padL + (div / numDivX) * plotW}
                  y={svgH - 8}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#8FB3A8"
                  className="font-mono"
                >
                  {unitSystem === 'scientific'
                    ? `${(div * msPerDiv * 1e-3).toFixed(4)}s`
                    : `${(div * msPerDiv).toFixed(msPerDiv < 1 ? 1 : 0)}ms`}
                </text>
              ))}
            </svg>
          </div>

          {/* Cursor & Signal Measurements Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] min-h-[76px] min-w-0 flex flex-col justify-between gap-1">
              <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] flex items-center gap-1 min-w-0">
                <Crosshair className="w-3 h-3 text-[#115E4B] dark:text-[#34D399] shrink-0" />
                <span className="break-words">Cursor CH1 ({ch1Source})</span>
              </span>
              <strong className="font-mono text-sm text-[#0F766E] dark:text-[#34D399] tabular-nums break-words leading-snug">
                {ch1ValAtCursor.toFixed(2)} V
              </strong>
            </div>

            <div className="p-2.5 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] min-h-[76px] min-w-0 flex flex-col justify-between gap-1">
              <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] flex items-center gap-1 min-w-0">
                <Crosshair className="w-3 h-3 text-[#B45309] dark:text-[#FBBF24] shrink-0" />
                <span className="break-words">Cursor CH2 (i)</span>
              </span>
              <strong className="font-mono text-sm text-[#B45309] dark:text-[#FBBF24] tabular-nums break-words leading-snug">
                {formatCurrent(ch2ValAtCursor, unitSystem)}
              </strong>
            </div>

            <div className="p-2.5 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] min-h-[76px] min-w-0 flex flex-col justify-between gap-1">
              <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block break-words">
                {lang === 'ro' ? 'Vârf-la-vârf (Uvv / Ivv)' : 'Peak-to-Peak'}
              </span>
              <strong className="font-mono text-xs text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words leading-snug">
                {(metrics.voltagePeak * 2).toFixed(1)}V · {formatCurrent(metrics.currentPeak * 2, unitSystem)}
              </strong>
            </div>

            <div className="p-2.5 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] min-h-[76px] min-w-0 flex flex-col justify-between gap-1">
              <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block break-words">
                {lang === 'ro' ? 'Defazaj Δφ (Δt)' : 'Phase Δφ'}
              </span>
              <strong className="font-mono text-xs text-[#0284C7] dark:text-[#38BDF8] tabular-nums break-words leading-snug">
                {metrics.phaseDeg >= 0 ? '+' : ''}
                {metrics.phaseDeg.toFixed(1)}° (
                {formatPeriod((Math.abs(metrics.phaseRad) / metrics.omega) * 1000, unitSystem)})
              </strong>
            </div>
          </div>
        </div>

        {/* Oscilloscope X & Y Scale Controls Panel */}
        <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-3.5 sm:p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-display font-bold text-[#14201C] dark:text-[#E8EFEA] pb-2 border-b border-[#E6ECE8] dark:border-[#243630]">
            <Sliders className="w-4 h-4 text-[#115E4B] dark:text-[#34D399]" />
            <span>
              {lang === 'ro' ? 'Ajustare scale axe X și Y' : 'X & Y Axis Scale Controls'}
            </span>
          </div>

          {/* TIMEBASE (X AXIS) */}
          <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#14201C] dark:text-[#E8EFEA] truncate">
                {lang === 'ro' ? 'Axa X · Baza de timp' : 'X Axis · Timebase'}
              </span>
              <span className="font-mono text-xs font-semibold text-[#115E4B] dark:text-[#34D399] whitespace-nowrap shrink-0">
                {formatTimebase(msPerDiv, unitSystem)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepOption(msPerDiv, TIMEBASE_OPTIONS_MS, -1, setMsPerDiv)}
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] hover:bg-[#EDF2EF] dark:hover:bg-[#22332D] text-[#14201C] dark:text-[#E8EFEA] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Micșorează scala X"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <select
                value={msPerDiv}
                onChange={(e) => {
                  soundEngine.playClick();
                  setMsPerDiv(parseFloat(e.target.value));
                }}
                className="min-w-0 flex-1 px-2.5 py-2 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] text-[#14201C] dark:text-[#E8EFEA] font-mono text-xs font-semibold cursor-pointer"
                aria-label="Scala axei X (ms/div)"
              >
                {TIMEBASE_OPTIONS_MS.map((v) => (
                  <option key={v} value={v}>
                    {v} ms / div ({v * 10} ms ecran)
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => stepOption(msPerDiv, TIMEBASE_OPTIONS_MS, 1, setMsPerDiv)}
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] hover:bg-[#EDF2EF] dark:hover:bg-[#22332D] text-[#14201C] dark:text-[#E8EFEA] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Mărește scala X"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#3C4E47] dark:text-[#C4D3CC]">
                <input
                  type="checkbox"
                  checked={triggerLock}
                  onChange={(e) => setTriggerLock(e.target.checked)}
                  className="accent-[#115E4B] w-4 h-4"
                />
                <span>{lang === 'ro' ? 'Trigger stabilizat pe u(t)' : 'Stabilized Trigger'}</span>
              </label>
            </div>
          </div>

          {/* CHANNEL 1 (Y1 AXIS - VOLTAGE) */}
          <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#D5E6DF] dark:border-[#23473C] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                <input
                  type="checkbox"
                  checked={ch1Enabled}
                  onChange={(e) => setCh1Enabled(e.target.checked)}
                  className="accent-[#0F766E] w-4 h-4 shrink-0"
                />
                <span className="text-xs font-bold text-[#0F766E] dark:text-[#34D399] break-words">
                  CH1 · {lang === 'ro' ? 'Tensiune (Axa Y1)' : 'Voltage (Y1)'}
                </span>
              </label>
              <span className="font-mono text-xs font-semibold text-[#0F766E] dark:text-[#34D399] whitespace-nowrap shrink-0">
                {ch1VPerDiv} V/div
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepOption(ch1VPerDiv, CH1_VDIV_OPTIONS, -1, setCh1VPerDiv)}
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] hover:bg-[#EDF2EF] dark:hover:bg-[#22332D] text-[#14201C] dark:text-[#E8EFEA] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Micșorează scala Y CH1"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <select
                value={ch1VPerDiv}
                onChange={(e) => {
                  soundEngine.playClick();
                  setCh1VPerDiv(parseFloat(e.target.value));
                }}
                className="flex-1 px-2.5 py-2 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] text-[#14201C] dark:text-[#E8EFEA] font-mono text-xs font-semibold cursor-pointer"
                aria-label="Scala Y canal 1"
              >
                {CH1_VDIV_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v} V / div
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => stepOption(ch1VPerDiv, CH1_VDIV_OPTIONS, 1, setCh1VPerDiv)}
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] hover:bg-[#EDF2EF] dark:hover:bg-[#22332D] text-[#14201C] dark:text-[#E8EFEA] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Mărește scala Y CH1"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className="text-[11px] text-[#4C5E57] dark:text-[#98ABA3] space-y-1">
                <span>{lang === 'ro' ? 'Semnal CH1' : 'CH1 Signal'}</span>
                <select
                  value={ch1Source}
                  onChange={(e) => setCh1Source(e.target.value as 'u' | 'uR' | 'uL' | 'uC')}
                  className="w-full px-2 py-1.5 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] text-[#14201C] dark:text-[#E8EFEA] font-mono text-xs font-semibold"
                >
                  <option value="u">u(t) Sursă</option>
                  <option value="uR">uR(t) Rezistor</option>
                  <option value="uL">uL(t) Bobină</option>
                  <option value="uC">uC(t) Condensator</option>
                </select>
              </label>

              <label className="text-[11px] text-[#4C5E57] dark:text-[#98ABA3] space-y-1">
                <span className="flex justify-between">
                  <span>{lang === 'ro' ? 'Poziție Y1' : 'Y1 Offset'}</span>
                  <span className="font-mono">{ch1OffsetDiv.toFixed(1)} div</span>
                </span>
                <input
                  type="range"
                  min={-3}
                  max={3}
                  step={0.5}
                  value={ch1OffsetDiv}
                  onChange={(e) => setCh1OffsetDiv(parseFloat(e.target.value))}
                  className="praxis-slider w-full"
                />
              </label>
            </div>
          </div>

          {/* CHANNEL 2 (Y2 AXIS - CURRENT) */}
          <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#F2DFB8] dark:border-[#523F1A] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                <input
                  type="checkbox"
                  checked={ch2Enabled}
                  onChange={(e) => setCh2Enabled(e.target.checked)}
                  className="accent-[#D97706] w-4 h-4 shrink-0"
                />
                <span className="text-xs font-bold text-[#B45309] dark:text-[#FBBF24] break-words">
                  CH2 · {lang === 'ro' ? 'Curent i(t) (Axa Y2)' : 'Current i(t) (Y2)'}
                </span>
              </label>
              <span className="font-mono text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] whitespace-nowrap shrink-0">
                {formatScaleA(ch2APerDiv, unitSystem)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepOption(ch2APerDiv, CH2_ADIV_OPTIONS, -1, setCh2APerDiv)}
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] hover:bg-[#EDF2EF] dark:hover:bg-[#22332D] text-[#14201C] dark:text-[#E8EFEA] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Micșorează scala Y CH2"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <select
                value={ch2APerDiv}
                onChange={(e) => {
                  soundEngine.playClick();
                  setCh2APerDiv(parseFloat(e.target.value));
                }}
                className="flex-1 px-2.5 py-2 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] text-[#14201C] dark:text-[#E8EFEA] font-mono text-xs font-semibold cursor-pointer"
                aria-label="Scala Y canal 2"
              >
                {CH2_ADIV_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {formatScaleA(v, unitSystem)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => stepOption(ch2APerDiv, CH2_ADIV_OPTIONS, 1, setCh2APerDiv)}
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] hover:bg-[#EDF2EF] dark:hover:bg-[#22332D] text-[#14201C] dark:text-[#E8EFEA] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Mărește scala Y CH2"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 items-center">
              <label className="inline-flex items-center gap-2 text-xs text-[#4C5E57] dark:text-[#B3C4BC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ch2Inverted}
                  onChange={(e) => setCh2Inverted(e.target.checked)}
                  className="accent-[#D97706] w-4 h-4"
                />
                <span>{lang === 'ro' ? 'Inversează CH2' : 'Invert CH2'}</span>
              </label>

              <label className="text-[11px] text-[#4C5E57] dark:text-[#98ABA3] space-y-1">
                <span className="flex justify-between">
                  <span>{lang === 'ro' ? 'Poziție Y2' : 'Y2 Offset'}</span>
                  <span className="font-mono">{ch2OffsetDiv.toFixed(1)} div</span>
                </span>
                <input
                  type="range"
                  min={-3}
                  max={3}
                  step={0.5}
                  value={ch2OffsetDiv}
                  onChange={(e) => setCh2OffsetDiv(parseFloat(e.target.value))}
                  className="praxis-slider w-full"
                />
              </label>
            </div>
          </div>

          {/* Cursor Position Slider for Touch Accessibility */}
          <div className="pt-1 space-y-1">
            <div className="flex justify-between text-[11px] text-[#5A6C65] dark:text-[#98ABA3]">
              <span>{lang === 'ro' ? 'Poziție cursor timp' : 'Time cursor position'}</span>
              <span className="font-mono">{cursorTimeMs.toFixed(2)} ms</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={cursorRatio}
              onChange={(e) => setCursorRatio(parseFloat(e.target.value))}
              className="praxis-slider w-full"
              aria-label="Poziție cursor timp osciloscop"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
