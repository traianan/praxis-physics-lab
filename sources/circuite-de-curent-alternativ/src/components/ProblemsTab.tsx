import React, { useMemo, useState } from 'react';
import {
  Calculator,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  Plus,
  Trash2,
} from 'lucide-react';
import { SOLVED_EXERCISES } from '../data/lessonData';
import { CircuitTopology, Language, SimulationParams } from '../types/circuit';
import {
  computeCircuitMetrics,
  computeEquivalentResistance,
  formatCurrent,
  formatOhm,
  ResistorNetworkMode,
} from '../utils/physics';
import { soundEngine } from '../utils/sound';

interface ProblemsTabProps {
  lang: Language;
  onLaunchPreset: (preset: SimulationParams) => void;
}

export const ProblemsTab: React.FC<ProblemsTabProps> = ({ lang, onLaunchPreset }) => {
  const [activePanel, setActivePanel] = useState<'calculator' | 'examples'>('calculator');
  const [calcMode, setCalcMode] = useState<'resistors' | 'impedance'>('resistors');

  // Equivalent Resistance Calculator State
  const [resMode, setResMode] = useState<ResistorNetworkMode>('series');
  const [resistors, setResistors] = useState<number[]>([100, 200, 150]);
  const [resVoltage, setResVoltage] = useState<number>(12);

  // Equivalent Impedance RLC Calculator State
  const [impTopology, setImpTopology] = useState<'rlc-series' | 'rlc-parallel'>('rlc-series');
  const [impR, setImpR] = useState<number>(200);
  const [impL, setImpL] = useState<number>(35);
  const [impC, setImpC] = useState<number>(122);
  const [impFreq, setImpFreq] = useState<number>(50);
  const [impU, setImpU] = useState<number>(220);

  // Solved exercises accordion state
  const [openExerciseId, setOpenExerciseId] = useState<string>('ex-2-1-1');

  const resResult = useMemo(
    () => computeEquivalentResistance(resMode, resistors),
    [resMode, resistors]
  );
  const resCurrent = resResult.rEq > 0 ? resVoltage / resResult.rEq : 0;

  const impParams: SimulationParams = useMemo(
    () => ({
      topology: impTopology as CircuitTopology,
      voltageRms: impU,
      frequencyHz: impFreq,
      resistanceOhm: impR,
      inductanceMh: impL,
      capacitanceUf: impC,
      isOpenCircuit: false,
    }),
    [impTopology, impU, impFreq, impR, impL, impC]
  );
  const impMetrics = useMemo(() => computeCircuitMetrics(impParams), [impParams]);

  const addResistor = () => {
    if (resistors.length >= 5) return;
    soundEngine.playClick();
    setResistors([...resistors, 100]);
  };

  const removeResistor = (idx: number) => {
    if (resistors.length <= 2) return;
    soundEngine.playClick();
    setResistors(resistors.filter((_, i) => i !== idx));
  };

  const updateResistor = (idx: number, val: number) => {
    const safe = Math.max(0.1, Number.isFinite(val) ? val : 1);
    setResistors(resistors.map((r, i) => (i === idx ? safe : r)));
  };

  const parallelDiagramHeight = 120;
  const parallelRowGap = 84 / Math.max(1, resistors.length - 1);
  const parallelFirstY = 18;

  return (
    <div className="space-y-5">
      <nav className="flex flex-wrap gap-2" role="tablist" aria-label={lang === 'ro' ? 'Instrumente și probleme' : 'Tools and problems'}>
        <button type="button" role="tab" aria-selected={activePanel === 'calculator'} onClick={() => setActivePanel('calculator')} className={`min-h-[48px] rounded-xl border px-4 font-semibold ${activePanel === 'calculator' ? 'border-[#115E4B] bg-[#115E4B] text-white' : 'border-[#DCE3DF] bg-white dark:border-[#263832] dark:bg-[#141F1C]'}`}>
          {lang === 'ro' ? 'Calculatoare' : 'Calculators'}
        </button>
        <button type="button" role="tab" aria-selected={activePanel === 'examples'} onClick={() => setActivePanel('examples')} className={`min-h-[48px] rounded-xl border px-4 font-semibold ${activePanel === 'examples' ? 'border-[#115E4B] bg-[#115E4B] text-white' : 'border-[#DCE3DF] bg-white dark:border-[#263832] dark:bg-[#141F1C]'}`}>
          {lang === 'ro' ? `Probleme rezolvate (${SOLVED_EXERCISES.length})` : `Solved problems (${SOLVED_EXERCISES.length})`}
        </button>
      </nav>
      {activePanel === 'calculator' && (
      <section className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#ECEFEA] dark:border-[#243630]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#E8F3EE] dark:bg-[#15362C] text-[#115E4B] dark:text-[#34D399] flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#14201C] dark:text-[#E8EFEA]">
                {lang === 'ro'
                  ? 'Calculator de rezistență și impedanță echivalentă'
                  : 'Equivalent Resistance & Impedance Calculator'}
              </h2>
              <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                {lang === 'ro'
                  ? 'Calculează grupări de rezistoare (serie, paralel, mixt) și impedanța echivalentă RLC.'
                  : 'Compute resistor networks (series, parallel, mixed) and RLC equivalent impedance.'}
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 bg-[#E9EEEB] dark:bg-[#1A2723] rounded-xl self-start">
            <button
              type="button"
              aria-pressed={calcMode === 'resistors'}
              onClick={() => {
                soundEngine.playClick();
                setCalcMode('resistors');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                calcMode === 'resistors'
                  ? 'bg-[#115E4B] text-white shadow-xs'
                  : 'text-[#31433C] dark:text-[#98ABA3] hover:text-[#115E4B] dark:hover:text-white'
              }`}
            >
              {lang === 'ro' ? 'Rezistență echivalentă (R)' : 'Equivalent Resistance (R)'}
            </button>
            <button
              type="button"
              aria-pressed={calcMode === 'impedance'}
              onClick={() => {
                soundEngine.playClick();
                setCalcMode('impedance');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                calcMode === 'impedance'
                  ? 'bg-[#115E4B] text-white shadow-xs'
                  : 'text-[#31433C] dark:text-[#98ABA3] hover:text-[#115E4B] dark:hover:text-white'
              }`}
            >
              {lang === 'ro' ? 'Impedanță RLC (Z)' : 'RLC Impedance (Z)'}
            </button>
          </div>
        </div>

        {calcMode === 'resistors' ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-5 items-start">
            {/* Inputs & Topology */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#3C4E47] dark:text-[#C4D3CC] mr-1">
                  {lang === 'ro' ? 'Grupare:' : 'Connection:'}
                </span>
                {[
                  { id: 'series' as ResistorNetworkMode, ro: 'Serie', en: 'Series' },
                  { id: 'parallel' as ResistorNetworkMode, ro: 'Paralel', en: 'Parallel' },
                  { id: 'mixed' as ResistorNetworkMode, ro: 'Mixt (R₁ ∥ R₂) + R₃…', en: 'Mixed (R1 ∥ R2) + R3…' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={resMode === m.id}
                    onClick={() => {
                      soundEngine.playClick();
                      setResMode(m.id);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer min-h-[38px] ${
                      resMode === m.id
                        ? 'bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] border-[#115E4B] dark:border-[#34D399]'
                        : 'bg-[#FAFBF9] dark:bg-[#192622] text-[#3C4E47] dark:text-[#C4D3CC] border-[#D7E0DB] dark:border-[#2A3C35] hover:bg-white dark:hover:bg-[#22332D]'
                    }`}
                  >
                    {lang === 'ro' ? m.ro : m.en}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {resistors.map((val, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622]"
                  >
                    <span className="font-mono text-xs font-bold text-[#115E4B] dark:text-[#34D399] w-8">
                      R{idx + 1}
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={1000}
                      step={1}
                      value={val}
                      onChange={(e) => updateResistor(idx, parseFloat(e.target.value))}
                      className="praxis-slider flex-1"
                      aria-label={`Rezistor R${idx + 1}`}
                    />
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0.1}
                        max={100000}
                        step={1}
                        value={val}
                        onChange={(e) => updateResistor(idx, parseFloat(e.target.value))}
                        className="w-20 px-2 py-1.5 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#141F1C] text-[#14201C] dark:text-[#E8EFEA] text-right font-mono text-xs font-semibold"
                        aria-label={`Valoare R${idx + 1} în ohmi`}
                      />
                      <span className="text-xs font-mono text-[#5A6C65] dark:text-[#98ABA3]">Ω</span>
                    </div>
                    {resistors.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeResistor(idx)}
                        className="p-2 rounded-lg text-[#B91C1C] dark:text-[#F87171] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        aria-label={`Șterge R${idx + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={addResistor}
                  disabled={resistors.length >= 5}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] disabled:opacity-40 text-xs font-semibold text-[#14201C] dark:text-[#E8EFEA] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ro' ? 'Adaugă rezistor (max 5)' : 'Add resistor (max 5)'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-[#3C4E47] dark:text-[#C4D3CC]">
                    {lang === 'ro' ? 'Tensiune sursă U:' : 'Source U:'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={resVoltage}
                    onChange={(e) => setResVoltage(Math.max(0.1, parseFloat(e.target.value) || 0))}
                    className="w-18 px-2 py-1.5 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] text-[#14201C] dark:text-[#E8EFEA] text-right font-mono text-xs font-semibold"
                  />
                  <span className="text-xs font-mono text-[#5A6C65] dark:text-[#98ABA3]">V</span>
                </div>
              </div>
            </div>

            {/* Live Resistor Diagram + Output */}
            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4 space-y-4">
              <div className="text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA]">
                {lang === 'ro' ? 'Schemă echivalentă și rezultate' : 'Network Diagram & Results'}
              </div>

              <svg viewBox={`0 0 360 ${parallelDiagramHeight}`} className="w-full h-28 bg-white dark:bg-[#141F1C] rounded-lg border border-[#E6ECE8] dark:border-[#263832]">
                {resMode === 'series' && (
                  <>
                    <line x1="20" y1="60" x2="340" y2="60" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <circle cx="20" cy="60" r="3.5" className="fill-[#115E4B] dark:fill-[#34D399]" />
                    <circle cx="340" cy="60" r="3.5" className="fill-[#115E4B] dark:fill-[#34D399]" />
                    {resistors.map((r, i) => {
                      const span = 280 / resistors.length;
                      const x = 40 + i * span + (span - 44) / 2;
                      return (
                        <g key={i}>
                          <rect x={x} y="48" width="44" height="24" rx="3" className="fill-[#FFFDF9] dark:fill-[#1B2925] stroke-[#115E4B] dark:stroke-[#34D399]" strokeWidth="2" />
                          <text x={x + 22} y="64" textAnchor="middle" fontSize="10" fontWeight="700" className="fill-[#14201C] dark:fill-[#E8EFEA]">
                            R{i + 1}
                          </text>
                          <text x={x + 22} y="41" textAnchor="middle" fontSize="9" className="font-mono fill-[#5A6C65] dark:fill-[#98ABA3]">
                            {r}Ω
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}

                {resMode === 'parallel' && (
                  <>
                    <line x1="25" y1="60" x2="80" y2="60" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <line x1="280" y1="60" x2="335" y2="60" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <line x1="80" y1={parallelFirstY} x2="80" y2={parallelFirstY + (resistors.length - 1) * parallelRowGap} className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <line x1="280" y1={parallelFirstY} x2="280" y2={parallelFirstY + (resistors.length - 1) * parallelRowGap} className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    {resistors.map((r, i) => {
                      const y = parallelFirstY + i * parallelRowGap;
                      return (
                        <g key={i}>
                          <line x1="80" y1={y} x2="112" y2={y} className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="1.6" />
                          <rect x="112" y={y - 8} width="48" height="16" rx="3" className="fill-[#FFFDF9] dark:fill-[#1B2925] stroke-[#115E4B] dark:stroke-[#34D399]" strokeWidth="1.8" />
                          <text x="136" y={y + 3} textAnchor="middle" fontSize="9" fontWeight="700" className="font-mono fill-[#14201C] dark:fill-[#E8EFEA]">
                            R{i + 1}
                          </text>
                          <line x1="160" y1={y} x2="178" y2={y} className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="1.6" />
                          <rect x="178" y={y - 8} width="54" height="16" rx="3" className="fill-[#F5F7F5] dark:fill-[#17231F] stroke-[#BCC9C2] dark:stroke-[#52645C]" strokeWidth="1" />
                          <text x="205" y={y + 3} textAnchor="middle" fontSize="8" className="font-mono fill-[#5A6C65] dark:fill-[#C4D3CC]">
                            {r} Ω
                          </text>
                          <line x1="232" y1={y} x2="280" y2={y} className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="1.6" />
                        </g>
                      );
                    })}
                  </>
                )}

                {resMode === 'mixed' && (
                  <>
                    {/* R1 || R2 block + tail resistors */}
                    <line x1="20" y1="60" x2="55" y2="60" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <line x1="55" y1="34" x2="55" y2="86" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <line x1="165" y1="34" x2="165" y2="86" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    <line x1="55" y1="34" x2="165" y2="34" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="1.8" />
                    <line x1="55" y1="86" x2="165" y2="86" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="1.8" />
                    <rect x="85" y="24" width="50" height="20" rx="3" className="fill-[#FFFDF9] dark:fill-[#1B2925] stroke-[#115E4B] dark:stroke-[#34D399]" strokeWidth="1.8" />
                    <text x="110" y="38" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-[#14201C] dark:fill-[#E8EFEA]">R1</text>
                    <text x="110" y="19" textAnchor="middle" fontSize="8" className="font-mono fill-[#5A6C65] dark:fill-[#98ABA3]">{resistors[0]} Ω</text>
                    <rect x="85" y="76" width="50" height="20" rx="3" className="fill-[#FFFDF9] dark:fill-[#1B2925] stroke-[#115E4B] dark:stroke-[#34D399]" strokeWidth="1.8" />
                    <text x="110" y="90" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-[#14201C] dark:fill-[#E8EFEA]">R2</text>
                    <text x="110" y="71" textAnchor="middle" fontSize="8" className="font-mono fill-[#5A6C65] dark:fill-[#98ABA3]">{resistors[1]} Ω</text>

                    <line x1="165" y1="60" x2="340" y2="60" className="stroke-[#1E2D28] dark:stroke-[#C9D7D1]" strokeWidth="2" />
                    {resistors.slice(2).map((r, i) => {
                      const x = 185 + i * 52;
                      return (
                        <g key={i}>
                          <rect x={x} y="49" width="44" height="22" rx="3" className="fill-[#FFFDF9] dark:fill-[#1B2925] stroke-[#D97706] dark:stroke-[#FBBF24]" strokeWidth="1.8" />
                          <text x={x + 22} y="64" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-[#14201C] dark:fill-[#E8EFEA]">
                            R{i + 3}
                          </text>
                          <text x={x + 22} y="42" textAnchor="middle" fontSize="8" className="font-mono fill-[#5A6C65] dark:fill-[#98ABA3]">
                            {r}Ω
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>

              <div className="rounded-xl bg-white dark:bg-[#141F1C] border border-[#DCE3DF] dark:border-[#263832] p-3.5 space-y-2">
                <div className="text-xs font-mono text-[#4C5E57] dark:text-[#C4D3CC] break-words">
                  Rech = {resResult.formulaText}
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#ECEFEA] dark:border-[#243630]">
                  <div>
                    <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block">
                      {lang === 'ro' ? 'Rezistență echivalentă' : 'Equivalent Resistance'}
                    </span>
                    <strong className="font-display font-bold text-xl text-[#115E4B] dark:text-[#34D399] tabular-nums">
                      {formatOhm(resResult.rEq)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block">
                      {lang === 'ro' ? 'Curent total (I = U/Rech)' : 'Total Current'}
                    </span>
                    <strong className="font-display font-bold text-xl text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                      {formatCurrent(resCurrent)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-5 items-start">
            {/* RLC Impedance Inputs */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#3C4E47] dark:text-[#C4D3CC]">
                  {lang === 'ro' ? 'Topologie RLC:' : 'RLC Topology:'}
                </span>
                <button
                  type="button"
                  aria-pressed={impTopology === 'rlc-series'}
                  onClick={() => setImpTopology('rlc-series')}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    impTopology === 'rlc-series'
                      ? 'bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] border-[#115E4B] dark:border-[#245948]'
                      : 'bg-[#FAFBF9] dark:bg-[#192622] text-[#3C4E47] dark:text-[#C4D3CC] border-[#D7E0DB] dark:border-[#2A3C35]'
                  }`}
                >
                  RLC Serie
                </button>
                <button
                  type="button"
                  aria-pressed={impTopology === 'rlc-parallel'}
                  onClick={() => setImpTopology('rlc-parallel')}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    impTopology === 'rlc-parallel'
                      ? 'bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] border-[#115E4B] dark:border-[#245948]'
                      : 'bg-[#FAFBF9] dark:bg-[#192622] text-[#3C4E47] dark:text-[#C4D3CC] border-[#D7E0DB] dark:border-[#2A3C35]'
                  }`}
                >
                  RLC Paralel
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: 'R (Ω)', val: impR, set: setImpR, min: 1 },
                  { label: 'L (mH)', val: impL, set: setImpL, min: 0.1 },
                  { label: 'C (μF)', val: impC, set: setImpC, min: 0.01 },
                  { label: 'ν (Hz)', val: impFreq, set: setImpFreq, min: 1 },
                  { label: 'U (V)', val: impU, set: setImpU, min: 1 },
                ].map((f) => (
                  <label key={f.label} className="block space-y-1">
                    <span className="text-xs font-medium text-[#3C4E47] dark:text-[#C4D3CC]">{f.label}</span>
                    <input
                      type="number"
                      min={f.min}
                      step="any"
                      value={f.val}
                      onChange={(e) => f.set(Math.max(f.min, parseFloat(e.target.value) || f.min))}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] text-[#14201C] dark:text-[#E8EFEA] font-mono text-sm font-semibold focus:outline-2 focus:outline-[#115E4B] dark:focus:outline-[#34D399]"
                    />
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onLaunchPreset(impParams)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#115E4B] dark:bg-[#197A60] text-white text-xs font-semibold hover:bg-[#0D4C3C] dark:hover:bg-[#146550] cursor-pointer transition-colors"
              >
                <FlaskConical className="w-4 h-4" />
                <span>
                  {lang === 'ro' ? 'Simulează aceste valori în timp real' : 'Simulate in real time'}
                </span>
              </button>
            </div>

            {/* RLC Impedance Computed Readout */}
            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4 space-y-3">
              <div className="text-xs font-mono text-[#4C5E57] dark:text-[#C4D3CC] space-y-1">
                <div>ω = 2πν = {impMetrics.omega.toFixed(2)} rad/s</div>
                <div>XL = ω·L = {impMetrics.xl.toFixed(2)} Ω | XC = 1/(ω·C) = {impMetrics.xc.toFixed(2)} Ω</div>
                <div>
                  {impTopology === 'rlc-series'
                    ? `Z = √[R² + (XL − XC)²] = ${impMetrics.impedance.toFixed(2)} Ω`
                    : `Z = 1 / √[(1/R)² + (1/XC − 1/XL)²] = ${impMetrics.impedance.toFixed(2)} Ω`}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#E4EAE7] dark:border-[#243630]">
                <div className="bg-white dark:bg-[#141F1C] p-2.5 rounded-lg border border-[#E2E8E5] dark:border-[#263832]">
                  <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block">Z echivalent</span>
                  <strong className="font-mono text-sm text-[#115E4B] dark:text-[#34D399]">
                    {formatOhm(impMetrics.impedance)}
                  </strong>
                </div>
                <div className="bg-white dark:bg-[#141F1C] p-2.5 rounded-lg border border-[#E2E8E5] dark:border-[#263832]">
                  <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block">Curent I</span>
                  <strong className="font-mono text-sm text-[#B45309] dark:text-[#FBBF24]">
                    {formatCurrent(impMetrics.currentRms)}
                  </strong>
                </div>
                <div className="bg-white dark:bg-[#141F1C] p-2.5 rounded-lg border border-[#E2E8E5] dark:border-[#263832]">
                  <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block">Defazaj φ</span>
                  <strong className="font-mono text-sm text-[#0369A1] dark:text-[#38BDF8]">
                    {impMetrics.phaseDeg.toFixed(1)}°
                  </strong>
                </div>
                <div className="bg-white dark:bg-[#141F1C] p-2.5 rounded-lg border border-[#E2E8E5] dark:border-[#263832]">
                  <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block">Frecvență ν₀</span>
                  <strong className="font-mono text-sm text-[#14201C] dark:text-[#E8EFEA]">
                    {impMetrics.resonanceFreqHz.toFixed(1)} Hz
                  </strong>
                </div>
                <div className="bg-white dark:bg-[#141F1C] p-2.5 rounded-lg border border-[#E2E8E5] dark:border-[#263832]">
                  <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block">Putere P</span>
                  <strong className="font-mono text-sm text-[#0F766E] dark:text-[#2DD4BF]">
                    {impMetrics.activePowerW.toFixed(1)} W
                  </strong>
                </div>
                <div className="bg-white dark:bg-[#141F1C] p-2.5 rounded-lg border border-[#E2E8E5] dark:border-[#263832]">
                  <span className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3] block">Factor cos φ</span>
                  <strong className="font-mono text-sm text-[#7C3AED] dark:text-[#C084FC]">
                    {impMetrics.powerFactor.toFixed(3)}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
      )}

      {/* Practical Solved Examples from Textbook */}
      {activePanel === 'examples' && (
      <section className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="font-display font-bold text-lg sm:text-xl text-[#14201C] dark:text-[#E8EFEA]">
            {lang === 'ro'
              ? 'Exemple practice și probleme rezolvate (Garabet–Mantea)'
              : 'Practical Examples & Solved Exercises'}
          </h2>
          <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3] mt-0.5">
            {lang === 'ro'
              ? 'Deschide rezolvarea pas cu pas și testează datele problemei direct în simulatorul de circuit.'
              : 'Reveal step-by-step solutions and load any problem directly into the simulator.'}
          </p>
        </div>

        <div className="space-y-3">
          {SOLVED_EXERCISES.map((ex) => {
            const isOpen = openExerciseId === ex.id;
            return (
              <div
                key={ex.id}
                className="rounded-xl border border-[#DCE3DF] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] overflow-hidden"
              >
                <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setOpenExerciseId(isOpen ? '' : ex.id);
                    }}
                    className="flex items-center gap-2 text-left cursor-pointer"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#115E4B] dark:text-[#34D399] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#115E4B] dark:text-[#34D399] shrink-0" />
                    )}
                    <div>
                      <span className="text-xs font-mono font-bold text-[#115E4B] dark:text-[#34D399] mr-2">
                        {ex.code}
                      </span>
                      <span className="font-display font-semibold text-sm sm:text-base text-[#14201C] dark:text-[#E8EFEA]">
                        {lang === 'ro' ? ex.titleRo : ex.titleEn}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onLaunchPreset(ex.preset)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] hover:bg-[#D8ECE3] dark:hover:bg-[#1C4539] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>{lang === 'ro' ? 'Simulează în laborator' : 'Simulate in lab'}</span>
                  </button>
                </div>

                {isOpen && (
                  <div className="px-4 pb-4 pt-3 border-t border-[#E6ECE8] dark:border-[#243630] bg-white dark:bg-[#141F1C] space-y-3">
                    <p className="text-sm text-[#2A3A34] dark:text-[#D5E1DC] leading-relaxed">
                      {lang === 'ro' ? ex.statementRo : ex.statementEn}
                    </p>

                    <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-3.5 space-y-1.5 font-mono text-xs text-[#23322D] dark:text-[#C4D3CC]">
                      {(lang === 'ro' ? ex.stepsRo : ex.stepsEn).map((step, i) => (
                        <div key={i} className="leading-relaxed">
                          {step}
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#115E4B] dark:text-[#34D399]">
                        {lang === 'ro' ? 'Rezultate:' : 'Answers:'}
                      </span>
                      {(lang === 'ro' ? ex.resultsRo : ex.resultsEn).map((r, i) => (
                        <span key={i} className="font-mono text-[#14201C] dark:text-[#E8EFEA]">
                          {i > 0 && <span className="text-[#94A3B8] dark:text-[#5F736B] mr-2">·</span>}
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      )}
    </div>
  );
};
