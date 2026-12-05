import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Cpu,
  Gauge,
  GitBranch,
  HelpCircle,
  Layers,
  XCircle,
  Zap,
} from 'lucide-react';
import { QUICK_CHECKS } from '../data/curriculum';
import { NotationText } from './NotationText';

type TheoryTopic =
  | 'ohm'
  | 'kirchhoff'
  | 'grupari'
  | 'instrumente'
  | 'putere'
  | 'formule'
  | 'verifica';

interface TheorySectionProps {
  onOpenLabPreset: (presetId: string) => void;
}

const TOPICS: { id: TheoryTopic; label: string }[] = [
  { id: 'ohm', label: 'Legea lui Ohm' },
  { id: 'kirchhoff', label: 'Legile lui Kirchhoff' },
  { id: 'grupari', label: 'Gruparea rezistoarelor' },
  { id: 'instrumente', label: 'Instrumente de măsură' },
  { id: 'putere', label: 'Putere și randament' },
  { id: 'formule', label: 'Fișă de formule' },
  { id: 'verifica', label: 'Verifică rapid' },
];

export const TheorySection: React.FC<TheorySectionProps> = ({ onOpenLabPreset }) => {
  const [topic, setTopic] = useState<TheoryTopic>('ohm');
  const [ohmSub, setOhmSub] = useState<'portiune' | 'complet'>('portiune');
  const [kirchSub, setKirchSub] = useState<'noduri' | 'ochiuri'>('noduri');
  const [grupSub, setGrupSub] = useState<'serie' | 'paralel'>('serie');

  // Mini Ohm interactive calculator state
  const [simE, setSimE] = useState(12);
  const [simR, setSimR] = useState(20);
  const [simr, setSimr] = useState(2);

  // Mini resistor grouping calculator
  const [gR1, setGR1] = useState(10);
  const [gR2, setGR2] = useState(20);

  // Quick check answers
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const simI = simE / Math.max(0.1, simR + simr);
  const simU = simE - simI * simr;
  const simP = simU * simI;
  const simEta = (simR / Math.max(0.1, simR + simr)) * 100;

  return (
    <div className="bg-white border border-[#D9E3DD] rounded-2xl p-5 space-y-5">
      {/* Topic Selector Bar — matching Praxis Science Lab */}
      <div className="bg-[#FAFDFB] border border-[#E2EBE5] rounded-xl p-2 flex flex-wrap gap-1.5">
        {TOPICS.map((t) => {
          const active = topic === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopic(t.id)}
              aria-pressed={active}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0E4D3A] text-white'
                  : 'bg-white text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#EAF2ED]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TOPIC 1: LEGEA LUI OHM */}
      {topic === 'ohm' && (
        <div className="space-y-5">
          {/* Sub-tabs */}
          <div className="bg-[#F3F7F4] border border-[#DCE6E0] rounded-xl p-1.5 inline-flex gap-1">
            <button
              type="button"
              onClick={() => setOhmSub('portiune')}
              aria-pressed={ohmSub === 'portiune'}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                ohmSub === 'portiune'
                  ? 'bg-[#0E4D3A] text-white'
                  : 'text-[#1E3A32] hover:bg-white/70'
              }`}
            >
              Porțiune de circuit
            </button>
            <button
              type="button"
              onClick={() => setOhmSub('complet')}
              aria-pressed={ohmSub === 'complet'}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                ohmSub === 'complet'
                  ? 'bg-[#0E4D3A] text-white'
                  : 'text-[#1E3A32] hover:bg-white/70'
              }`}
            >
              Circuit complet (E, r)
            </button>
          </div>

          {ohmSub === 'portiune' ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5">
                <Zap className="w-5 h-5 text-[#0E4D3A] mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-[#142922]">
                    Legea lui Ohm pentru o porțiune de circuit
                  </h2>
                  <p className="text-sm text-[#39544A] mt-1 leading-relaxed">
                    Intensitatea curentului electric care străbate un conductor
                    omogen este direct proporțională cu tensiunea aplicată la
                    bornele sale și invers proporțională cu rezistența electrică:
                    <span className="font-mono font-bold text-[#0E4D3A] ml-1.5">
                      I = U / R
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#5A756B]">
                    Tensiunea electrică
                  </div>
                  <div className="text-base font-bold text-[#142922] mt-1">
                    U (Volt — V)
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5 leading-relaxed">
                    Lucrul mecanic efectuat de câmpul electric pentru a transporta
                    unitatea de sarcină între două puncte ale circuitului.
                  </p>
                </div>

                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#5A756B]">
                    Intensitatea curentului
                  </div>
                  <div className="text-base font-bold text-[#142922] mt-1">
                    I (Amper — A)
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5 leading-relaxed">
                    Sarcina electrică ce traversează secțiunea transversală a
                    conductorului în unitatea de timp: I = Δq / Δt.
                  </p>
                </div>

                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#5A756B]">
                    Rezistența electrică
                  </div>
                  <div className="text-base font-bold text-[#142922] mt-1">
                    R (Ohm — Ω)
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5 leading-relaxed">
                    Măsura opoziției materialului la trecerea purtătorilor de
                    sarcină. Pentru un fir: R = ρ · l / S.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5">
                <Zap className="w-5 h-5 text-[#0E4D3A] mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-[#142922]">
                    Legea lui Ohm pentru întregul circuit
                  </h2>
                  <p className="text-sm text-[#39544A] mt-1 leading-relaxed">
                    O sursă reală are o t.e.m. <span className="font-mono font-semibold">E</span> și
                    o rezistență internă <span className="font-mono font-semibold">r</span>.
                    Curentul din circuit depinde de rezistența totală (R + r):{' '}
                    <span className="font-mono font-bold text-[#0E4D3A]">
                      I = E / (R + r)
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#5A756B]">
                    Tensiunea la borne
                  </div>
                  <div className="text-base font-bold font-mono text-[#142922] mt-1">
                    U = E − I · r
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5 leading-relaxed">
                    Cu cât curentul extras este mai mare, cu atât căderea internă
                    I·r crește, iar tensiunea la borne scade față de E.
                  </p>
                </div>

                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#5A756B]">
                    Mers în gol (Deschis)
                  </div>
                  <div className="text-base font-bold font-mono text-[#142922] mt-1">
                    I = 0 ⇒ U = E
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5 leading-relaxed">
                    Când circuitul exterior este deschis, voltmetrul măsoară
                    direct t.e.m. E a sursei.
                  </p>
                </div>

                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#5A756B]">
                    Curent de scurtcircuit
                  </div>
                  <div className="text-base font-bold font-mono text-[#142922] mt-1">
                    <NotationText text="I_sc = E / r" />
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5 leading-relaxed">
                    Apare când R = 0 Ω. Dacă r este foarte mică, curentul devine
                    periculos de mare și poate distruge sursa.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Embedded Interactive Ohm Explorer */}
          <div className="bg-[#FAFDFB] border border-[#DCE6E0] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[#0E4D3A]" />
                <h3 className="text-sm font-bold text-[#142922]">
                  Experiment rapid: Legea lui Ohm în direct
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenLabPreset('ohm-simplu')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0E4D3A] text-white hover:bg-[#0A3A2B] transition-colors cursor-pointer"
              >
                Testează în Laborator <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#4B665C] font-medium">T.e.m. (E)</span>
                  <span className="font-mono font-bold text-[#0E4D3A]">
                    {simE} V
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={24}
                  step={1}
                  value={simE}
                  onChange={(e) => setSimE(Number(e.target.value))}
                  className="w-full lab-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#4B665C] font-medium">
                    Rezistență sarcină (R)
                  </span>
                  <span className="font-mono font-bold text-[#0E4D3A]">
                    {simR} Ω
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={60}
                  step={1}
                  value={simR}
                  onChange={(e) => setSimR(Number(e.target.value))}
                  className="w-full lab-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#4B665C] font-medium">
                    Rezistență internă (r)
                  </span>
                  <span className="font-mono font-bold text-[#0E4D3A]">
                    {simr} Ω
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={simr}
                  onChange={(e) => setSimr(Number(e.target.value))}
                  className="w-full lab-slider"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 font-mono tabular-nums">
              <div className="bg-white border border-[#E2EBE5] rounded-lg p-2.5">
                <div className="text-[11px] font-sans text-[#5A756B]">
                  Curent I = E/(R+r)
                </div>
                <div className="text-base font-bold text-[#0E4D3A]">
                  {simI.toFixed(2)} A
                </div>
              </div>
              <div className="bg-white border border-[#E2EBE5] rounded-lg p-2.5">
                <div className="text-[11px] font-sans text-[#5A756B]">
                  Tensiune borne U
                </div>
                <div className="text-base font-bold text-blue-800">
                  {simU.toFixed(2)} V
                </div>
              </div>
              <div className="bg-white border border-[#E2EBE5] rounded-lg p-2.5">
                <div className="text-[11px] font-sans text-[#5A756B]">
                  Putere utilă P
                </div>
                <div className="text-base font-bold text-amber-700">
                  {simP.toFixed(2)} W
                </div>
              </div>
              <div className="bg-white border border-[#E2EBE5] rounded-lg p-2.5">
                <div className="text-[11px] font-sans text-[#5A756B]">
                  Randament η
                </div>
                <div className="text-base font-bold text-[#142922]">
                  {simEta.toFixed(1)} %
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOPIC 2: LEGILE LUI KIRCHHOFF */}
      {topic === 'kirchhoff' && (
        <div className="space-y-5">
          <div className="bg-[#F3F7F4] border border-[#DCE6E0] rounded-xl p-1.5 inline-flex gap-1">
            <button
              type="button"
              onClick={() => setKirchSub('noduri')}
              aria-pressed={kirchSub === 'noduri'}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                kirchSub === 'noduri'
                  ? 'bg-[#0E4D3A] text-white'
                  : 'text-[#1E3A32] hover:bg-white/70'
              }`}
            >
              Legea I — a nodurilor
            </button>
            <button
              type="button"
              onClick={() => setKirchSub('ochiuri')}
              aria-pressed={kirchSub === 'ochiuri'}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                kirchSub === 'ochiuri'
                  ? 'bg-[#0E4D3A] text-white'
                  : 'text-[#1E3A32] hover:bg-white/70'
              }`}
            >
              Legea a II-a — a ochiurilor
            </button>
          </div>

          {kirchSub === 'noduri' ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-7 space-y-3">
                <div className="flex items-start gap-2.5">
                  <GitBranch className="w-5 h-5 text-[#0E4D3A] mt-0.5 shrink-0" />
                  <div>
                    <h2 className="text-lg font-bold text-[#142922]">
                      Legea I a lui Kirchhoff (Legea nodurilor)
                    </h2>
                    <p className="text-sm text-[#39544A] mt-1 leading-relaxed">
                      Un <strong>nod</strong> este un punct al rețelei unde se
                      întâlnesc cel puțin 3 conductoare. În regim staționar,
                      suma intensităților curenților care intră într-un nod este
                      egală cu suma intensităților curenților care ies din acel
                      nod:
                    </p>
                  </div>
                </div>

                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4 font-mono text-sm font-bold text-[#0E4D3A]">
                  <NotationText text="∑ I_intră = ∑ I_iese ⇔ ∑ I_k = 0" />
                </div>

                <p className="text-xs text-[#4B665C] leading-relaxed">
                  <strong>Semnificație fizică:</strong> Exprimă{' '}
                  <em>legea conservării sarcinii electrice</em> — sarcina nu se
                  poate acumula sau pierde într-un nod. Dacă o rețea are N
                  noduri, se pot scrie N − 1 ecuații independente.
                </p>

                <button
                  type="button"
                  onClick={() => onOpenLabPreset('paralel')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0E4D3A] text-white hover:bg-[#0A3A2B] cursor-pointer"
                >
                  Verifică nodurile în Laborator{' '}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="md:col-span-5 bg-[#FAFDFB] border border-[#E2EBE5] rounded-xl p-4 flex flex-col items-center">
                <svg viewBox="0 0 260 170" className="w-full max-w-[260px]">
                  <line x1="25" y1="85" x2="130" y2="85" stroke="#0E4D3A" strokeWidth="3" />
                  <line x1="130" y1="85" x2="225" y2="35" stroke="#1D4ED8" strokeWidth="3" />
                  <line x1="130" y1="85" x2="225" y2="135" stroke="#D97706" strokeWidth="3" />
                  <circle cx="130" cy="85" r="7" fill="#0E4D3A" />
                  {/* Arrows */}
                  <polygon points="88,79 102,85 88,91" fill="#0E4D3A" />
                  <polygon points="182,51 196,50 187,62" fill="#1D4ED8" />
                  <polygon points="187,108 196,120 182,119" fill="#D97706" />
                  <text x="55" y="72" fontSize="12" fontWeight="700" fill="#0E4D3A" fontFamily="JetBrains Mono, monospace">
                    I₁ = 0.9A
                  </text>
                  <text x="165" y="32" fontSize="11" fontWeight="700" fill="#1D4ED8" fontFamily="JetBrains Mono, monospace">
                    I₂ = 0.6A
                  </text>
                  <text x="165" y="152" fontSize="11" fontWeight="700" fill="#D97706" fontFamily="JetBrains Mono, monospace">
                    I₃ = 0.3A
                  </text>
                  <text x="115" y="112" fontSize="10" fill="#4B665C">Nod</text>
                </svg>
                <span className="text-xs font-mono text-[#4B665C] mt-1">
                  I₁ = I₂ + I₃ (0.9 A = 0.6 A + 0.3 A)
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5">
                <GitBranch className="w-5 h-5 text-[#0E4D3A] mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-[#142922]">
                    Legea a II-a a lui Kirchhoff (Legea ochiurilor)
                  </h2>
                  <p className="text-sm text-[#39544A] mt-1 leading-relaxed">
                    De-a lungul oricărui contur închis (<strong>ochi de rețea</strong>),
                    suma algebrică a t.e.m. este egală cu suma algebrică a
                    căderilor de tensiune pe toate rezistențele din ochi:
                  </p>
                </div>
              </div>

              <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4 font-mono text-sm font-bold text-[#0E4D3A]">
                <NotationText text="∑ E_k = ∑ I_j · R_j" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#5A756B]">
                    Pasul 1: Sensul de parcurgere
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5 leading-relaxed">
                    Alege arbitrar un sens de parcurgere pentru fiecare ochi
                    (orar sau antiorar) și un sens presupus pentru curenți.
                  </p>
                </div>
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#5A756B]">
                    Pasul 2: Regula semnelor
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5 leading-relaxed">
                    E este (+) dacă sensul de parcurgere merge de la (−) la (+)
                    prin sursă; I·R este (+) dacă sensul curentului coincide cu
                    cel al ochiului.
                  </p>
                </div>
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-[#5A756B]">
                    Semnificație fizică
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5 leading-relaxed">
                    Exprimă <em>legea conservării energiei</em> în câmp
                    electrostatic: lucrul mecanic pe un contur închis este nul.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenLabPreset('kirchhoff-2-ochiuri')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0E4D3A] text-white hover:bg-[#0A3A2B] cursor-pointer"
              >
                Deschide rețeaua Kirchhoff cu 2 ochiuri{' '}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* TOPIC 3: GRUPAREA REZISTOARELOR */}
      {topic === 'grupari' && (
        <div className="space-y-5">
          <div className="bg-[#F3F7F4] border border-[#DCE6E0] rounded-xl p-1.5 inline-flex gap-1">
            <button
              type="button"
              onClick={() => setGrupSub('serie')}
              aria-pressed={grupSub === 'serie'}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                grupSub === 'serie'
                  ? 'bg-[#0E4D3A] text-white'
                  : 'text-[#1E3A32] hover:bg-white/70'
              }`}
            >
              Gruparea în serie
            </button>
            <button
              type="button"
              onClick={() => setGrupSub('paralel')}
              aria-pressed={grupSub === 'paralel'}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                grupSub === 'paralel'
                  ? 'bg-[#0E4D3A] text-white'
                  : 'text-[#1E3A32] hover:bg-white/70'
              }`}
            >
              Gruparea în paralel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {grupSub === 'serie' ? (
              <>
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold uppercase text-[#5A756B]">
                    Intensitatea curentului
                  </div>
                  <div className="text-base font-bold font-mono text-[#142922] mt-1">
                    <NotationText text="I = I₁ = I₂ = ... = I_n" />
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5">
                    Același curent trece succesiv prin fiecare rezistor.
                  </p>
                </div>
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold uppercase text-[#5A756B]">
                    Tensiunea totală
                  </div>
                  <div className="text-base font-bold font-mono text-[#142922] mt-1">
                    <NotationText text="U = U₁ + U₂ + ... + U_n" />
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5">
                    Tensiunea se împarte proporțional cu rezistențele (divizor de
                    tensiune).
                  </p>
                </div>
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold uppercase text-[#5A756B]">
                    Rezistența echivalentă
                  </div>
                  <div className="text-base font-bold font-mono text-[#0E4D3A] mt-1">
                    <NotationText text="R_ech = R₁ + R₂ + ... + R_n" />
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5">
                    <NotationText text="R_ech este întotdeauna mai mare decât cea mai mare rezistență individuală." />
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold uppercase text-[#5A756B]">
                    Tensiunea la borne
                  </div>
                  <div className="text-base font-bold font-mono text-[#142922] mt-1">
                    <NotationText text="U = U₁ = U₂ = ... = U_n" />
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5">
                    Toate ramurile conectate între aceleași două noduri au aceeași
                    tensiune.
                  </p>
                </div>
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold uppercase text-[#5A756B]">
                    Intensitatea totală
                  </div>
                  <div className="text-base font-bold font-mono text-[#142922] mt-1">
                    <NotationText text="I = I₁ + I₂ + ... + I_n" />
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5">
                    Curentul se ramifică invers proporțional cu rezistențele
                    ramurilor.
                  </p>
                </div>
                <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
                  <div className="text-[11px] font-semibold uppercase text-[#5A756B]">
                    Rezistența echivalentă
                  </div>
                  <div className="text-base font-bold font-mono text-[#0E4D3A] mt-1">
                    <NotationText text="1/R_ech = 1/R₁ + 1/R₂ + ..." />
                  </div>
                  <p className="text-xs text-[#4B665C] mt-1.5">
                    <NotationText text="R_ech este mai mică decât cea mai mică rezistență din grup." />
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Interactive comparator */}
          <div className="bg-[#FAFDFB] border border-[#DCE6E0] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#0E4D3A]" />
                <h3 className="text-sm font-bold text-[#142922]">
                  Calculator comparativ Serie vs. Paralel
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenLabPreset(grupSub === 'serie' ? 'serie' : 'paralel')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0E4D3A] text-white hover:bg-[#0A3A2B] cursor-pointer"
              >
                Deschide în Laborator <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#4B665C]">Rezistor R₁</span>
                  <span className="font-mono font-bold text-[#0E4D3A]">
                    {gR1} Ω
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={100}
                  value={gR1}
                  onChange={(e) => setGR1(Number(e.target.value))}
                  className="w-full lab-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#4B665C]">Rezistor R₂</span>
                  <span className="font-mono font-bold text-[#0E4D3A]">
                    {gR2} Ω
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={100}
                  value={gR2}
                  onChange={(e) => setGR2(Number(e.target.value))}
                  className="w-full lab-slider"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="bg-white border border-[#E2EBE5] rounded-lg p-3">
                <div className="text-xs font-sans text-[#5A756B]">
                  <NotationText text="R_ech (Serie = R₁ + R₂)" textEn="R_eq (Series = R₁ + R₂)" />
                </div>
                <div className="text-lg font-bold text-[#142922]">
                  {(gR1 + gR2).toFixed(2)} Ω
                </div>
              </div>
              <div className="bg-white border border-[#E2EBE5] rounded-lg p-3">
                <div className="text-xs font-sans text-[#5A756B]">
                  <NotationText text="R_ech (Paralel = R₁·R₂ / (R₁+R₂))" textEn="R_eq (Parallel = R₁·R₂ / (R₁+R₂))" />
                </div>
                <div className="text-lg font-bold text-[#0E4D3A]">
                  {((gR1 * gR2) / (gR1 + gR2)).toFixed(2)} Ω
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOPIC 4: INSTRUMENTE DE MASURA */}
      {topic === 'instrumente' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5">
            <Gauge className="w-5 h-5 text-[#0E4D3A] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-[#142922]">
                Instrumente de măsură în curent continuu
              </h2>
              <p className="text-sm text-[#39544A] mt-1 leading-relaxed">
                Un instrument de măsură ideal nu trebuie să modifice regimul de
                funcționare al circuitului pe care îl măsoară.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4 space-y-2">
              <div className="text-[11px] font-semibold uppercase text-[#0E4D3A]">
                Măsurarea intensității
              </div>
              <h3 className="text-base font-bold text-[#142922]">
                Ampermetrul (A)
              </h3>
              <ul className="text-xs text-[#4B665C] space-y-1.5 list-disc pl-4">
                <li>
                  Se conectează <strong>obligatoriu în serie</strong> pe ramura
                  al cărei curent dorim să îl măsurăm.
                </li>
                <li>
                  <NotationText text="Are rezistență internă foarte mică (ideal r_A → 0 Ω), astfel încât căderea de tensiune pe el să fie neglijabilă." />
                </li>
                <li>
                  <strong>Extinderea domeniului (Șuntul):</strong>{' '}
                  <NotationText text="Se leagă un rezistor de valoare mică R_s în paralel cu instrumentul pentru a devia surplusul de curent: R_s = r_A / (n − 1)." />
                </li>
              </ul>
            </div>

            <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4 space-y-2">
              <div className="text-[11px] font-semibold uppercase text-blue-800">
                Măsurarea tensiunii
              </div>
              <h3 className="text-base font-bold text-[#142922]">
                Voltmetrul (V)
              </h3>
              <ul className="text-xs text-[#4B665C] space-y-1.5 list-disc pl-4">
                <li>
                  Se conectează <strong>obligatoriu în paralel</strong> cu
                  elementul sau porțiunea de circuit analizată.
                </li>
                <li>
                  <NotationText text="Are rezistență internă foarte mare (ideal R_V → ∞), pentru a nu devia curent din ramura principală." />
                </li>
                <li>
                  <strong>Extinderea domeniului (Rezistența adițională):</strong>{' '}
                  <NotationText text="Se leagă un rezistor mare R_ad în serie: R_ad = r_V · (n − 1)." />
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TOPIC 5: PUTERE SI RANDAMENT */}
      {topic === 'putere' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5">
            <Cpu className="w-5 h-5 text-[#0E4D3A] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-[#142922]">
                Puterea electrică, efectul Joule și randamentul
              </h2>
              <p className="text-sm text-[#39544A] mt-1 leading-relaxed">
                Energia electrică cedată de sursă se transformă în căldură
                (efect Joule-Lenz) pe rezistoare și în lucru mecanic/lumină pe
                consumatori.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
              <div className="text-[11px] font-semibold uppercase text-[#5A756B]">
                Puterea disipată (Watt)
              </div>
              <div className="text-base font-bold font-mono text-[#142922] mt-1">
                P = U·I = I²·R = U²/R
              </div>
              <p className="text-xs text-[#4B665C] mt-1.5">
                Reprezintă energia transferată în unitatea de timp (1 W = 1 J/s).
              </p>
            </div>

            <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
              <div className="text-[11px] font-semibold uppercase text-[#5A756B]">
                Legea lui Joule
              </div>
              <div className="text-base font-bold font-mono text-[#142922] mt-1">
                Q = I² · R · Δt
              </div>
              <p className="text-xs text-[#4B665C] mt-1.5">
                Căldura degajată într-un conductor în intervalul de timp Δt.
              </p>
            </div>

            <div className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4">
              <div className="text-[11px] font-semibold uppercase text-[#5A756B]">
                Randamentul sursei
              </div>
              <div className="text-base font-bold font-mono text-[#0E4D3A] mt-1">
                η = U / E = R / (R + r)
              </div>
              <p className="text-xs text-[#4B665C] mt-1.5">
                Transferul maxim de putere are loc la R = r, unde η = 50% și
                <NotationText text="P_max = E² / (4r)." />
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TOPIC 6: FISA DE FORMULE */}
      {topic === 'formule' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#0E4D3A]" />
            <h2 className="text-lg font-bold text-[#142922]">
              Fișă de formule — Electrocinetică (Curent continuu)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {[
              {
                name: 'Intensitatea curentului',
                formula: 'I = Δq / Δt',
                unit: 'A (Amper)',
              },
              {
                name: 'Rezistența conductorului filiform',
                formula: 'R = ρ · l / S',
                unit: 'Ω (Ohm)',
              },
              {
                name: 'Legea lui Ohm (porțiune)',
                formula: 'I = U / R',
                unit: 'U în V, I în A',
              },
              {
                name: 'Legea lui Ohm (circuit complet)',
                formula: 'I = E / (R + r)',
                unit: 'E în V, r în Ω',
              },
              {
                name: 'Tensiunea la bornele sursei',
                formula: 'U = E − I · r',
                unit: 'V (Volt)',
              },
              {
                name: 'Legea I Kirchhoff (noduri)',
                formula: '∑ I_intră = ∑ I_iese',
                unit: 'Conservarea sarcinii',
              },
              {
                name: 'Legea II Kirchhoff (ochiuri)',
                formula: '∑ E_k = ∑ I_j · R_j',
                unit: 'Conservarea energiei',
              },
              {
                name: 'Rezistența echivalentă (Serie / Paralel)',
                formula: 'R_s = ∑ R_i  |  1/R_p = ∑ 1/R_i',
                unit: 'Ω (Ohm)',
              },
              {
                name: 'Puterea și Energia electrică',
                formula: 'P = U·I = I²·R  |  W = U·I·Δt',
                unit: 'W (Watt), J (Joule)',
              },
              {
                name: 'Randament și transfer maxim',
                formula: 'η = R / (R + r)  |  P_max la R = r',
                unit: 'Adimensional / %',
              },
            ].map((item) => (
              <div
                key={item.name}
                className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-[#142922]">{item.name}</div>
                  <div className="text-[#5A756B] mt-0.5">{item.unit}</div>
                </div>
                <div className="font-mono font-bold text-[#0E4D3A] text-right">
                  <NotationText text={item.formula} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TOPIC 7: VERIFICA RAPID */}
      {topic === 'verifica' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#0E4D3A]" />
            <h2 className="text-lg font-bold text-[#142922]">
              Verifică rapid conceptele de bază
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {QUICK_CHECKS.map((q, idx) => {
              const chosen = answers[q.id];
              const isAnswered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4 space-y-3"
                >
                  <div className="text-xs font-semibold text-[#142922] leading-relaxed">
                    {idx + 1}. <NotationText text={q.question} />
                  </div>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => {
                      const selected = chosen === oIdx;
                      let btnStyle =
                        'bg-white border-[#D9E3DD] text-[#1E3A32] hover:bg-[#EAF2ED]';
                      if (isAnswered) {
                        if (oIdx === q.correctIndex) {
                          btnStyle =
                            'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                        } else if (selected) {
                          btnStyle =
                            'bg-rose-50 border-rose-400 text-rose-950';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${btnStyle}`}
                        >
                          <NotationText text={opt} />
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`text-xs rounded-lg p-2.5 flex items-start gap-2 ${
                        isCorrect
                          ? 'bg-emerald-100/70 text-emerald-950'
                          : 'bg-rose-100/70 text-rose-950'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                      )}
                      <span><NotationText text={q.explanation} /></span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
