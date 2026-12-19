import React, { useMemo, useState } from 'react';
import { LineChart, Target } from 'lucide-react';
import { ComputedMetrics, Language, SimulationParams, UnitSystem } from '../types/circuit';
import { computeCircuitMetrics, formatCurrent, formatOhm } from '../utils/physics';
import { soundEngine } from '../utils/sound';

interface FrequencyResponsePanelProps {
  params: SimulationParams;
  metrics: ComputedMetrics;
  lang: Language;
  boardMode?: boolean;
  unitSystem?: UnitSystem;
  onChangeFrequency: (freqHz: number) => void;
}

export const FrequencyResponsePanel: React.FC<FrequencyResponsePanelProps> = ({
  params,
  metrics,
  lang,
  boardMode = false,
  unitSystem = 'standard',
  onChangeFrequency,
}) => {
  const [showImpedanceOverlay, setShowImpedanceOverlay] = useState<boolean>(true);
  const [usePeakAmplitude, setUsePeakAmplitude] = useState<boolean>(true);
  const [hoverFreq, setHoverFreq] = useState<number | null>(null);

  const hasResonance =
    params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const isParallel = params.topology === 'rlc-parallel';

  // Choose frequency sweep domain so resonance ν₀ and current ν are both clearly visible
  const minFreq = 5;
  const maxFreq = useMemo(() => {
    const anchor = hasResonance
      ? Math.max(metrics.resonanceFreqHz * 2.2, params.frequencyHz * 1.25)
      : Math.max(300, params.frequencyHz * 1.4);
    return Math.min(800, Math.max(200, Math.ceil(anchor / 25) * 25));
  }, [hasResonance, metrics.resonanceFreqHz, params.frequencyHz]);

  const sweepData = useMemo(() => {
    const steps = 160;
    const pts: Array<{
      freqHz: number;
      iPeak: number;
      iRms: number;
      impedance: number;
    }> = [];

    for (let k = 0; k <= steps; k++) {
      const f = minFreq + ((maxFreq - minFreq) * k) / steps;
      const m = computeCircuitMetrics({
        ...params,
        frequencyHz: f,
        isOpenCircuit: false,
      });
      pts.push({
        freqHz: f,
        iPeak: m.currentPeak,
        iRms: m.currentRms,
        impedance: m.impedance,
      });
    }
    return pts;
  }, [params, minFreq, maxFreq]);

  const svgW = 620;
  const svgH = 250;
  const padL = 56;
  const padR = 54;
  const padT = 22;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const getVal = (pt: { iPeak: number; iRms: number }) =>
    usePeakAmplitude ? pt.iPeak : pt.iRms;

  const maxY = Math.max(
    0.01,
    ...sweepData.map(getVal),
    hasResonance ? (usePeakAmplitude ? (params.voltageRms * Math.SQRT2) / params.resistanceOhm : params.voltageRms / params.resistanceOhm) : 0
  ) * 1.12;

  const maxZ = Math.max(
    10,
    ...sweepData.map((p) => (Number.isFinite(p.impedance) ? p.impedance : 0))
  ) * 1.1;

  const freqToX = (f: number) =>
    padL + ((Math.min(maxFreq, Math.max(minFreq, f)) - minFreq) / (maxFreq - minFreq)) * plotW;

  const iToY = (amp: number) =>
    padT + plotH - (Math.min(maxY, Math.max(0, amp)) / maxY) * plotH;

  const zToY = (z: number) =>
    padT + plotH - (Math.min(maxZ, Math.max(0, z)) / maxZ) * plotH;

  const currentPath = sweepData
    .map((pt, idx) => {
      const x = freqToX(pt.freqHz);
      const y = iToY(getVal(pt));
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPath = `${currentPath} L${freqToX(maxFreq).toFixed(1)},${(padT + plotH).toFixed(
    1
  )} L${freqToX(minFreq).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const impedancePath = sweepData
    .map((pt, idx) => {
      const x = freqToX(pt.freqHz);
      const y = zToY(pt.impedance);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  // Resonance point metrics
  const resMetrics = useMemo(
    () =>
      computeCircuitMetrics({
        ...params,
        frequencyHz: metrics.resonanceFreqHz,
        isOpenCircuit: false,
      }),
    [params, metrics.resonanceFreqHz]
  );

  const resAmp = usePeakAmplitude ? resMetrics.currentPeak : resMetrics.currentRms;
  const resInWindow =
    hasResonance &&
    metrics.resonanceFreqHz >= minFreq &&
    metrics.resonanceFreqHz <= maxFreq;
  const resX = freqToX(metrics.resonanceFreqHz);
  const resY = iToY(resAmp);

  // Series bandwidth (-3 dB: I >= I_rez / sqrt(2))
  const bandwidthHz =
    params.topology === 'rlc-series' && (metrics.qualityFactor ?? 0) > 0
      ? metrics.resonanceFreqHz / metrics.qualityFactor
      : 0;
  const f1 = Math.max(minFreq, metrics.resonanceFreqHz - bandwidthHz / 2);
  const f2 = Math.min(maxFreq, metrics.resonanceFreqHz + bandwidthHz / 2);

  // Active operating point
  const curAmp = params.isOpenCircuit
    ? 0
    : usePeakAmplitude
    ? metrics.currentPeak
    : metrics.currentRms;
  const curX = freqToX(params.frequencyHz);
  const curY = iToY(curAmp);

  // Hover inspection metrics
  const inspectedFreq = hoverFreq ?? params.frequencyHz;
  const inspectedMetrics = useMemo(
    () =>
      computeCircuitMetrics({
        ...params,
        frequencyHz: inspectedFreq,
        isOpenCircuit: false,
      }),
    [params, inspectedFreq]
  );

  const handlePointerToFreq = (
    e: React.MouseEvent<SVGSVGElement> | React.TouchEvent<SVGSVGElement>,
    applyChange: boolean
  ) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const clientX =
      'touches' in e && e.touches.length > 0
        ? e.touches[0].clientX
        : 'clientX' in e
        ? e.clientX
        : rect.left;
    const svgX = ((clientX - rect.left) / rect.width) * svgW;
    const ratio = Math.max(0, Math.min(1, (svgX - padL) / plotW));
    const freq = Math.round(minFreq + ratio * (maxFreq - minFreq));
    setHoverFreq(freq);
    if (applyChange) {
      onChangeFrequency(Math.min(500, Math.max(10, freq)));
    }
  };

  return (
    <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4 sm:p-5 space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4EAE7] dark:border-[#243630] min-h-[60px]">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="w-8 h-8 rounded-xl bg-[#E8F3EE] dark:bg-[#15362C] text-[#115E4B] dark:text-[#34D399] flex items-center justify-center shrink-0">
            <LineChart className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] break-words">
              {lang === 'ro'
                ? 'Răspuns în frecvență — Amplitudinea curentului I(ν)'
                : 'Frequency Response — Current Amplitude I(ν)'}
            </h3>
            <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3] break-words">
              {hasResonance
                ? lang === 'ro'
                  ? `Frecvență de rezonanță: ν₀ = ${metrics.resonanceFreqHz.toFixed(1)} Hz | Atinge graficul pentru a regla ν.`
                  : `Resonance frequency: ν₀ = ${metrics.resonanceFreqHz.toFixed(1)} Hz | Click graph to tune ν.`
                : lang === 'ro'
                ? 'Element individual: nu prezintă rezonanță; atinge graficul pentru a explora dependența de ν.'
                : 'Single element: no resonance peak; click graph to explore frequency response.'}
            </p>
          </div>
        </div>

        <div className="min-w-0 flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 bg-[#E9EEEB] dark:bg-[#1A2723] rounded-lg">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setUsePeakAmplitude(true);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                usePeakAmplitude ? 'bg-white dark:bg-[#23352F] text-[#115E4B] dark:text-[#34D399] shadow-2xs' : 'text-[#4C5E57] dark:text-[#98ABA3]'
              }`}
            >
              Im (Vârf)
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setUsePeakAmplitude(false);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                !usePeakAmplitude ? 'bg-white dark:bg-[#23352F] text-[#115E4B] dark:text-[#34D399] shadow-2xs' : 'text-[#4C5E57] dark:text-[#98ABA3]'
              }`}
            >
              I (Efectiv)
            </button>
          </div>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#141F1C] border border-[#D4DDD8] dark:border-[#2A3C35] text-xs font-medium text-[#23322D] dark:text-[#D5E1DC] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={showImpedanceOverlay}
              onChange={(e) => setShowImpedanceOverlay(e.target.checked)}
              className="accent-[#0284C7] w-3.5 h-3.5"
            />
            <span>Z(ν)</span>
          </label>

          {hasResonance && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playResonanceLock();
                const target = Math.min(500, Math.max(10, Number(metrics.resonanceFreqHz.toFixed(1))));
                onChangeFrequency(target);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer w-full sm:w-auto max-w-full whitespace-normal text-center"
            >
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span className="break-words">
                {lang === 'ro'
                  ? `Acordează la ν₀ (${metrics.resonanceFreqHz.toFixed(1)} Hz)`
                  : `Tune to ν₀ (${metrics.resonanceFreqHz.toFixed(1)} Hz)`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Frequency Response SVG Chart */}
      <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 min-h-[306px] flex flex-col justify-start gap-2">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-[244px] cursor-pointer select-none touch-none shrink-0"
          onMouseMove={(e) => handlePointerToFreq(e, e.buttons === 1)}
          onMouseLeave={() => setHoverFreq(null)}
          onClick={(e) => {
            soundEngine.playClick();
            handlePointerToFreq(e, true);
          }}
          onTouchMove={(e) => handlePointerToFreq(e, true)}
          role="img"
          aria-label="Grafic răspuns în frecvență I(ν)"
        >
          <defs>
            <linearGradient id="freqAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Plot Background */}
          <rect
            x={padL}
            y={padT}
            width={plotW}
            height={plotH}
            className="fill-[#FAFBF9] dark:fill-[#0F1815] stroke-[#DCE3DF] dark:stroke-[#263832]"
            rx="4"
          />

          {/* Horizontal Grid */}
          {[0.25, 0.5, 0.75, 1].map((r) => {
            const y = padT + plotH * (1 - r);
            const labelVal = maxY * r;
            return (
              <g key={`yh-${r}`}>
                <line
                  x1={padL}
                  y1={y}
                  x2={padL + plotW}
                  y2={y}
                  className="stroke-[#ECEFEA] dark:stroke-[#1E2E29]"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  className="font-mono fill-[#5A6C65] dark:fill-[#98ABA3]"
                >
                  {labelVal < 1 ? `${(labelVal * 1000).toFixed(0)}mA` : `${labelVal.toFixed(1)}A`}
                </text>
              </g>
            );
          })}

          {/* Right Y Axis ticks for Impedance Z(ν) */}
          {showImpedanceOverlay &&
            [0.25, 0.5, 0.75, 1].map((r) => {
              const y = padT + plotH * (1 - r);
              const zVal = maxZ * r;
              return (
                <text
                  key={`zr-${r}`}
                  x={padL + plotW + 6}
                  y={y + 3}
                  textAnchor="start"
                  fontSize="9"
                  className="font-mono fill-[#0284C7] dark:fill-[#38BDF8]"
                >
                  {zVal >= 1000 ? `${(zVal / 1000).toFixed(1)}kΩ` : `${zVal.toFixed(0)}Ω`}
                </text>
              );
            })}

          {/* Vertical Grid (Frequency ticks) */}
          {[0, 0.25, 0.5, 0.75, 1].map((r) => {
            const f = minFreq + r * (maxFreq - minFreq);
            const x = freqToX(f);
            return (
              <g key={`xv-${r}`}>
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={padT + plotH}
                  className="stroke-[#ECEFEA] dark:stroke-[#1E2E29]"
                  strokeDasharray="3 3"
                />
                <text
                  x={x}
                  y={svgH - 12}
                  textAnchor="middle"
                  fontSize="9"
                  className="font-mono fill-[#5A6C65] dark:fill-[#98ABA3]"
                >
                  {Math.round(f)} Hz
                </text>
              </g>
            );
          })}

          {/* Series Bandwidth Highlight (-3dB band around ν₀) */}
          {params.topology === 'rlc-series' && resInWindow && bandwidthHz > 0 && (
            <rect
              x={freqToX(f1)}
              y={padT}
              width={Math.max(2, freqToX(f2) - freqToX(f1))}
              height={plotH}
              fill="#10B981"
              fillOpacity="0.12"
            />
          )}

          {/* Shaded area under Current curve */}
          <path d={areaPath} fill="url(#freqAreaGrad)" />

          {/* Impedance Curve Z(ν) */}
          {showImpedanceOverlay && (
            <path
              d={impedancePath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="1.8"
              strokeDasharray="5 3"
            />
          )}

          {/* Main Current Amplitude Curve */}
          <path
            d={currentPath}
            fill="none"
            className="stroke-[#115E4B] dark:stroke-[#34D399]"
            strokeWidth={boardMode ? 3.2 : 2.6}
            strokeLinecap="round"
          />

          {/* Resonance Frequency Marker Line ν₀ */}
          {resInWindow && (
            <g>
              <line
                x1={resX}
                y1={padT}
                x2={resX}
                y2={padT + plotH}
                stroke="#059669"
                strokeWidth="1.6"
                strokeDasharray="4 3"
              />
              <circle
                cx={resX}
                cy={resY}
                r="5.5"
                fill="#059669"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <rect
                x={Math.min(padL + plotW - 96, Math.max(padL + 4, resX - 46))}
                y={padT + 4}
                width="92"
                height="18"
                rx="4"
                fill="#065F46"
              />
              <text
                x={Math.min(padL + plotW - 50, Math.max(padL + 50, resX))}
                y={padT + 16}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="#FFFFFF"
                className="font-mono"
              >
                ν₀ = {metrics.resonanceFreqHz.toFixed(1)} Hz
              </text>
            </g>
          )}

          {/* Hover Inspection Guide */}
          {hoverFreq !== null && (
            <line
              x1={freqToX(hoverFreq)}
              y1={padT}
              x2={freqToX(hoverFreq)}
              y2={padT + plotH}
              stroke="#94A3B8"
              strokeWidth="1"
            />
          )}

          {/* Current Operating Frequency Dot */}
          <line
            x1={curX}
            y1={padT + plotH}
            x2={curX}
            y2={curY}
            stroke="#D97706"
            strokeWidth="1.4"
            strokeDasharray="2 2"
          />
          <circle
            cx={curX}
            cy={curY}
            r="6"
            fill="#D97706"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        </svg>

        {/* Legend & Live Inspection Strip */}
        <div className="pt-2 border-t border-[#ECEFEA] dark:border-[#243630] flex flex-wrap items-center justify-between gap-2 text-xs min-h-8">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#115E4B] dark:text-[#34D399] shrink-0">
              <span className="w-3 h-0.5 bg-[#115E4B] dark:bg-[#34D399] inline-block" />
              {usePeakAmplitude ? 'Im(ν)' : 'I(ν)'}
            </span>
            {showImpedanceOverlay && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0369A1] dark:text-[#38BDF8] shrink-0">
                <span className="w-3 h-0.5 bg-[#0284C7] dark:bg-[#38BDF8] border-b border-dashed inline-block" />
                Z(ν)
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#B45309] dark:text-[#FBBF24]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] dark:bg-[#F59E0B] inline-block shrink-0" />
              {params.frequencyHz} Hz
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px] text-[#3C4E47] dark:text-[#C4D3CC] tabular-nums shrink-0">
            <span>
              ν = <strong>{inspectedFreq.toFixed(0)} Hz</strong>
            </span>
            <span>
              {usePeakAmplitude ? 'Im' : 'I'} ={' '}
              <strong className="text-[#115E4B] dark:text-[#34D399]">
                {formatCurrent(
                  usePeakAmplitude ? inspectedMetrics.currentPeak : inspectedMetrics.currentRms,
                  unitSystem
                )}
              </strong>
            </span>
            <span>
              Z = <strong className="text-[#0369A1] dark:text-[#38BDF8]">{formatOhm(inspectedMetrics.impedance, unitSystem)}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Resonance Characteristics Summary (always fixed height across all topologies) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-2.5 min-h-[62px] flex flex-col justify-between gap-1">
          <span className="text-[#5A6C65] dark:text-[#98ABA3]">
            {lang === 'ro' ? 'Frecvență rezonanță ν₀' : 'Resonance ν₀'}
          </span>
          <strong className="font-mono text-sm text-[#059669] dark:text-[#34D399] tabular-nums break-words">
            {hasResonance ? `${metrics.resonanceFreqHz.toFixed(2)} Hz` : '—'}
          </strong>
        </div>
        <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-2.5 min-h-[62px] flex flex-col justify-between gap-1">
          <span className="text-[#5A6C65] dark:text-[#98ABA3]">
            {!hasResonance
              ? lang === 'ro'
                ? 'Curent curent'
                : 'Current'
              : isParallel
              ? lang === 'ro'
                ? 'Curent minim la ν₀'
                : 'Min current at ν₀'
              : lang === 'ro'
              ? 'Amplitudine maximă Im,rez'
              : 'Peak current at ν₀'}
          </span>
          <strong className="font-mono text-sm text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words">
            {hasResonance ? formatCurrent(resAmp, unitSystem) : formatCurrent(curAmp, unitSystem)}
          </strong>
        </div>
        <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-2.5 min-h-[62px] flex flex-col justify-between gap-1">
          <span className="text-[#5A6C65] dark:text-[#98ABA3]">
            {lang === 'ro' ? 'Factor de calitate Q' : 'Quality Factor Q'}
          </span>
          <strong className="font-mono text-sm text-[#115E4B] dark:text-[#34D399] tabular-nums break-words">
            {hasResonance ? metrics.qualityFactor?.toFixed(2) ?? '—' : '—'}
          </strong>
        </div>
        <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-2.5 min-h-[62px] flex flex-col justify-between gap-1">
          <span className="text-[#5A6C65] dark:text-[#98ABA3]">
            {lang === 'ro' ? 'Lățime bandă Δν (-3dB)' : 'Bandwidth Δν'}
          </span>
          <strong className="font-mono text-sm text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words">
            {params.topology === 'rlc-series' && bandwidthHz > 0
              ? `${bandwidthHz.toFixed(1)} Hz`
              : '—'}
          </strong>
        </div>
      </div>
    </section>
  );
};
