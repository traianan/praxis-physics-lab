import React from 'react';
import { Target, Zap } from 'lucide-react';
import { ComputedMetrics, Language, SimulationParams, UnitSystem } from '../types/circuit';
import { getTopologyLabel } from '../utils/physics';
import { soundEngine } from '../utils/sound';

interface PowerAnalysisPanelProps {
  params: SimulationParams;
  metrics: ComputedMetrics;
  simTimeSec: number;
  lang: Language;
  boardMode?: boolean;
  unitSystem?: UnitSystem;
  onTuneResonance?: () => void;
}

function formatUnitValue(
  val: number,
  baseUnit: 'W' | 'VA' | 'VAR',
  unitSystem: UnitSystem = 'standard'
): string {
  if (!Number.isFinite(val)) return `0 ${baseUnit}`;
  if (unitSystem === 'scientific') {
    return `${val.toFixed(3)} ${baseUnit}`;
  }
  if (Math.abs(val) > 0 && Math.abs(val) < 1) {
    return `${(val * 1000).toFixed(1)} m${baseUnit}`;
  }
  return `${val.toFixed(2)} ${baseUnit}`;
}

export const PowerAnalysisPanel: React.FC<PowerAnalysisPanelProps> = ({
  params,
  metrics,
  simTimeSec,
  lang,
  boardMode = false,
  unitSystem = 'standard',
  onTuneResonance,
}) => {
  const S = metrics.apparentPowerVa;
  const P = metrics.activePowerW;
  const Q = metrics.reactivePowerVar;
  const cosPhi = params.isOpenCircuit ? 0 : metrics.powerFactor;
  const phaseRad = metrics.phaseRad;
  const phaseDeg = metrics.phaseDeg;

  const isRlc = params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const isAtResonance = isRlc && !params.isOpenCircuit && metrics.regime === 'resonance';

  // Live instantaneous power p(t) = u(t) * i(t)
  const omegaT = metrics.omega * simTimeSec;
  const instU = metrics.voltagePeak * Math.sin(omegaT);
  const instI = params.isOpenCircuit
    ? 0
    : metrics.currentPeak * Math.sin(omegaT - phaseRad);
  const instP = instU * instI;

  // Power Triangle SVG Geometry
  const svgW = 340;
  const svgH = 260;
  const originX = 52;
  const originY = 132;
  const maxHyp = 195;
  const maxVert = 98;

  const scale =
    S > 1e-6
      ? Math.min(maxHyp / S, Math.abs(Q) > 1e-6 ? maxVert / Math.abs(Q) : maxHyp / S)
      : 1;

  const pLen = params.isOpenCircuit ? 0 : Math.max(0, P * scale);
  const qLen = params.isOpenCircuit ? 0 : Q * scale; // +Q upward (inductive), -Q downward (capacitive)
  const sLen = params.isOpenCircuit ? 0 : S * scale;

  const ptO = { x: originX, y: originY };
  const ptP = { x: originX + pLen, y: originY };
  const ptS = { x: originX + pLen, y: originY - qLen };

  // Arc for phase angle φ between P (horizontal) and S (hypotenuse)
  const hasTriangle = !params.isOpenCircuit && sLen > 12;
  const hasAngleArc = hasTriangle && Math.abs(qLen) > 4 && pLen > 12;
  const arcR = Math.min(44, sLen * 0.42);
  const ang = Math.atan2(qLen, pLen);
  const arcStart = { x: originX + arcR, y: originY };
  const arcEnd = {
    x: originX + arcR * Math.cos(ang),
    y: originY - arcR * Math.sin(ang),
  };
  const arcLabelPos = {
    x: originX + (arcR + 14) * Math.cos(ang / 2),
    y: originY - (arcR + 14) * Math.sin(ang / 2) + 4,
  };
  const sweepFlag = qLen >= 0 ? 0 : 1;

  // Right-angle square marker at (P, 0)
  const showRightAngle = hasTriangle && pLen > 14 && Math.abs(qLen) > 14;
  const sq = 10;
  const sqDirY = qLen >= 0 ? -sq : sq;

  const regimeText = (() => {
    if (params.isOpenCircuit) {
      return lang === 'ro' ? 'Circuit deschis · transfer energetic nul' : 'Open circuit · zero power flow';
    }
    if (params.topology === 'r-only' || isAtResonance) {
      return lang === 'ro'
        ? 'Transfer pur activ (cos φ ≈ 1 · Q ≈ 0 VAR)'
        : 'Pure active power transfer (cos φ ≈ 1 · Q ≈ 0 VAR)';
    }
    if (params.topology === 'l-only' || params.topology === 'c-only') {
      return lang === 'ro'
        ? 'Schimb pur reactiv (P = 0 W · cos φ = 0)'
        : 'Pure reactive exchange (P = 0 W · cos φ = 0)';
    }
    if (Q > 0) {
      return lang === 'ro'
        ? 'Putere reactivă inductivă (Q > 0 · consum reactiv pe bobină)'
        : 'Inductive reactive power (Q > 0)';
    }
    return lang === 'ro'
      ? 'Putere reactivă capacitivă (Q < 0 · regim capacitiv)'
      : 'Capacitive reactive power (Q < 0)';
  })();

  const pythagorasCheck = Math.sqrt(P * P + Q * Q);

  return (
    <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4 sm:p-5 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4EAE7] dark:border-[#243630] min-h-[60px]">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="w-8 h-8 rounded-xl bg-[#F3E8FF] dark:bg-[#2B1D42] text-[#7C3AED] dark:text-[#C084FC] flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] break-words">
              {lang === 'ro'
                ? 'Panou Analiză Putere (S, P, Q) și Triunghiul Puterilor'
                : 'Power Analysis Panel (S, P, Q) & Power Triangle'}
            </h3>
            <p
              className="text-xs text-[#5A6C65] dark:text-[#98ABA3] break-words"
              title={`${getTopologyLabel(params.topology, lang)} · ${regimeText}`}
            >
              {getTopologyLabel(params.topology, lang)} · {regimeText}
            </p>
          </div>
        </div>

        <div className="min-w-0 flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg border border-[#DDD6FE] dark:border-[#4C1D95] bg-white dark:bg-[#192622] text-xs font-mono font-bold text-[#7C3AED] dark:text-[#C084FC] tabular-nums whitespace-nowrap">
            cos φ = {cosPhi.toFixed(3)} ({(cosPhi * 100).toFixed(0)}%)
          </span>

          {isRlc && onTuneResonance && !isAtResonance && !params.isOpenCircuit && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onTuneResonance();
              }}
              className="inline-flex max-w-full items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#115E4B] hover:bg-[#0D4C3C] text-white text-xs font-semibold cursor-pointer shadow-2xs transition-colors whitespace-normal"
              title={
                lang === 'ro'
                  ? 'Aduce frecvența la rezonanță ν₀ pentru cos φ = 1'
                  : 'Tune to resonance frequency ν₀ for cos φ = 1'
              }
            >
              <Target className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Maximizează cos φ → 1' : 'Maximize cos φ → 1'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Grid: Power Triangle SVG + Real-time Metrics & Power Factor Analysis */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.08fr_1fr] gap-4 items-stretch">
        {/* Left: Interactive Power Triangle SVG */}
        <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 flex flex-col items-center justify-start gap-2 min-h-[314px]">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full max-w-[360px] h-[252px] select-none shrink-0"
            role="img"
            aria-label={
              lang === 'ro'
                ? 'Grafic triunghiul puterilor pentru vizualizarea factorului de putere cos φ'
                : 'Power triangle chart illustrating power factor cos φ'
            }
          >
            <defs>
              <marker id="pwrArrowP" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <polygon points="0 0, 8 4, 0 8" fill="#10B981" />
              </marker>
              <marker id="pwrArrowQPos" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <polygon points="0 0, 8 4, 0 8" fill="#0284C7" />
              </marker>
              <marker id="pwrArrowQNeg" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <polygon points="0 0, 8 4, 0 8" fill="#D97706" />
              </marker>
              <marker id="pwrArrowS" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse">
                <polygon points="0 0, 8 4, 0 8" fill="#7C3AED" />
              </marker>
            </defs>

            {/* Subtle background grid & axes */}
            <rect
              x="12"
              y="12"
              width={svgW - 24}
              height={svgH - 24}
              rx="10"
              className="fill-[#FAFBF9] dark:fill-[#0F1815] stroke-[#ECEFEA] dark:stroke-[#1E2E29]"
              strokeWidth="1"
            />
            <line
              x1="24"
              y1={originY}
              x2={svgW - 20}
              y2={originY}
              className="stroke-[#CBD5E1] dark:stroke-[#385249]"
              strokeWidth="1.1"
              strokeDasharray="3 3"
            />
            <line
              x1={originX}
              y1="22"
              x2={originX}
              y2={svgH - 22}
              className="stroke-[#CBD5E1] dark:stroke-[#385249]"
              strokeWidth="1.1"
              strokeDasharray="3 3"
            />

            <text
              x={svgW - 24}
              y={originY - 6}
              textAnchor="end"
              fontSize="10"
              className="font-mono fill-[#64748B] dark:fill-[#98ABA3]"
            >
              P (W)
            </text>
            <text
              x={originX + 6}
              y="28"
              fontSize="10"
              className="font-mono fill-[#64748B] dark:fill-[#98ABA3]"
            >
              +Q (VAR)
            </text>
            <text
              x={originX + 6}
              y={svgH - 24}
              fontSize="10"
              className="font-mono fill-[#64748B] dark:fill-[#98ABA3]"
            >
              −Q (VAR)
            </text>

            {/* Constant-S locus arc showing power factor efficiency geometry */}
            {hasTriangle && (
              <path
                d={`M ${originX} ${originY - sLen} A ${sLen} ${sLen} 0 0 1 ${originX + sLen} ${originY} A ${sLen} ${sLen} 0 0 1 ${originX} ${originY + sLen}`}
                fill="none"
                className="stroke-[#DDD6FE] dark:stroke-[#3B2667]"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
            )}

            {params.isOpenCircuit ? (
              <text
                x={svgW / 2}
                y={originY - 12}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                className="fill-[#64748B] dark:fill-[#98ABA3]"
              >
                {lang === 'ro' ? 'Circuit deschis (S = P = Q = 0)' : 'Open circuit (S = P = Q = 0)'}
              </text>
            ) : (
              hasTriangle && (
                <>
                  {/* Shaded Power Triangle Area */}
                  {pLen > 3 && Math.abs(qLen) > 3 && (
                    <polygon
                      points={`${ptO.x},${ptO.y} ${ptP.x},${ptP.y} ${ptS.x},${ptS.y}`}
                      fill={Q >= 0 ? '#0284C7' : '#D97706'}
                      fillOpacity="0.08"
                    />
                  )}

                  {/* Phase Angle Sector φ */}
                  {hasAngleArc && (
                    <>
                      <path
                        d={`M ${ptO.x} ${ptO.y} L ${arcStart.x} ${arcStart.y} A ${arcR} ${arcR} 0 0 ${sweepFlag} ${arcEnd.x} ${arcEnd.y} Z`}
                        fill="#7C3AED"
                        fillOpacity="0.14"
                      />
                      <path
                        d={`M ${arcStart.x} ${arcStart.y} A ${arcR} ${arcR} 0 0 ${sweepFlag} ${arcEnd.x} ${arcEnd.y}`}
                        fill="none"
                        stroke="#7C3AED"
                        strokeWidth="1.8"
                      />
                      <text
                        x={arcLabelPos.x}
                        y={arcLabelPos.y}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        className="fill-[#6D28D9] dark:fill-[#C4B5FD]"
                      >
                        φ
                      </text>
                    </>
                  )}

                  {/* Right-angle square marker */}
                  {showRightAngle && (
                    <path
                      d={`M ${ptP.x - sq} ${ptP.y} L ${ptP.x - sq} ${ptP.y + sqDirY} L ${ptP.x} ${ptP.y + sqDirY}`}
                      fill="none"
                      className="stroke-[#64748B] dark:stroke-[#98ABA3]"
                      strokeWidth="1.2"
                    />
                  )}

                  {/* Active Power P (Horizontal Leg) */}
                  {pLen > 3 && (
                    <>
                      <line
                        x1={ptO.x}
                        y1={ptO.y}
                        x2={ptP.x}
                        y2={ptP.y}
                        stroke="#10B981"
                        strokeWidth={boardMode ? 3.4 : 2.8}
                        markerEnd="url(#pwrArrowP)"
                      />
                      <text
                        x={originX + pLen * 0.52}
                        y={originY + (qLen >= 0 ? 17 : -9)}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="800"
                        className="fill-[#0F766E] dark:fill-[#34D399]"
                      >
                        P = {formatUnitValue(P, 'W', unitSystem)}
                      </text>
                    </>
                  )}

                  {/* Reactive Power Q (Vertical Leg from tip of P) */}
                  {Math.abs(qLen) > 3 && (
                    <>
                      <line
                        x1={ptP.x}
                        y1={ptP.y}
                        x2={ptS.x}
                        y2={ptS.y}
                        stroke={Q >= 0 ? '#0284C7' : '#D97706'}
                        strokeWidth={boardMode ? 3.2 : 2.6}
                        markerEnd={Q >= 0 ? 'url(#pwrArrowQPos)' : 'url(#pwrArrowQNeg)'}
                      />
                      <text
                        x={Math.min(svgW - 18, ptP.x + (pLen < 120 ? 10 : -8))}
                        y={originY - qLen * 0.5 + 4}
                        textAnchor={pLen < 120 ? 'start' : 'end'}
                        fontSize="11"
                        fontWeight="800"
                        fill={Q >= 0 ? '#0284C7' : '#D97706'}
                      >
                        Q = {Q >= 0 ? '+' : ''}
                        {formatUnitValue(Q, 'VAR', unitSystem)}
                      </text>
                    </>
                  )}

                  {/* Apparent Power S (Hypotenuse) */}
                  <line
                    x1={ptO.x}
                    y1={ptO.y}
                    x2={ptS.x}
                    y2={ptS.y}
                    stroke="#7C3AED"
                    strokeWidth={boardMode ? 3.4 : 2.8}
                    strokeDasharray={Math.abs(qLen) <= 3 ? '5 3' : undefined}
                    markerEnd="url(#pwrArrowS)"
                  />
                  <text
                    x={originX + pLen * 0.45}
                    y={originY - qLen * 0.52 + (qLen >= 0 ? -10 : 18)}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="800"
                    className="fill-[#6D28D9] dark:fill-[#C084FC]"
                  >
                    S = {formatUnitValue(S, 'VA', unitSystem)}
                  </text>
                </>
              )
            )}

            <circle cx={ptO.x} cy={ptO.y} r="3.5" className="fill-[#14201C] dark:fill-[#E8EFEA]" />
          </svg>

          {/* Legend */}
          <div className="w-full min-h-7 pt-1.5 border-t border-[#ECEFEA] dark:border-[#243630] flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#0F766E] dark:text-[#34D399]">
              <span className="w-3 h-0.5 bg-[#10B981] inline-block" />{' '}
              {lang === 'ro' ? 'Putere activă P' : 'Active P'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 ${
                Q >= 0
                  ? 'text-[#0284C7] dark:text-[#38BDF8]'
                  : 'text-[#B45309] dark:text-[#FBBF24]'
              }`}
            >
              <span
                className={`w-3 h-0.5 inline-block ${Q >= 0 ? 'bg-[#0284C7]' : 'bg-[#D97706]'}`}
              />{' '}
              {lang === 'ro' ? 'Putere reactivă Q' : 'Reactive Q'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#7C3AED] dark:text-[#C084FC]">
              <span className="w-3 h-0.5 bg-[#7C3AED] inline-block" />{' '}
              {lang === 'ro' ? 'Putere aparentă S' : 'Apparent S'}
            </span>
          </div>
        </div>

        {/* Right: Quantitative S, P, Q Cards + Power Factor Bar + Formulas */}
        <div className="min-h-[314px] flex flex-col gap-2.5">
          {/* S, P, Q KPI Cards */}
          <div className="grid grid-cols-3 gap-2 shrink-0">
            <div className="rounded-xl border border-[#DDD6FE] dark:border-[#4C1D95] bg-white dark:bg-[#141F1C] p-2.5 min-h-[78px] min-w-0 flex flex-col justify-between gap-1">
              <div className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#C084FC] flex flex-wrap items-center justify-between gap-1">
                <span>S = U·I</span>
                <span className="font-normal text-[#6B7E77] dark:text-[#8CA098]">
                  {lang === 'ro' ? 'Aparentă' : 'Apparent'}
                </span>
              </div>
              <div className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words">
                {formatUnitValue(S, 'VA', unitSystem)}
              </div>
            </div>

            <div className="rounded-xl border border-[#A7F3D0] dark:border-[#1E5643] bg-white dark:bg-[#141F1C] p-2.5 min-h-[78px] min-w-0 flex flex-col justify-between gap-1">
              <div className="text-[11px] font-semibold text-[#0F766E] dark:text-[#34D399] flex flex-wrap items-center justify-between gap-1">
                <span>P = S·cos φ</span>
                <span className="font-normal text-[#6B7E77] dark:text-[#8CA098]">
                  {lang === 'ro' ? 'Activă' : 'Active'}
                </span>
              </div>
              <div className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words">
                {formatUnitValue(P, 'W', unitSystem)}
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-white dark:bg-[#141F1C] p-2.5 min-h-[78px] min-w-0 flex flex-col justify-between gap-1">
              <div
                className={`text-[11px] font-semibold flex flex-wrap items-center justify-between gap-1 ${
                  Q >= 0
                    ? 'text-[#0284C7] dark:text-[#38BDF8]'
                    : 'text-[#B45309] dark:text-[#FBBF24]'
                }`}
              >
                <span>Q = S·sin φ</span>
                <span className="font-normal text-[#6B7E77] dark:text-[#8CA098]">
                  {lang === 'ro' ? 'Reactivă' : 'Reactive'}
                </span>
              </div>
              <div className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words">
                {Q > 0 ? '+' : ''}
                {formatUnitValue(Q, 'VAR', unitSystem)}
              </div>
            </div>
          </div>

          {/* Power Factor Visualization Bar (cos φ = P / S) */}
          <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 min-h-[106px] flex flex-col justify-between gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#23322D] dark:text-[#E8EFEA]">
                {lang === 'ro' ? 'Factor de putere cos φ = P / S' : 'Power Factor cos φ = P / S'}
              </span>
              <span className="font-mono font-bold text-[#115E4B] dark:text-[#34D399] tabular-nums shrink-0">
                {cosPhi.toFixed(3)} · φ = {phaseDeg >= 0 ? '+' : ''}
                {phaseDeg.toFixed(1)}°
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-[#ECEFEA] dark:bg-[#1F2F29] overflow-hidden shrink-0">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${Math.max(0, Math.min(100, cosPhi * 100))}%`,
                  background:
                    cosPhi >= 0.9
                      ? '#10B981'
                      : cosPhi >= 0.55
                      ? '#F59E0B'
                      : '#EF4444',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A6C65] dark:text-[#98ABA3]">
              <span>
                {lang === 'ro'
                  ? `Randament activ: ${(cosPhi * 100).toFixed(1)}%`
                  : `Active share: ${(cosPhi * 100).toFixed(1)}%`}
              </span>
              <span className="font-mono tabular-nums shrink-0">
                p(t) = <strong className="text-[#14201C] dark:text-[#E8EFEA]">{formatUnitValue(instP, 'W', unitSystem)}</strong>
              </span>
            </div>
          </div>

          {/* Relations Verification Box */}
          <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 min-h-[106px] flex flex-col justify-between gap-2 text-xs font-mono text-[#3C4E47] dark:text-[#C4D3CC] tabular-nums">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>S = √(P² + Q²):</span>
              <strong className="text-[#7C3AED] dark:text-[#C084FC] shrink-0">
                {formatUnitValue(pythagorasCheck, 'VA', unitSystem)}
              </strong>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>P = U · I · cos φ = I² · R:</span>
              <strong className="text-[#0F766E] dark:text-[#34D399] shrink-0">
                {formatUnitValue(P, 'W', unitSystem)}
              </strong>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Q = U · I · sin φ:</span>
              <strong className={`shrink-0 ${Q >= 0 ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-[#B45309] dark:text-[#FBBF24]'}`}>
                {Q > 0 ? '+' : ''}
                {formatUnitValue(Q, 'VAR', unitSystem)}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
