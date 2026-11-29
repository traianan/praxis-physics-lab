import React, { useMemo, useRef, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import {
  ComputedMetrics,
  Language,
  NonlinearLoadMode,
  SimulationParams,
  UnitSystem,
} from '../types/circuit';
import { exportSvgToPng } from '../utils/exportImage';
import {
  computeCurrentSpectrumFft,
  formatCapacitance,
  formatCurrent,
  formatInductance,
  formatOhm,
  getTopologyLabel,
} from '../utils/physics';
import { soundEngine } from '../utils/sound';

interface SpectrumAnalysisPanelProps {
  params: SimulationParams;
  metrics: ComputedMetrics;
  lang: Language;
  boardMode?: boolean;
  unitSystem?: UnitSystem;
}

const LOAD_MODES: Array<{
  id: NonlinearLoadMode;
  labelRo: string;
  labelEn: string;
  hintRo: string;
  hintEn: string;
}> = [
  {
    id: 'linear',
    labelRo: 'Liniar',
    labelEn: 'Linear',
    hintRo: 'Circuit RLC ideal: curent pur sinusoidal, o singură linie spectrală la frecvența fundamentală 1ν (THD = 0%).',
    hintEn: 'Ideal linear RLC: pure sinusoidal current with a single spectral line at fundamental 1ν (THD = 0%).',
  },
  {
    id: 'magnetic-core',
    labelRo: 'Miez saturat',
    labelEn: 'Saturated Core',
    hintRo: 'Saturația simetrică a miezului feromagnetic deformează vârfurile curentului și introduce armonici impare (3ν, 5ν, 7ν).',
    hintEn: 'Symmetric ferromagnetic core saturation sharpens peaks and generates odd harmonics (3ν, 5ν, 7ν).',
  },
  {
    id: 'rectifier-diode',
    labelRo: 'Diodă',
    labelEn: 'Diode',
    hintRo: 'Conducția asimetrică de tip redresor introduce componentă continuă (0 Hz) și armonici pare dominante (2ν, 4ν, 6ν).',
    hintEn: 'Asymmetric diode conduction introduces a DC component (0 Hz) and strong even harmonics (2ν, 4ν, 6ν).',
  },
  {
    id: 'phase-switch',
    labelRo: 'Comutație',
    labelEn: 'Triac Switch',
    hintRo: 'Comutația cu întârziere de fază (triac/variator) taie frontul undei sinusoidale, generând un spectru bogat de armonici impare.',
    hintEn: 'Phase-fired switching (triac/dimmer) chops the leading edge, creating rich odd-harmonic content.',
  },
];

export const SpectrumAnalysisPanel: React.FC<SpectrumAnalysisPanelProps> = ({
  params,
  metrics,
  lang,
  boardMode = false,
  unitSystem = 'standard',
}) => {
  const [nonlinearMode, setNonlinearMode] = useState<NonlinearLoadMode>('magnetic-core');
  const [distortionPct, setDistortionPct] = useState<number>(55);
  const [scaleMode, setScaleMode] = useState<'percent' | 'rms'>('percent');
  const [selectedOrder, setSelectedOrder] = useState<number>(3);
  const spectrumSvgRef = useRef<SVGSVGElement | null>(null);

  const spectrum = useMemo(
    () => computeCurrentSpectrumFft(params, metrics, nonlinearMode, distortionPct / 100),
    [params, metrics, nonlinearMode, distortionPct]
  );

  const activeModeMeta =
    LOAD_MODES.find((m) => m.id === nonlinearMode) ?? LOAD_MODES[0];
  const inspectedBin =
    spectrum.harmonics.find((h) => h.order === selectedOrder) ??
    spectrum.harmonics[1] ??
    spectrum.harmonics[0];

  // SVG layout geometry for FFT Bar Chart
  const svgW = 420;
  const svgH = 250;
  const padL = 44;
  const padR = 16;
  const padT = 22;
  const padB = 54;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxRms = Math.max(
    1e-6,
    ...spectrum.harmonics.map((h) => h.amplitudeRmsA)
  );
  const maxPct = Math.max(100, ...spectrum.harmonics.map((h) => h.percentOfFund));

  const slotW = plotW / spectrum.harmonics.length;
  const barW = Math.max(14, slotW * 0.58);

  // Time-domain waveform preview SVG (right column middle card)
  const waveW = 280;
  const waveH = 54;
  const maxWaveI = Math.max(
    1e-6,
    ...spectrum.waveformPoints.map((pt) =>
      Math.max(Math.abs(pt.iDistorted), Math.abs(pt.iFundamental))
    )
  );
  const buildWavePath = (getter: (pt: (typeof spectrum.waveformPoints)[number]) => number) =>
    spectrum.waveformPoints
      .map((pt, idx) => {
        const x = 6 + (idx / (spectrum.waveformPoints.length - 1)) * (waveW - 12);
        const y = waveH / 2 - (getter(pt) / maxWaveI) * (waveH * 0.41);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  const distortedPath = buildWavePath((pt) => pt.iDistorted);
  const fundWavePath = buildWavePath((pt) => pt.iFundamental);

  const handleExportSpectrumPng = () => {
    soundEngine.playClick();
    void exportSvgToPng(spectrumSvgRef.current, {
      filename: `spectru_fft_${params.topology}_${nonlinearMode}_${params.frequencyHz}Hz.png`,
      title:
        lang === 'ro'
          ? `Analiză spectră FFT — ${getTopologyLabel(params.topology, 'ro')}`
          : `FFT Spectrum Analysis — ${getTopologyLabel(params.topology, 'en')}`,
      subtitle: `${lang === 'ro' ? activeModeMeta.labelRo : activeModeMeta.labelEn} (${nonlinearMode === 'linear' ? '0%' : `${distortionPct}%`}) · THD = ${spectrum.thdPercent.toFixed(1)}% · PF = ${spectrum.truePowerFactor.toFixed(3)}`,
      footerLines: [
        `U = ${params.voltageRms} V | ν = ${params.frequencyHz} Hz | R = ${formatOhm(params.resistanceOhm, unitSystem)} | L = ${formatInductance(params.inductanceMh, unitSystem)} | C = ${formatCapacitance(params.capacitanceUf, unitSystem)}`,
        `I₁ = ${formatCurrent(spectrum.fundamentalRmsA, unitSystem)} | Iᵣₘₛ = ${formatCurrent(spectrum.totalRmsA, unitSystem)} | THD = ${spectrum.thdPercent.toFixed(2)}% | k₍d₎ = ${spectrum.distortionFactor.toFixed(3)}`,
      ],
    });
  };

  return (
    <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4 sm:p-5 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4EAE7] dark:border-[#243630] min-h-[60px]">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="w-8 h-8 rounded-xl bg-[#FEF3C7] dark:bg-[#3A2B12] text-[#B45309] dark:text-[#FBBF24] flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] break-words">
              {lang === 'ro'
                ? 'Panou de analiză spectrală (FFT) și conținut armonic'
                : 'FFT Spectrum & Harmonic Distortion Analysis'}
            </h3>
            <p
              className="text-xs text-[#5A6C65] dark:text-[#98ABA3] break-words"
              title={`${getTopologyLabel(params.topology, lang)} · ${
                lang === 'ro' ? activeModeMeta.labelRo : activeModeMeta.labelEn
              }`}
            >
              {getTopologyLabel(params.topology, lang)} ·{' '}
              {lang === 'ro' ? activeModeMeta.labelRo : activeModeMeta.labelEn} · ν₁ ={' '}
              {params.frequencyHz} Hz
            </p>
          </div>
        </div>

        <div className="min-w-0 flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold tabular-nums whitespace-nowrap ${
              spectrum.thdPercent < 1
                ? 'border-[#A7F3D0] dark:border-[#1E5643] bg-white dark:bg-[#192622] text-[#0F766E] dark:text-[#34D399]'
                : spectrum.thdPercent < 25
                ? 'border-amber-300 dark:border-amber-700 bg-white dark:bg-[#192622] text-[#B45309] dark:text-[#FBBF24]'
                : 'border-rose-300 dark:border-rose-700 bg-white dark:bg-[#192622] text-rose-700 dark:text-rose-300'
            }`}
          >
            THD = {spectrum.thdPercent.toFixed(1)}%
          </span>

          <div className="inline-flex rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#141F1C] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setScaleMode('percent');
              }}
              className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                scaleMode === 'percent'
                  ? 'bg-[#115E4B] text-white'
                  : 'text-[#4C5E57] dark:text-[#98ABA3]'
              }`}
            >
              % I₁
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setScaleMode('rms');
              }}
              className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                scaleMode === 'rms'
                  ? 'bg-[#115E4B] text-white'
                  : 'text-[#4C5E57] dark:text-[#98ABA3]'
              }`}
            >
              {unitSystem === 'scientific' ? 'A' : 'mA / A'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportSpectrumPng}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] text-xs font-semibold text-[#0E5443] dark:text-[#6EE7B7] cursor-pointer whitespace-nowrap"
            title={
              lang === 'ro'
                ? 'Descarcă spectrul armonic FFT ca imagine PNG'
                : 'Download FFT spectrum as PNG'
            }
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
        </div>
      </div>

      {/* Main Split Grid: FFT Bar Spectrum SVG + Waveform / Nonlinearity Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-4 items-stretch">
        {/* Left: Interactive FFT Harmonic Spectrum SVG */}
        <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-3 flex flex-col justify-start gap-2 min-h-[314px]">
          <svg
            ref={spectrumSvgRef}
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-[252px] select-none shrink-0"
            role="img"
            aria-label={
              lang === 'ro'
                ? 'Spectru de frecvență FFT al curentului electric (armonici 0..11)'
                : 'FFT current harmonic frequency spectrum (orders 0..11)'
            }
          >
            {/* Plot Area */}
            <rect
              x={padL}
              y={padT}
              width={plotW}
              height={plotH}
              rx="6"
              className="fill-[#FAFBF9] dark:fill-[#0F1815] stroke-[#E2E8E5] dark:stroke-[#263832]"
            />

            {/* Horizontal Grid Lines & Y-Axis Ticks */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padT + plotH - frac * plotH;
              const tickLabel =
                scaleMode === 'percent'
                  ? `${Math.round(frac * maxPct)}%`
                  : unitSystem === 'scientific'
                  ? `${(frac * maxRms).toFixed(2)}A`
                  : maxRms < 1
                  ? `${Math.round(frac * maxRms * 1000)}mA`
                  : `${(frac * maxRms).toFixed(1)}A`;
              return (
                <g key={`gy-${frac}`}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + plotW}
                    y2={y}
                    className={
                      frac === 0
                        ? 'stroke-[#CBD5E1] dark:stroke-[#385249]'
                        : 'stroke-[#ECEFEA] dark:stroke-[#1E2E29]'
                    }
                    strokeDasharray={frac === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 5}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="8.5"
                    className="font-mono fill-[#64748B] dark:fill-[#98ABA3]"
                  >
                    {tickLabel}
                  </text>
                </g>
              );
            })}

            {/* Harmonic Bars (DC + h1..h11) */}
            {spectrum.harmonics.map((bin, idx) => {
              const norm =
                scaleMode === 'percent'
                  ? bin.percentOfFund / maxPct
                  : bin.amplitudeRmsA / maxRms;
              const barH = Math.max(bin.amplitudeRmsA > 1e-6 ? 3 : 0, Math.min(1, norm) * (plotH - 6));
              const x = padL + idx * slotW + (slotW - barW) / 2;
              const y = padT + plotH - barH;
              const isSelected = bin.order === selectedOrder;

              const barFill =
                bin.order === 1
                  ? '#10B981'
                  : bin.order === 0 || bin.isEven
                  ? '#0284C7'
                  : '#F59E0B';

              return (
                <g
                  key={`bin-${bin.order}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedOrder(bin.order)}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedOrder(bin.order);
                  }}
                >
                  {/* Hover/click hit area */}
                  <rect
                    x={padL + idx * slotW}
                    y={padT}
                    width={slotW}
                    height={plotH}
                    fill={isSelected ? 'rgba(17, 94, 75, 0.08)' : 'transparent'}
                  />
                  {/* Bar */}
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx="3"
                    fill={barFill}
                    opacity={isSelected ? 1 : 0.84}
                    stroke={isSelected ? '#14201C' : 'none'}
                    strokeWidth={isSelected ? 1.2 : 0}
                  />
                  {/* Top percentage value on tall or selected bars */}
                  {(bin.percentOfFund >= 4 || isSelected) && !params.isOpenCircuit && (
                    <text
                      x={x + barW / 2}
                      y={Math.max(padT + 9, y - 4)}
                      textAnchor="middle"
                      fontSize="7.8"
                      fontWeight="700"
                      className="font-mono fill-[#14201C] dark:fill-[#E8EFEA]"
                    >
                      {bin.percentOfFund >= 10
                        ? `${bin.percentOfFund.toFixed(0)}%`
                        : `${bin.percentOfFund.toFixed(1)}%`}
                    </text>
                  )}
                  {/* X-axis harmonic label */}
                  <text
                    x={x + barW / 2}
                    y={padT + plotH + 11}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight={isSelected ? '700' : '500'}
                    className="font-mono fill-[#334155] dark:fill-[#CBD5E1]"
                  >
                    {bin.order === 0 ? 'DC' : `${bin.order}ν`}
                  </text>
                  {/* Sub-label frequency in Hz for key orders */}
                  {(bin.order === 0 || bin.order === 1 || bin.order === 3 || bin.order === 5 || bin.order === 7 || bin.order === 9 || bin.order === 11) && (
                    <text
                      x={x + barW / 2}
                      y={padT + plotH + 24}
                      textAnchor="middle"
                      fontSize="7"
                      className="font-mono fill-[#64748B] dark:fill-[#98ABA3]"
                    >
                      {Math.round(bin.freqHz)}
                    </text>
                  )}
                </g>
              );
            })}

            <text
              x={padL + plotW / 2}
              y={svgH - 5}
              textAnchor="middle"
              fontSize="7.5"
              className="font-mono fill-[#64748B] dark:fill-[#98ABA3]"
            >
              {lang === 'ro' ? 'Frecvență (Hz)' : 'Frequency (Hz)'}
            </text>
          </svg>

          {/* Bottom Legend & Active Harmonic Readout */}
          <div className="w-full min-h-7 pt-1.5 border-t border-[#ECEFEA] dark:border-[#243630] flex flex-col gap-1.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
              <span className="inline-flex items-center gap-1 font-semibold text-[#0F766E] dark:text-[#34D399] shrink-0">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#10B981] inline-block" /> 1ν
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#B45309] dark:text-[#FBBF24] shrink-0">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#F59E0B] inline-block" />{' '}
                {lang === 'ro' ? 'Impare' : 'Odd'}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-[#38BDF8] shrink-0">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0284C7] inline-block" />{' '}
                {lang === 'ro' ? 'Pare / DC' : 'Even / DC'}
              </span>
            </div>

            <span className="self-end max-w-full text-right break-words font-mono text-[#14201C] dark:text-[#E8EFEA]">
              {inspectedBin.order === 0 ? 'DC' : `h${inspectedBin.order}`} (
              {inspectedBin.freqHz.toFixed(0)} Hz):{' '}
              <strong>{formatCurrent(inspectedBin.amplitudeRmsA, unitSystem)}</strong> ·{' '}
              {inspectedBin.percentOfFund.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Right Column: KPI Cards + Distorted Waveform Preview + Nonlinearity Selector */}
        <div className="min-h-[314px] flex flex-col gap-2.5">
          {/* 3 KPI Cards */}
          <div className="grid grid-cols-3 gap-2 shrink-0">
            <div className="rounded-xl border border-[#A7F3D0] dark:border-[#1E5643] bg-white dark:bg-[#141F1C] p-2.5 min-h-[78px] min-w-0 flex flex-col justify-between gap-1">
              <div className="text-[11px] font-semibold text-[#0F766E] dark:text-[#34D399] flex flex-wrap items-center justify-between gap-1">
                <span>I₁ (1ν)</span>
                <span className="font-normal text-[#6B7E77] dark:text-[#8CA098]">
                  {lang === 'ro' ? 'Fundam.' : 'Fund.'}
                </span>
              </div>
              <div className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words">
                {formatCurrent(spectrum.fundamentalRmsA, unitSystem)}
              </div>
            </div>

            <div className="rounded-xl border border-[#F2DFB8] dark:border-[#523F1A] bg-white dark:bg-[#141F1C] p-2.5 min-h-[78px] min-w-0 flex flex-col justify-between gap-1">
              <div className="text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24] flex flex-wrap items-center justify-between gap-1">
                <span>THD</span>
                <span className="font-normal text-[#6B7E77] dark:text-[#8CA098]">
                  {lang === 'ro' ? 'Distorsiune' : 'Distortion'}
                </span>
              </div>
              <div className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words">
                {spectrum.thdPercent.toFixed(1)}%
              </div>
            </div>

            <div className="rounded-xl border border-[#DDD6FE] dark:border-[#4C1D95] bg-white dark:bg-[#141F1C] p-2.5 min-h-[78px] min-w-0 flex flex-col justify-between gap-1">
              <div className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#C084FC] flex flex-wrap items-center justify-between gap-1">
                <span>PF real</span>
                <span className="font-normal text-[#6B7E77] dark:text-[#8CA098]">
                  cos φ₁·kd
                </span>
              </div>
              <div className="font-display font-bold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words">
                {spectrum.truePowerFactor.toFixed(3)}
              </div>
            </div>
          </div>

          {/* Time-Domain Distorted Waveform Preview (i(t) vs fundamental i₁(t)) */}
          <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-2.5 min-h-[106px] flex flex-col justify-between gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[#23322D] dark:text-[#E8EFEA]">
                {lang === 'ro' ? 'Forma de undă i(t) vs. fundamentala i₁(t)' : 'Waveform i(t) vs. fundamental i₁(t)'}
              </span>
              <div className="flex items-center gap-2 shrink-0 text-[10px]">
                <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FBBF24] font-semibold">
                  <span className="w-2.5 h-0.5 bg-[#F59E0B] inline-block" /> i(t)
                </span>
                <span className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#34D399] font-semibold">
                  <span className="w-2.5 h-0.5 border-t border-dashed border-[#10B981] inline-block" /> i₁(t)
                </span>
              </div>
            </div>

            <svg viewBox={`0 0 ${waveW} ${waveH}`} className="w-full h-[54px] shrink-0">
              <line
                x1="6"
                y1={waveH / 2}
                x2={waveW - 6}
                y2={waveH / 2}
                className="stroke-[#CBD5E1] dark:stroke-[#385249]"
                strokeWidth="1"
              />
              <path
                d={fundWavePath}
                fill="none"
                stroke="#10B981"
                strokeWidth="1.5"
                strokeDasharray="4 2"
              />
              <path
                d={distortedPath}
                fill="none"
                stroke="#F59E0B"
                strokeWidth={boardMode ? 2.4 : 2}
              />
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-[#5A6C65] dark:text-[#98ABA3]">
              <span>
                Iᵣₘₛ = <strong className="text-[#14201C] dark:text-[#E8EFEA]">{formatCurrent(spectrum.totalRmsA, unitSystem)}</strong>
              </span>
              <span className="shrink-0">
                k₍d₎ = 1/√(1+THD²) = <strong className="text-[#7C3AED] dark:text-[#C084FC]">{spectrum.distortionFactor.toFixed(3)}</strong>
              </span>
            </div>
          </div>

          {/* Nonlinear Load Selector + Distortion Level + Explanation */}
          <div className="bg-white dark:bg-[#141F1C] rounded-xl border border-[#E2E8E5] dark:border-[#263832] p-2.5 min-h-[106px] flex flex-col justify-between gap-2">
            <div className="grid grid-cols-4 gap-1 shrink-0">
              {LOAD_MODES.map((mode) => {
                const active = nonlinearMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setNonlinearMode(mode.id);
                    }}
                    className={`py-1 px-1 rounded-md border text-[10px] font-semibold whitespace-normal leading-tight cursor-pointer transition-colors ${
                      active
                        ? 'border-[#115E4B] dark:border-[#34D399] bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7]'
                        : 'border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] text-[#4C5E57] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-white'
                    }`}
                  >
                    {lang === 'ro' ? mode.labelRo : mode.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-semibold text-[#4C5E57] dark:text-[#98ABA3] whitespace-nowrap">
                {lang === 'ro' ? 'Neliniaritate:' : 'Nonlinearity:'}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={nonlinearMode === 'linear'}
                value={nonlinearMode === 'linear' ? 0 : distortionPct}
                onChange={(e) => setDistortionPct(parseInt(e.target.value, 10))}
                className="praxis-slider flex-1 disabled:opacity-40"
                aria-label={lang === 'ro' ? 'Nivel neliniaritate' : 'Nonlinearity level'}
              />
              <span className="font-mono text-[10px] font-bold w-8 text-right tabular-nums text-[#14201C] dark:text-[#E8EFEA] shrink-0">
                {nonlinearMode === 'linear' ? '0%' : `${distortionPct}%`}
              </span>
            </div>

            <p className="text-[10.5px] leading-snug text-[#4C5E57] dark:text-[#98ABA3] break-words">
              {lang === 'ro' ? activeModeMeta.hintRo : activeModeMeta.hintEn}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
