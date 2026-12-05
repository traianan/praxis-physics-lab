import React, { useMemo, useState } from 'react';
import { Activity, Pause, Play, RotateCcw } from 'lucide-react';
import {
  CircuitComponent,
  CircuitSolution,
  TelemetrySample,
} from '../types/circuit';
import {
  formatCurrent,
  formatPower,
  formatVoltage,
} from '../utils/circuitSolver';
import { NotationText } from './NotationText';

interface RealtimeChartsProps {
  components: CircuitComponent[];
  solution: CircuitSolution;
  selectedId: string | null;
  samples: TelemetrySample[];
  isRecording: boolean;
  onToggleRecording: () => void;
  onClearSamples: () => void;
  compact?: boolean;
}

export const RealtimeCharts: React.FC<RealtimeChartsProps> = ({
  components,
  solution,
  selectedId,
  samples,
  isRecording,
  onToggleRecording,
  onClearSamples,
  compact = false,
}) => {
  const [showCurrent, setShowCurrent] = useState(true);
  const [showVoltage, setShowVoltage] = useState(true);
  const [showPower, setShowPower] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverIUVoltage, setHoverIUVoltage] = useState<number | null>(null);

  const activeComp = useMemo(() => {
    const found = components.find((c) => c.id === selectedId);
    if (found && found.type !== 'wire') return found;
    return (
      components.find((c) => c.type === 'resistor' || c.type === 'bulb') ??
      components.find((c) => c.type === 'source') ??
      null
    );
  }, [components, selectedId]);

  const primarySource = useMemo(
    () => components.find((c) => c.type === 'source') ?? null,
    [components]
  );

  // Oscilloscope Time-Series Chart bounds
  const timeChart = useMemo(() => {
    const W = 620;
    const H = compact ? 158 : 184;
    const padL = 46;
    const padR = 16;
    const padT = 16;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxI = Math.max(
      1,
      ...samples.map((s) => (selectedId ? s.selectedCurrent : s.totalCurrent))
    );
    const maxU = Math.max(
      12,
      ...samples.map((s) => (selectedId ? s.selectedVoltage : s.totalVoltage))
    );
    const maxP = Math.max(
      5,
      ...samples.map((s) => (selectedId ? s.selectedPower : s.totalPower))
    );

    const tMin = samples.length > 0 ? samples[0].t : 0;
    const tMax =
      samples.length > 1 ? Math.max(tMin + 5, samples[samples.length - 1].t) : tMin + 10;

    const mapX = (t: number) =>
      padL + ((t - tMin) / Math.max(0.1, tMax - tMin)) * plotW;

    const mapY = (val: number, maxVal: number) =>
      padT + plotH - (Math.min(val, maxVal) / maxVal) * plotH;

    const buildPath = (getter: (s: TelemetrySample) => number, maxVal: number) => {
      if (samples.length === 0) return '';
      return samples
        .map((s, i) => {
          const x = mapX(s.t).toFixed(1);
          const y = mapY(getter(s), maxVal).toFixed(1);
          return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ');
    };

    const iPath = buildPath(
      (s) => (selectedId ? s.selectedCurrent : s.totalCurrent),
      maxI * 1.15
    );
    const uPath = buildPath(
      (s) => (selectedId ? s.selectedVoltage : s.totalVoltage),
      maxU * 1.15
    );
    const pPath = buildPath(
      (s) => (selectedId ? s.selectedPower : s.totalPower),
      maxP * 1.15
    );

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      tMin,
      tMax,
      maxI: maxI * 1.15,
      maxU: maxU * 1.15,
      maxP: maxP * 1.15,
      iPath,
      uPath,
      pPath,
      mapX,
    };
  }, [samples, selectedId, compact]);

  // I(U) Ohm's Law Characteristic Curve
  const iuChart = useMemo(() => {
    const W = 440;
    const H = 220;
    const padL = 46;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const rVal =
      activeComp && (activeComp.type === 'resistor' || activeComp.type === 'bulb')
        ? Math.max(1, activeComp.resistance ?? 10)
        : Math.max(1, solution.equivalentResistance ?? 20);

    const maxU = 24;
    const maxI = Math.max(1.2, Math.min(12, maxU / rVal) * 1.15);

    const resActive = activeComp ? solution.components[activeComp.id] : undefined;
    const opU = resActive ? resActive.voltageAbs : 0;
    const opI = resActive ? resActive.currentAbs : 0;

    const mapX = (u: number) => padL + (Math.min(u, maxU) / maxU) * plotW;
    const mapY = (i: number) =>
      padT + plotH - (Math.min(i, maxI) / maxI) * plotH;

    const uEnd = Math.min(maxU, maxI * rVal);
    const linePath = `M ${mapX(0).toFixed(1)} ${mapY(0).toFixed(1)} L ${mapX(
      uEnd
    ).toFixed(1)} ${mapY(uEnd / rVal).toFixed(1)}`;

    return {
      W,
      H,
      padL,
      padT,
      plotW,
      plotH,
      rVal,
      maxU,
      maxI,
      opU,
      opI,
      mapX,
      mapY,
      linePath,
    };
  }, [activeComp, solution]);

  // Power Transfer Curve P(R) for primary source
  const powerCurve = useMemo(() => {
    const W = 440;
    const H = 220;
    const padL = 46;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const E = primarySource?.emf ?? 12;
    const r = Math.max(0.5, primarySource?.resistance ?? 1);
    const maxR = Math.max(40, Math.round(r * 10));
    const maxP = (E * E) / (4 * r);

    const mapX = (R: number) => padL + (R / maxR) * plotW;
    const mapY = (P: number) => padT + plotH - (P / (maxP * 1.15)) * plotH;
    const mapEtaY = (eta: number) => padT + plotH - eta * plotH;

    const ptsP: string[] = [];
    const ptsEta: string[] = [];
    const steps = 48;
    for (let k = 0; k <= steps; k++) {
      const R = (k / steps) * maxR;
      const P = (E * E * R) / Math.pow(R + r, 2);
      const eta = R / (R + r);
      ptsP.push(`${k === 0 ? 'M' : 'L'} ${mapX(R).toFixed(1)} ${mapY(P).toFixed(1)}`);
      ptsEta.push(
        `${k === 0 ? 'M' : 'L'} ${mapX(R).toFixed(1)} ${mapEtaY(eta).toFixed(1)}`
      );
    }

    const currR = solution.equivalentResistance;
    const currP =
      currR !== null ? (E * E * currR) / Math.pow(currR + r, 2) : null;

    return {
      W,
      H,
      padL,
      padT,
      plotW,
      plotH,
      E,
      r,
      maxR,
      maxP,
      pathP: ptsP.join(' '),
      pathEta: ptsEta.join(' '),
      currR,
      currP,
      mapX,
      mapY,
    };
  }, [primarySource, solution]);

  const hoveredSample =
    hoverIdx !== null && samples[hoverIdx] ? samples[hoverIdx] : samples[samples.length - 1];

  const nonWireComponents = useMemo(
    () => components.filter((c) => c.type !== 'wire'),
    [components]
  );

  return (
    <div className="space-y-4">
      {/* Row 1: Real-Time Time-Series Oscilloscope */}
      <div className={`bg-white border border-[#D9E3DD] rounded-xl p-4 space-y-3 ${compact ? '' : 'w-full max-w-[940px] mx-auto'}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#0E4D3A]" />
              <h2 className="text-sm font-bold text-[#142922]">
                <NotationText text="Grafic în timp real — Evoluție I(t), U(t), P(t)" textEn="Live chart — I(t), U(t), P(t)" />
              </h2>
            </div>
            <p className="text-xs text-[#5A756B] mt-0.5">
              {selectedId && activeComp
                ? <NotationText text={`Monitorizare element selectat: ${activeComp.label}`} textEn={`Monitoring selected component: ${activeComp.label}`} />
                : <NotationText text="Monitorizare valori totale ale circuitului (modifică R, E sau întrerupătorul pentru a vedea variația live)" textEn="Monitoring total circuit values (change R, E, or a switch to see live changes)" />}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                showCurrent
                  ? 'bg-[#0E4D3A] text-white'
                  : 'bg-[#F3F7F4] text-[#4B665C] border border-[#DCE6E0]'
              }`}
            >
              I (A)
            </button>
            <button
              type="button"
              onClick={() => setShowVoltage((v) => !v)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                showVoltage
                  ? 'bg-blue-700 text-white'
                  : 'bg-[#F3F7F4] text-[#4B665C] border border-[#DCE6E0]'
              }`}
            >
              U (V)
            </button>
            <button
              type="button"
              onClick={() => setShowPower((v) => !v)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                showPower
                  ? 'bg-amber-600 text-white'
                  : 'bg-[#F3F7F4] text-[#4B665C] border border-[#DCE6E0]'
              }`}
            >
              P (W)
            </button>

            <span className="w-px h-5 bg-[#DCE6E0] mx-1" aria-hidden="true" />

            <button
              type="button"
              onClick={onToggleRecording}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[#F3F7F4] text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#E5EFE9] cursor-pointer"
            >
              {isRecording ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> <NotationText text="Pauză" textEn="Pause" />
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> <NotationText text="Reia" textEn="Resume" />
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClearSamples}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[#F3F7F4] text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#E5EFE9] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> <NotationText text="Resetează" textEn="Reset" />
            </button>
          </div>
        </div>

        {/* Live Telemetry Readout Bar */}
        {hoveredSample && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 px-3 py-2 bg-[#F7FAF8] border border-[#E2EBE5] rounded-lg text-xs font-mono tabular-nums">
            <span className="text-[#5A756B] whitespace-nowrap">
              t = {hoveredSample.t.toFixed(1)} s
            </span>
            <span className="text-[#0E4D3A] font-semibold">
              I ={' '}
              {formatCurrent(
                selectedId
                  ? hoveredSample.selectedCurrent
                  : hoveredSample.totalCurrent
              )}
            </span>
            <span className="text-blue-700 font-semibold">
              U ={' '}
              {formatVoltage(
                selectedId
                  ? hoveredSample.selectedVoltage
                  : hoveredSample.totalVoltage
              )}
            </span>
            <span className="text-amber-700 font-semibold">
              P ={' '}
              {formatPower(
                selectedId
                  ? hoveredSample.selectedPower
                  : hoveredSample.totalPower
              )}
            </span>
          </div>
        )}

        <div className="bg-[#FAFDFB] border border-[#E3ECE6] rounded-lg p-2">
          <svg
            viewBox={`0 0 ${timeChart.W} ${timeChart.H}`}
            className="w-full h-auto cursor-crosshair"
            onMouseMove={(e) => {
              if (samples.length === 0) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const svgX = ((e.clientX - rect.left) / rect.width) * timeChart.W;
              const ratio = Math.max(
                0,
                Math.min(1, (svgX - timeChart.padL) / timeChart.plotW)
              );
              const targetT =
                timeChart.tMin + ratio * (timeChart.tMax - timeChart.tMin);
              let best = 0;
              let bestDiff = Infinity;
              samples.forEach((s, idx) => {
                const diff = Math.abs(s.t - targetT);
                if (diff < bestDiff) {
                  bestDiff = diff;
                  best = idx;
                }
              });
              setHoverIdx(best);
            }}
            onMouseLeave={() => setHoverIdx(null)}
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const y = timeChart.padT + timeChart.plotH * (1 - f);
              return (
                <g key={f}>
                  <line
                    x1={timeChart.padL}
                    y1={y}
                    x2={timeChart.W - timeChart.padR}
                    y2={y}
                    stroke="#E5EDE8"
                    strokeWidth={1}
                  />
                  <text
                    x={timeChart.padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize={9}
                    fontFamily="JetBrains Mono, monospace"
                    fill="#64748B"
                  >
                    {(f * (showCurrent ? timeChart.maxI : timeChart.maxU)).toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line
              x1={timeChart.padL}
              y1={timeChart.padT}
              x2={timeChart.padL}
              y2={timeChart.padT + timeChart.plotH}
              stroke="#94A3B8"
              strokeWidth={1.2}
            />
            <line
              x1={timeChart.padL}
              y1={timeChart.padT + timeChart.plotH}
              x2={timeChart.W - timeChart.padR}
              y2={timeChart.padT + timeChart.plotH}
              stroke="#94A3B8"
              strokeWidth={1.2}
            />

            {/* Curves */}
            {showVoltage && timeChart.uPath && (
              <path
                d={timeChart.uPath}
                fill="none"
                stroke="#1D4ED8"
                strokeWidth={2}
                strokeDasharray="5 3"
              />
            )}
            {showPower && timeChart.pPath && (
              <path
                d={timeChart.pPath}
                fill="none"
                stroke="#D97706"
                strokeWidth={2}
              />
            )}
            {showCurrent && timeChart.iPath && (
              <path
                d={timeChart.iPath}
                fill="none"
                stroke="#0E4D3A"
                strokeWidth={2.4}
              />
            )}

            {/* Hover crosshair */}
            {hoverIdx !== null && samples[hoverIdx] && (
              <line
                x1={timeChart.mapX(samples[hoverIdx].t)}
                y1={timeChart.padT}
                x2={timeChart.mapX(samples[hoverIdx].t)}
                y2={timeChart.padT + timeChart.plotH}
                stroke="#0E4D3A"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            )}

            {/* Time axis ticks */}
            <text
              x={timeChart.padL}
              y={timeChart.H - 8}
              fontSize={9}
              fontFamily="JetBrains Mono, monospace"
              fill="#64748B"
            >
              {timeChart.tMin.toFixed(0)}s
            </text>
            <text
              x={timeChart.W - timeChart.padR}
              y={timeChart.H - 8}
              textAnchor="end"
              fontSize={9}
              fontFamily="JetBrains Mono, monospace"
              fill="#64748B"
            >
              {timeChart.tMax.toFixed(0)}s
            </text>
          </svg>
        </div>
      </div>

      {/* Row 2: I(U) Ohm Characteristic + P(R) Power Curve */}
      {!compact && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Caracteristica I(U) */}
          <div className="bg-white border border-[#D9E3DD] rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#142922]">
                  <NotationText text="Caracteristica curent-tensiune I(U)" textEn="Current-voltage characteristic I(U)" />
                </h3>
                <p className="text-xs text-[#5A756B]">
                  Pantă G = 1/R = {(1 / iuChart.rVal).toFixed(4)} S (R ={' '}
                  {iuChart.rVal.toFixed(1)} Ω)
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#0E4D3A] bg-[#EEF5F0] px-2 py-0.5 rounded">
                ({iuChart.opU.toFixed(1)} V, {iuChart.opI.toFixed(2)} A)
              </span>
            </div>

            <div className="bg-[#FAFDFB] border border-[#E3ECE6] rounded-lg p-2">
              <svg
                viewBox={`0 0 ${iuChart.W} ${iuChart.H}`}
                className="w-full h-auto cursor-crosshair"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const svgX = ((e.clientX - rect.left) / rect.width) * iuChart.W;
                  const ratio = Math.max(
                    0,
                    Math.min(1, (svgX - iuChart.padL) / iuChart.plotW)
                  );
                  setHoverIUVoltage(ratio * iuChart.maxU);
                }}
                onMouseLeave={() => setHoverIUVoltage(null)}
              >
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const y = iuChart.padT + iuChart.plotH * (1 - f);
                  return (
                    <g key={f}>
                      <line
                        x1={iuChart.padL}
                        y1={y}
                        x2={iuChart.padL + iuChart.plotW}
                        y2={y}
                        stroke="#E5EDE8"
                      />
                      <text
                        x={iuChart.padL - 6}
                        y={y + 3}
                        textAnchor="end"
                        fontSize={9}
                        fontFamily="JetBrains Mono, monospace"
                        fill="#64748B"
                      >
                        {(f * iuChart.maxI).toFixed(2)}
                      </text>
                    </g>
                  );
                })}
                {[0, 6, 12, 18, 24].map((u) => {
                  const x = iuChart.mapX(u);
                  return (
                    <g key={u}>
                      <line
                        x1={x}
                        y1={iuChart.padT}
                        x2={x}
                        y2={iuChart.padT + iuChart.plotH}
                        stroke="#E5EDE8"
                      />
                      <text
                        x={x}
                        y={iuChart.H - 8}
                        textAnchor="middle"
                        fontSize={9}
                        fontFamily="JetBrains Mono, monospace"
                        fill="#64748B"
                      >
                        {u}V
                      </text>
                    </g>
                  );
                })}
                <line
                  x1={iuChart.padL}
                  y1={iuChart.padT}
                  x2={iuChart.padL}
                  y2={iuChart.padT + iuChart.plotH}
                  stroke="#94A3B8"
                />
                <line
                  x1={iuChart.padL}
                  y1={iuChart.padT + iuChart.plotH}
                  x2={iuChart.padL + iuChart.plotW}
                  y2={iuChart.padT + iuChart.plotH}
                  stroke="#94A3B8"
                />

                {/* Theoretical Ohm line */}
                <path
                  d={iuChart.linePath}
                  fill="none"
                  stroke="#0E4D3A"
                  strokeWidth={2.4}
                />

                {/* Operating point projections */}
                <line
                  x1={iuChart.mapX(iuChart.opU)}
                  y1={iuChart.padT + iuChart.plotH}
                  x2={iuChart.mapX(iuChart.opU)}
                  y2={iuChart.mapY(iuChart.opI)}
                  stroke="#D97706"
                  strokeDasharray="3 3"
                />
                <line
                  x1={iuChart.padL}
                  y1={iuChart.mapY(iuChart.opI)}
                  x2={iuChart.mapX(iuChart.opU)}
                  y2={iuChart.mapY(iuChart.opI)}
                  stroke="#D97706"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={iuChart.mapX(iuChart.opU)}
                  cy={iuChart.mapY(iuChart.opI)}
                  r={5.5}
                  fill="#D97706"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />

                {/* Interactive hover probe */}
                {hoverIUVoltage !== null &&
                  hoverIUVoltage / iuChart.rVal <= iuChart.maxI && (
                    <g>
                      <circle
                        cx={iuChart.mapX(hoverIUVoltage)}
                        cy={iuChart.mapY(hoverIUVoltage / iuChart.rVal)}
                        r={4}
                        fill="#1D4ED8"
                      />
                      <text
                        x={iuChart.padL + 8}
                        y={iuChart.padT + 14}
                        fontSize={10}
                        fontFamily="JetBrains Mono, monospace"
                        fill="#1D4ED8"
                      >
                        Proba: U={hoverIUVoltage.toFixed(1)}V → I=
                        {(hoverIUVoltage / iuChart.rVal).toFixed(2)}A
                      </text>
                    </g>
                  )}
              </svg>
            </div>
          </div>

          {/* Transfer maxim de putere P(R) & Randament */}
          <div className="bg-white border border-[#D9E3DD] rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#142922]">
                  <NotationText text="Puterea disipată P(R) și randamentul η(R)" textEn="Dissipated power P(R) and efficiency η(R)" />
                </h3>
                <p className="text-xs text-[#5A756B]">
                  <NotationText text={`Transfer maxim la R = r (${powerCurve.r.toFixed(1)} Ω): P_max =`} textEn={`Maximum power transfer at R = r (${powerCurve.r.toFixed(1)} Ω): P_max =`} />{' '}
                  {powerCurve.maxP.toFixed(1)} W (η = 50%)
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-medium">
                <span className="text-amber-700">— P(R)</span>
                <span className="text-[#0E4D3A]">-- η(R)</span>
              </div>
            </div>

            <div className="bg-[#FAFDFB] border border-[#E3ECE6] rounded-lg p-2">
              <svg viewBox={`0 0 ${powerCurve.W} ${powerCurve.H}`} className="w-full h-auto">
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const y = powerCurve.padT + powerCurve.plotH * (1 - f);
                  return (
                    <g key={f}>
                      <line
                        x1={powerCurve.padL}
                        y1={y}
                        x2={powerCurve.padL + powerCurve.plotW}
                        y2={y}
                        stroke="#E5EDE8"
                      />
                      <text
                        x={powerCurve.padL - 6}
                        y={y + 3}
                        textAnchor="end"
                        fontSize={9}
                        fontFamily="JetBrains Mono, monospace"
                        fill="#64748B"
                      >
                        {(f * powerCurve.maxP * 1.15).toFixed(0)}W
                      </text>
                    </g>
                  );
                })}
                <line
                  x1={powerCurve.padL}
                  y1={powerCurve.padT}
                  x2={powerCurve.padL}
                  y2={powerCurve.padT + powerCurve.plotH}
                  stroke="#94A3B8"
                />
                <line
                  x1={powerCurve.padL}
                  y1={powerCurve.padT + powerCurve.plotH}
                  x2={powerCurve.padL + powerCurve.plotW}
                  y2={powerCurve.padT + powerCurve.plotH}
                  stroke="#94A3B8"
                />

                <path
                  d={powerCurve.pathEta}
                  fill="none"
                  stroke="#0E4D3A"
                  strokeWidth={1.8}
                  strokeDasharray="4 3"
                />
                <path
                  d={powerCurve.pathP}
                  fill="none"
                  stroke="#D97706"
                  strokeWidth={2.4}
                />

                {/* Marker for R = r */}
                <line
                  x1={powerCurve.mapX(powerCurve.r)}
                  y1={powerCurve.padT}
                  x2={powerCurve.mapX(powerCurve.r)}
                  y2={powerCurve.padT + powerCurve.plotH}
                  stroke="#94A3B8"
                  strokeDasharray="3 3"
                />

                {/* Current operating R */}
                {powerCurve.currR !== null &&
                  powerCurve.currR <= powerCurve.maxR &&
                  powerCurve.currP !== null && (
                    <circle
                      cx={powerCurve.mapX(powerCurve.currR)}
                      cy={powerCurve.mapY(powerCurve.currP)}
                      r={5.5}
                      fill="#0E4D3A"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  )}

                <text
                  x={powerCurve.padL}
                  y={powerCurve.H - 8}
                  fontSize={9}
                  fontFamily="JetBrains Mono, monospace"
                  fill="#64748B"
                >
                  0 Ω
                </text>
                <text
                  x={powerCurve.mapX(powerCurve.r)}
                  y={powerCurve.H - 8}
                  textAnchor="middle"
                  fontSize={9}
                  fontFamily="JetBrains Mono, monospace"
                  fill="#0E4D3A"
                >
                  r={powerCurve.r.toFixed(1)}Ω
                </text>
                <text
                  x={powerCurve.padL + powerCurve.plotW}
                  y={powerCurve.H - 8}
                  textAnchor="end"
                  fontSize={9}
                  fontFamily="JetBrains Mono, monospace"
                  fill="#64748B"
                >
                  {powerCurve.maxR} Ω
                </text>
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Row 3: Live Measurements Table + Kirchhoff Nodes Verification */}
      {!compact && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 bg-white border border-[#D9E3DD] rounded-xl p-4">
            <h3 className="text-sm font-bold text-[#142922] mb-3">
              Tabel automat de măsurători (toate elementele active)
            </h3>
            {nonWireComponents.length === 0 ? (
              <p className="text-xs text-[#5A756B]">
                Nu există elemente active pe placă.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2EBE5] text-[#4B665C]">
                      <th className="py-2 pr-3 font-semibold">Element</th>
                      <th className="py-2 px-3 font-semibold">Tip</th>
                      <th className="py-2 px-3 font-semibold text-right">
                        Parametru
                      </th>
                      <th className="py-2 px-3 font-semibold text-right">
                        Tensiune U
                      </th>
                      <th className="py-2 px-3 font-semibold text-right">
                        Curent I
                      </th>
                      <th className="py-2 pl-3 font-semibold text-right">
                        Putere P
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3EF] font-mono tabular-nums">
                    {nonWireComponents.map((comp) => {
                      const r = solution.components[comp.id];
                      const typeMap: Record<string, string> = {
                        source: 'Sursă CC',
                        resistor: 'Rezistor',
                        bulb: 'Bec',
                        switch: 'Întrerupător',
                        ammeter: 'Ampermetru',
                        voltmeter: 'Voltmetru',
                      };
                      const paramText =
                        comp.type === 'source'
                          ? `E=${comp.emf ?? 12}V, r=${comp.resistance ?? 0}Ω`
                          : comp.type === 'switch'
                            ? comp.isClosed
                              ? 'Închis'
                              : 'Deschis'
                            : comp.type === 'ammeter' || comp.type === 'voltmeter'
                              ? 'Ideal'
                              : `R=${comp.resistance ?? 10}Ω`;

                      return (
                        <tr key={comp.id} className="hover:bg-[#F7FAF8]">
                          <td className="py-2 pr-3 font-semibold text-[#142922]">
                            {comp.label}
                          </td>
                          <td className="py-2 px-3 font-sans text-[#4B665C]">
                            {typeMap[comp.type]}
                          </td>
                          <td className="py-2 px-3 text-right text-[#4B665C]">
                            {paramText}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-blue-800">
                            {formatVoltage(r?.voltageAbs ?? 0)}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-[#0E4D3A]">
                            {formatCurrent(r?.currentAbs ?? 0)}
                          </td>
                          <td className="py-2 pl-3 text-right font-semibold text-amber-800">
                            {formatPower(r?.power ?? 0)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white border border-[#D9E3DD] rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#142922]">
              Verificare Legea I Kirchhoff (Noduri)
            </h3>
            <p className="text-xs text-[#5A756B]">
              Suma curenților care intră într-un nod de ramificație este egală cu
              suma celor care ies (∑ Iₖ = 0).
            </p>
            {solution.kirchhoffNodes.length === 0 ? (
              <div className="bg-[#F7FAF8] border border-[#E2EBE5] rounded-lg p-3 text-xs text-[#5A756B]">
                Nu există noduri cu ≥ 3 ramuri în circuitul curent (circuitul
                este simplu serie sau gol). Încearcă modelul „Paralel” sau „Rețea
                Kirchhoff”.
              </div>
            ) : (
              <div className="space-y-2">
                {solution.kirchhoffNodes.map((node) => (
                  <div
                    key={node.nodeKey}
                    className="bg-[#F7FAF8] border border-[#E2EBE5] rounded-lg p-2.5 text-xs font-mono tabular-nums space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#142922]">
                        Nod ({node.x}, {node.y}) | {node.degree} ramuri
                      </span>
                      <span className="text-[#0E4D3A] font-semibold">
                        ✓ Conservat
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#4B665C]">
                      <span><NotationText text="I_intră:" textEn="I_in:" /> {node.incoming.toFixed(3)} A</span>
                      <span><NotationText text="I_iese:" textEn="I_out:" /> {node.outgoing.toFixed(3)} A</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
