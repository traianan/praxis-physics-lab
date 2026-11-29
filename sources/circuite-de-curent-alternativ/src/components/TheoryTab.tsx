import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, FlaskConical, Sigma } from 'lucide-react';
import { Language, MainTab, SimulationParams } from '../types/circuit';
import { soundEngine } from '../utils/sound';

interface TheoryTabProps {
  lang: Language;
  onLaunchPreset: (preset: SimulationParams) => void;
  onNavigateTab: (tab: MainTab) => void;
}

type ChapterId = 'r' | 'c' | 'l' | 'rlc-series' | 'resonance' | 'rlc-parallel' | 'power';

export const TheoryTab: React.FC<TheoryTabProps> = ({ lang, onLaunchPreset, onNavigateTab }) => {
  const [activeChapter, setActiveChapter] = useState<ChapterId>('r');
  const [readChapters, setReadChapters] = useState<Record<string, boolean>>({ r: true });

  const selectChapter = (id: ChapterId) => {
    soundEngine.playClick();
    setActiveChapter(id);
    setReadChapters((prev) => ({ ...prev, [id]: true }));
  };

  const chapters: Array<{ id: ChapterId; num: string; titleRo: string; titleEn: string }> = [
    { id: 'r', num: '01', titleRo: 'Definiție și Rezistorul (R)', titleEn: 'Definition & Resistor (R)' },
    { id: 'c', num: '02', titleRo: 'Condensatorul în c.a. (C)', titleEn: 'Capacitor in AC (C)' },
    { id: 'l', num: '03', titleRo: 'Bobina în c.a. (L)', titleEn: 'Inductor in AC (L)' },
    { id: 'rlc-series', num: '04', titleRo: 'Circuitul RLC serie și Impedanța', titleEn: 'Series RLC & Impedance' },
    { id: 'resonance', num: '05', titleRo: 'Rezonanța tensiunilor & Factorul Q', titleEn: 'Voltage Resonance & Q' },
    { id: 'rlc-parallel', num: '06', titleRo: 'Circuitul RLC paralel', titleEn: 'Parallel RLC Circuit' },
    { id: 'power', num: '07', titleRo: 'Energia și Puterea în c.a.', titleEn: 'Energy & Power in AC' },
  ];

  const completedCount = Object.keys(readChapters).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-4 items-start">
      {/* Chapter Navigation Sidebar */}
      <aside className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] p-3.5 shadow-xs">
        <div className="flex items-center justify-between px-2 pb-2.5 border-b border-[#ECEFEA] dark:border-[#243630] mb-2">
          <div className="flex items-center gap-2 text-sm font-display font-bold text-[#14201C] dark:text-[#E8EFEA]">
            <BookOpen className="w-4 h-4 text-[#115E4B] dark:text-[#34D399]" />
            <span>{lang === 'ro' ? 'Cuprins lecție' : 'Lesson Chapters'}</span>
          </div>
          <span className="text-xs font-mono text-[#115E4B] dark:text-[#34D399] font-semibold">
            {completedCount}/{chapters.length}
          </span>
        </div>

        <nav className="flex flex-wrap lg:flex-col gap-1.5 pb-1 lg:pb-0">
          {chapters.map((ch) => {
            const isActive = activeChapter === ch.id;
            const isRead = Boolean(readChapters[ch.id]);
            return (
              <button
                key={ch.id}
                type="button"
                aria-current={isActive ? 'step' : undefined}
                onClick={() => selectChapter(ch.id)}
                className={`praxis-chapter-button flex flex-1 basis-[220px] lg:basis-auto min-w-0 items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-xs sm:text-[13px] font-medium transition-colors whitespace-normal cursor-pointer min-h-[48px] ${
                  isActive
                    ? 'bg-[#115E4B] text-white font-semibold'
                    : 'text-[#2E3E38] dark:text-[#C4D3CC] hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className={`font-mono text-[11px] ${isActive ? 'text-[#BFE3D6]' : 'text-[#64756F] dark:text-[#8CA098]'}`}>
                    {ch.num}.
                  </span>
                  <span>{lang === 'ro' ? ch.titleRo : ch.titleEn}</span>
                </span>
                {isRead && !isActive && <CheckCircle2 className="w-3.5 h-3.5 text-[#115E4B] dark:text-[#34D399] shrink-0" />}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 pt-3 border-t border-[#ECEFEA] dark:border-[#243630] space-y-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onNavigateTab('problems');
            }}
            className="w-full inline-flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAFBF9] dark:bg-[#192622] border border-[#DCE3DF] dark:border-[#2A3C35] hover:border-[#115E4B] dark:hover:border-[#34D399] text-xs font-semibold text-[#14201C] dark:text-[#E8EFEA] cursor-pointer"
          >
            <span>{lang === 'ro' ? 'Mergi la Calculator & Probleme' : 'Go to Calculator & Problems'}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#115E4B] dark:text-[#34D399]" />
          </button>
        </div>
      </aside>

      {/* Main Explanatory Content Card */}
      <article className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] p-5 sm:p-7 shadow-xs space-y-6">
        {activeChapter === 'r' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECEFEA] dark:border-[#243630]">
              <div>
                <span className="text-xs font-mono text-[#115E4B] dark:text-[#34D399] font-semibold">01 · Manual pag. 58–59</span>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#14201C] dark:text-[#E8EFEA] mt-0.5">
                  {lang === 'ro'
                    ? 'Circuite de curent alternativ & Rezistorul (R)'
                    : 'AC Circuits Definition & Resistor (R)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLaunchPreset({
                    topology: 'r-only',
                    voltageRms: 8,
                    frequencyHz: 50,
                    resistanceOhm: 200,
                    inductanceMh: 35,
                    capacitanceUf: 122,
                    isOpenCircuit: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Simulează rezistorul (R=200 Ω)' : 'Simulate Resistor'}</span>
              </button>
            </div>

            <div className="rounded-xl border border-[#C5DFD5] dark:border-[#245948] bg-[#F2F8F5] dark:bg-[#15362C]/70 p-4 text-sm text-[#16362D] dark:text-[#D5EFE5]">
              <strong>{lang === 'ro' ? 'Definiție:' : 'Definition:'}</strong>{' '}
              {lang === 'ro'
                ? 'Se numesc circuite de curent alternativ circuitele electrice alimentate cu tensiuni electromotoare alternative u(t) = Um · sin(ωt).'
                : 'Alternating current circuits are electrical circuits powered by alternating electromotive voltages u(t) = Um · sin(ωt).'}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="space-y-3 text-sm text-[#2A3A34] dark:text-[#C4D3CC] leading-relaxed">
                <p>
                  {lang === 'ro'
                    ? 'Considerăm un circuit cu un rezistor ideal de rezistență R la bornele căruia se aplică tensiunea u(t) = Um · sin(ωt). Căderea de tensiune instantanee respectă legea lui Ohm: u = R · i.'
                    : 'Across an ideal resistor R, instantaneous voltage follows Ohm\'s law: u = R · i.'}
                </p>
                <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3.5 font-mono text-xs sm:text-sm space-y-1.5 text-[#14201C] dark:text-[#E8EFEA]">
                  <div>i(t) = Im · sin(ωt), unde Im = Um / R</div>
                  <div>Valori efective: U = R · I</div>
                  <div className="text-[#115E4B] dark:text-[#34D399] font-semibold">Defazaj: φ = 0 rad (în fază)</div>
                </div>
                <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                  {lang === 'ro'
                    ? 'Concluzie: La bornele rezistenței, tensiunea și intensitatea curentului alternativ trec simultan prin valorile nule și maxime — rezistorul nu produce defazaj și este singurul element disipativ (efect Joule).'
                    : 'Voltage and current cross zero and peak simultaneously (φ = 0). The resistor is the only dissipative element.'}
                </p>
              </div>

              {/* Explanatory Diagram SVG: R waveform + phasor */}
              <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4">
                <div className="text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] mb-2">
                  Diagramă explicativă · u și i în fază (Fig. 2.1.3)
                </div>
                <svg viewBox="0 0 320 150" className="w-full h-auto">
                  <line x1="20" y1="75" x2="195" y2="75" className="stroke-[#94A3B8] dark:stroke-[#476057]" strokeWidth="1.2" />
                  <line x1="25" y1="18" x2="25" y2="132" className="stroke-[#94A3B8] dark:stroke-[#476057]" strokeWidth="1.2" />
                  <path
                    d="M 25 75 Q 65 15, 105 75 T 185 75"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.4"
                  />
                  <path
                    d="M 25 75 Q 65 36, 105 75 T 185 75"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <text x="58" y="34" fontSize="11" fontWeight="700" className="fill-[#0F766E] dark:fill-[#34D399]">u(t)</text>
                  <text x="58" y="54" fontSize="11" fontWeight="700" className="fill-[#D97706] dark:fill-[#FBBF24]">i(t)</text>
                  <text x="180" y="90" fontSize="10" className="fill-[#64748B] dark:fill-[#98ABA3]">ωt</text>

                  {/* Phasor representation */}
                  <line x1="215" y1="75" x2="305" y2="75" stroke="#10B981" strokeWidth="2.5" />
                  <polygon points="305,75 297,71 297,79" fill="#10B981" />
                  <line x1="215" y1="75" x2="268" y2="75" stroke="#F59E0B" strokeWidth="3" />
                  <polygon points="270,75 262,71 262,79" fill="#F59E0B" />
                  <text x="215" y="92" fontSize="10" className="fill-[#475569] dark:fill-[#98ABA3]">O</text>
                  <text x="262" y="64" fontSize="11" fontWeight="700" className="fill-[#D97706] dark:fill-[#FBBF24]">I</text>
                  <text x="296" y="64" fontSize="11" fontWeight="700" className="fill-[#0F766E] dark:fill-[#34D399]">U</text>
                  <text x="215" y="120" fontSize="10" className="fill-[#475569] dark:fill-[#98ABA3]">Reprezentare fazorială: φ = 0</text>
                </svg>
              </div>
            </div>
          </div>
        )}

        {activeChapter === 'c' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECEFEA] dark:border-[#243630]">
              <div>
                <span className="text-xs font-mono text-[#115E4B] dark:text-[#34D399] font-semibold">02 · Manual pag. 59–60</span>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#14201C] dark:text-[#E8EFEA] mt-0.5">
                  {lang === 'ro' ? 'Condensatorul în curent alternativ (C)' : 'Capacitor in AC Circuit (C)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLaunchPreset({
                    topology: 'c-only',
                    voltageRms: 8,
                    frequencyHz: 50,
                    resistanceOhm: 200,
                    inductanceMh: 35,
                    capacitanceUf: 122,
                    isOpenCircuit: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Simulează condensatorul (C=122 μF)' : 'Simulate Capacitor'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="space-y-3 text-sm text-[#2A3A34] dark:text-[#C4D3CC] leading-relaxed">
                <p>
                  {lang === 'ro'
                    ? 'În curent continuu, dielectricul dintre armături întrerupe circuitul. În curent alternativ, condensatorul se încarcă și se descarcă periodic, întreținând curentul: condensatorul închide circuitul de curent alternativ.'
                    : 'In DC, a capacitor blocks current. In AC, continuous charging and discharging sustains alternating current.'}
                </p>
                <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3.5 font-mono text-xs sm:text-sm space-y-1.5 text-[#14201C] dark:text-[#E8EFEA]">
                  <div>q(t) = C · u(t) ⇒ i(t) = q'(t) = ω · C · Um · cos(ωt)</div>
                  <div>i(t) = Im · sin(ωt + π/2), unde Im = ω · C · Um</div>
                  <div className="text-[#B45309] dark:text-[#FBBF24] font-semibold">Reactanța capacitivă: XC = 1 / (ω · C) = 1 / (2πνC) [Ω]</div>
                </div>
                <ul className="list-disc pl-5 text-xs space-y-1 text-[#4C5E57] dark:text-[#98ABA3]">
                  <li>{lang === 'ro' ? 'Într-un circuit cu condensator ideal, intensitatea este în avans de fază cu π/2 față de tensiune.' : 'Current leads voltage by π/2.'}</li>
                  <li>{lang === 'ro' ? 'Condensatorul preia energie în câmpul electric și o cedează înapoi fără pierderi Joule.' : 'Energy oscillates reversibly in the electric field without Joule heating.'}</li>
                </ul>
              </div>

              <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4">
                <div className="text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] mb-2">
                  Diagramă explicativă · i în avans cu π/2 (Fig. 2.1.5)
                </div>
                <svg viewBox="0 0 320 150" className="w-full h-auto">
                  <line x1="20" y1="75" x2="195" y2="75" className="stroke-[#94A3B8] dark:stroke-[#476057]" strokeWidth="1.2" />
                  <line x1="25" y1="18" x2="25" y2="132" className="stroke-[#94A3B8] dark:stroke-[#476057]" strokeWidth="1.2" />
                  {/* u(t) = sin */}
                  <path d="M 25 75 Q 65 20, 105 75 T 185 75" fill="none" stroke="#10B981" strokeWidth="2.2" />
                  {/* i(t) = cos (leads by 90 deg) */}
                  <path d="M 25 32 Q 45 32, 65 75 T 145 75 T 185 32" fill="none" stroke="#F59E0B" strokeWidth="2.2" />
                  <text x="108" y="36" fontSize="11" fontWeight="700" className="fill-[#0F766E] dark:fill-[#34D399]">u(t)</text>
                  <text x="32" y="25" fontSize="11" fontWeight="700" className="fill-[#D97706] dark:fill-[#FBBF24]">i(t)</text>

                  {/* Phasors: I along +X, UC along -Y */}
                  <line x1="225" y1="55" x2="298" y2="55" stroke="#F59E0B" strokeWidth="2.4" />
                  <polygon points="300,55 292,51 292,59" fill="#F59E0B" />
                  <line x1="225" y1="55" x2="225" y2="122" stroke="#10B981" strokeWidth="2.4" />
                  <polygon points="225,125 221,117 229,117" fill="#10B981" />
                  <path d="M 242 55 A 17 17 0 0 1 225 72" fill="none" className="stroke-[#475569] dark:stroke-[#98ABA3]" strokeWidth="1.4" />
                  <text x="242" y="75" fontSize="10" className="fill-[#475569] dark:fill-[#98ABA3]">π/2</text>
                  <text x="295" y="47" fontSize="11" fontWeight="700" className="fill-[#D97706] dark:fill-[#FBBF24]">I</text>
                  <text x="234" y="125" fontSize="11" fontWeight="700" className="fill-[#0F766E] dark:fill-[#34D399]">UC</text>
                </svg>
              </div>
            </div>
          </div>
        )}

        {activeChapter === 'l' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECEFEA] dark:border-[#243630]">
              <div>
                <span className="text-xs font-mono text-[#115E4B] dark:text-[#34D399] font-semibold">03 · Manual pag. 61–62</span>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#14201C] dark:text-[#E8EFEA] mt-0.5">
                  {lang === 'ro' ? 'Bobina în curent alternativ (L)' : 'Inductor in AC Circuit (L)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLaunchPreset({
                    topology: 'l-only',
                    voltageRms: 8,
                    frequencyHz: 50,
                    resistanceOhm: 200,
                    inductanceMh: 35,
                    capacitanceUf: 122,
                    isOpenCircuit: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Simulează bobina (L=35 mH)' : 'Simulate Inductor'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="space-y-3 text-sm text-[#2A3A34] dark:text-[#C4D3CC] leading-relaxed">
                <p>
                  {lang === 'ro'
                    ? 'Curentul alternativ prin bobină creează un câmp magnetic variabil care generează prin autoinducție t.e.m. e = −L · (ΔI/Δt). Pentru o bobină ideală (R = 0), tensiunea aplicată echilibrează exact t.e.m. autoindusă: u(t) = −e(t).'
                    : 'AC through an inductor generates self-induced EMF e = −L(dI/dt), requiring applied voltage u(t) = −e(t).'}
                </p>
                <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3.5 font-mono text-xs sm:text-sm space-y-1.5 text-[#14201C] dark:text-[#E8EFEA]">
                  <div>i(t) = Im · sin(ωt) ⇒ u(t) = Um · sin(ωt + π/2)</div>
                  <div>Um = ω · L · Im</div>
                  <div className="text-[#0284C7] dark:text-[#38BDF8] font-semibold">Reactanța inductivă: XL = ω · L = 2πνL [Ω]</div>
                </div>
                <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                  {lang === 'ro'
                    ? 'Concluzie: Tensiunea la bornele bobinei ideale este în avans de fază cu π/2 față de intensitate (curentul rămâne în urmă cu π/2). La ν → ∞, XL → ∞ și XC → 0.'
                    : 'Voltage leads current by π/2 across an ideal inductor.'}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4">
                <div className="text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] mb-2">
                  Dependența de frecvență R, XL, XC (Fig. 2.1.11)
                </div>
                <svg viewBox="0 0 320 150" className="w-full h-auto">
                  <line x1="30" y1="125" x2="295" y2="125" className="stroke-[#64748B] dark:stroke-[#476057]" strokeWidth="1.4" />
                  <line x1="30" y1="15" x2="30" y2="125" className="stroke-[#64748B] dark:stroke-[#476057]" strokeWidth="1.4" />
                  {/* R constant */}
                  <line x1="30" y1="78" x2="285" y2="78" stroke="#10B981" strokeWidth="1.8" strokeDasharray="4 3" />
                  {/* XL linear */}
                  <line x1="30" y1="125" x2="280" y2="22" stroke="#38BDF8" strokeWidth="2.4" />
                  {/* XC hyperbolic */}
                  <path d="M 42 20 Q 75 95, 285 117" fill="none" stroke="#F59E0B" strokeWidth="2.4" />
                  <text x="262" y="34" fontSize="11" fontWeight="700" className="fill-[#0284C7] dark:fill-[#38BDF8]">XL</text>
                  <text x="262" y="72" fontSize="11" fontWeight="700" className="fill-[#0F766E] dark:fill-[#34D399]">R</text>
                  <text x="262" y="110" fontSize="11" fontWeight="700" className="fill-[#D97706] dark:fill-[#FBBF24]">XC</text>
                  <text x="285" y="138" fontSize="10" className="fill-[#64748B] dark:fill-[#98ABA3]">ν</text>
                  <text x="12" y="25" fontSize="10" className="fill-[#64748B] dark:fill-[#98ABA3]">Ω</text>
                </svg>
              </div>
            </div>
          </div>
        )}

        {activeChapter === 'rlc-series' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECEFEA] dark:border-[#243630]">
              <div>
                <span className="text-xs font-mono text-[#115E4B] dark:text-[#34D399] font-semibold">04 · Manual pag. 62–64</span>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#14201C] dark:text-[#E8EFEA] mt-0.5">
                  {lang === 'ro'
                    ? 'Circuitul RLC serie, Impedanța și Triunghiul tensiunilor'
                    : 'Series RLC Circuit, Impedance & Voltage Triangle'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLaunchPreset({
                    topology: 'rlc-series',
                    voltageRms: 8,
                    frequencyHz: 50,
                    resistanceOhm: 200,
                    inductanceMh: 35,
                    capacitanceUf: 122,
                    isOpenCircuit: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Simulează RLC serie' : 'Simulate Series RLC'}</span>
              </button>
            </div>

            <div className="rounded-xl border border-[#C5DFD5] dark:border-[#245948] bg-[#F2F8F5] dark:bg-[#15362C]/70 p-4 text-sm text-[#16362D] dark:text-[#D5EFE5]">
              <strong>{lang === 'ro' ? 'Definiția impedanței:' : 'Impedance Definition:'}</strong>{' '}
              {lang === 'ro'
                ? 'Se numește impedanța unui circuit mărimea fizică definită prin raportul Z = U / I ([Z]SI = 1 Ω). Legea lui Ohm pentru c.a.: U = I · Z.'
                : 'Impedance is defined as Z = U / I ([Z] = 1 Ω). AC Ohm\'s Law: U = I · Z.'}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="space-y-3 text-sm text-[#2A3A34] dark:text-[#C4D3CC] leading-relaxed">
                <p>
                  {lang === 'ro'
                    ? 'În montaj serie, prin toate elementele circulă același curent I. Căderile de tensiune sunt UR = I·R (în fază cu I), UL = I·XL (+π/2 înaintea lui I) și UC = I·XC (−π/2 în urma lui I). Aplicând teorema lui Pitagora în triunghiul tensiunilor:'
                    : 'In series, current I is shared. Applying Pythagoras to the voltage phasor triangle yields impedance Z and phase shift φ:'}
                </p>
                <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3.5 font-mono text-xs sm:text-sm space-y-2 text-[#14201C] dark:text-[#E8EFEA]">
                  <div>U² = UR² + (UL − UC)²</div>
                  <div className="text-[#115E4B] dark:text-[#34D399] font-semibold">Z = √[ R² + (XL − XC)² ] = √[ R² + (ωL − 1/(ωC))² ]</div>
                  <div>tg φ = (UL − UC) / UR = (XL − XC) / R</div>
                </div>
                <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                  {lang === 'ro'
                    ? 'Regimuri: XL > XC ⇒ φ > 0 (caracter inductiv); XL < XC ⇒ φ < 0 (caracter capacitiv); XL = XC ⇒ φ = 0 (rezonanța tensiunilor).'
                    : 'XL > XC gives inductive regime (φ > 0); XL < XC gives capacitive regime (φ < 0).'}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4">
                <div className="text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] mb-2">
                  Triunghiul tensiunilor (Fig. 2.1.12-b, caz XL &gt; XC)
                </div>
                <svg viewBox="0 0 320 155" className="w-full h-auto">
                  <line x1="35" y1="115" x2="215" y2="115" stroke="#10B981" strokeWidth="2.5" />
                  <polygon points="218,115 210,111 210,119" fill="#10B981" />
                  <line x1="215" y1="115" x2="215" y2="32" stroke="#38BDF8" strokeWidth="2.2" />
                  <polygon points="215,30 211,38 219,38" fill="#38BDF8" />
                  <line x1="205" y1="32" x2="205" y2="68" stroke="#F59E0B" strokeWidth="2.2" />
                  <polygon points="205,70 201,62 209,62" fill="#F59E0B" />
                  <line x1="35" y1="115" x2="215" y2="68" className="stroke-[#14201C] dark:stroke-[#E8EFEA]" strokeWidth="2.8" />
                  <polygon points="216,68 208,66 210,74" className="fill-[#14201C] dark:fill-[#E8EFEA]" />
                  <text x="120" y="132" fontSize="11" fontWeight="700" className="fill-[#0F766E] dark:fill-[#34D399]">UR, I</text>
                  <text x="115" y="82" fontSize="11" fontWeight="700" className="fill-[#14201C] dark:fill-[#E8EFEA]">U</text>
                  <text x="72" y="110" fontSize="10" className="fill-[#475569] dark:fill-[#98ABA3]">φ</text>
                  <text x="222" y="56" fontSize="10" fontWeight="700" className="fill-[#0284C7] dark:fill-[#38BDF8]">UL</text>
                  <text x="183" y="55" fontSize="10" fontWeight="700" className="fill-[#D97706] dark:fill-[#FBBF24]">UC</text>
                  <text x="232" y="96" fontSize="10" className="fill-[#475569] dark:fill-[#98ABA3]">UL − UC</text>
                </svg>
              </div>
            </div>
          </div>
        )}

        {activeChapter === 'resonance' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECEFEA] dark:border-[#243630]">
              <div>
                <span className="text-xs font-mono text-[#115E4B] dark:text-[#34D399] font-semibold">05 · Manual pag. 65</span>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#14201C] dark:text-[#E8EFEA] mt-0.5">
                  {lang === 'ro'
                    ? 'Rezonanța tensiunilor, Formula lui Thomson & Factorul Q'
                    : 'Voltage Resonance, Thomson Formula & Quality Factor Q'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLaunchPreset({
                    topology: 'rlc-series',
                    voltageRms: 12,
                    frequencyHz: 77,
                    resistanceOhm: 30,
                    inductanceMh: 35,
                    capacitanceUf: 122,
                    isOpenCircuit: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Vezi rezonanța în simulator' : 'Open Resonance Preset'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="space-y-3 text-sm text-[#2A3A34] dark:text-[#C4D3CC] leading-relaxed">
                <p>
                  {lang === 'ro'
                    ? 'Când XL = XC, efectul capacitiv compensează exact efectul inductiv (UL = UC, defazate cu π între ele). Defazajul total devine φ = 0, impedanța atinge minimul Z = R, iar curentul este maxim: Irez = U / R.'
                    : 'When XL = XC, reactive voltages cancel, φ = 0, impedance reaches minimum Z = R, and current peaks at Ires = U / R.'}
                </p>
                <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3.5 font-mono text-xs sm:text-sm space-y-1.5 text-[#14201C] dark:text-[#E8EFEA]">
                  <div className="text-[#115E4B] dark:text-[#34D399] font-semibold">ν₀ = 1 / (2π · √(L · C))</div>
                  <div>Formula lui Thomson: T₀ = 2π · √(L · C)</div>
                  <div>Factor de calitate (supratensiune): Q = (UL / U)ω₀ = (1/R) · √(L/C)</div>
                  <div>Impedanță caracteristică: Z₀ = √(L / C)</div>
                </div>
                <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                  {lang === 'ro'
                    ? 'Cu cât rezistența R este mai mică, cu atât curba de rezonanță este mai ascuțită și factorul de calitate Q este mai mare (atenție la supratensiunile pe bobină și condensator: UL = UC = Q · U).'
                    : 'Lower R sharpens the resonance peak and raises the quality factor Q.'}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4">
                <div className="text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] mb-2">
                  Curbe de rezonanță pentru R₁ &gt; R₂ &gt; R₃ (Fig. 2.1.15)
                </div>
                <svg viewBox="0 0 320 150" className="w-full h-auto">
                  <line x1="30" y1="125" x2="295" y2="125" className="stroke-[#64748B] dark:stroke-[#476057]" strokeWidth="1.4" />
                  <line x1="30" y1="15" x2="30" y2="125" className="stroke-[#64748B] dark:stroke-[#476057]" strokeWidth="1.4" />
                  <line x1="160" y1="18" x2="160" y2="125" className="stroke-[#94A3B8] dark:stroke-[#476057]" strokeDasharray="3 3" />
                  {/* Sharp peak R3 (small R) */}
                  <path d="M 40 120 Q 130 115, 160 24 Q 190 115, 285 120" fill="none" stroke="#10B981" strokeWidth="2.4" />
                  {/* Medium peak R2 */}
                  <path d="M 40 121 Q 120 110, 160 55 Q 200 110, 285 121" fill="none" stroke="#38BDF8" strokeWidth="2" />
                  {/* Flat peak R1 */}
                  <path d="M 40 122 Q 110 105, 160 85 Q 210 105, 285 122" fill="none" stroke="#F59E0B" strokeWidth="1.8" />
                  <text x="166" y="30" fontSize="10" fontWeight="700" className="fill-[#115E4B] dark:fill-[#34D399]">R₃ (mic)</text>
                  <text x="172" y="60" fontSize="10" fontWeight="700" className="fill-[#0284C7] dark:fill-[#38BDF8]">R₂</text>
                  <text x="172" y="88" fontSize="10" fontWeight="700" className="fill-[#D97706] dark:fill-[#FBBF24]">R₁ (mare)</text>
                  <text x="160" y="139" textAnchor="middle" fontSize="10" className="font-mono fill-[#14201C] dark:fill-[#E8EFEA]">ν₀ = 1/(2π√LC)</text>
                </svg>
              </div>
            </div>
          </div>
        )}

        {activeChapter === 'rlc-parallel' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECEFEA] dark:border-[#243630]">
              <div>
                <span className="text-xs font-mono text-[#115E4B] dark:text-[#34D399] font-semibold">06 · Manual pag. 66–67</span>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#14201C] dark:text-[#E8EFEA] mt-0.5">
                  {lang === 'ro'
                    ? 'Circuitul RLC paralel & Rezonanța curenților'
                    : 'Parallel RLC Circuit & Current Resonance'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLaunchPreset({
                    topology: 'rlc-parallel',
                    voltageRms: 220,
                    frequencyHz: 50,
                    resistanceOhm: 100,
                    inductanceMh: 95.5,
                    capacitanceUf: 106,
                    isOpenCircuit: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Simulează RLC paralel' : 'Simulate Parallel RLC'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
              <div className="space-y-3 text-sm text-[#2A3A34] dark:text-[#C4D3CC] leading-relaxed">
                <p>
                  {lang === 'ro'
                    ? 'În montajul paralel, cele trei elemente au aceeași tensiune efectivă Ub la borne. Intensitatea totală I este suma vectorială cap-la-coadă a curenților de ramură: IR = U/R (în fază cu Ub), IC = U/XC (+π/2 înaintea lui Ub) și IL = U/XL (−π/2 în urma lui Ub).'
                    : 'In parallel, all three branches share terminal voltage Ub, while total current is the tip-to-tail phasor sum of IR, IC, and IL.'}
                </p>
                <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-4 font-mono text-xs sm:text-sm space-y-2 text-[#14201C] dark:text-[#E8EFEA]">
                  <div>I = U · √[ (1/R)² + (1/XC − 1/XL)² ]</div>
                  <div className="text-[#115E4B] dark:text-[#34D399] font-semibold">
                    1 / Z = √[ (1/R)² + (1/XC − 1/XL)² ]
                  </div>
                  <div>tg φ = (IL − IC) / IR = R · (1/XL − 1/XC)</div>
                  <div className="text-[#0284C7] dark:text-[#38BDF8] font-semibold">
                    La rezonanța intensităților (XL = XC): ν₀ = 1/(2π√LC), curentul total este MINIM: Irez = U / R
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4">
                <div className="text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] mb-2">
                  {lang === 'ro'
                    ? 'Triunghiul curenților — Montaj paralel (caz IL > IC)'
                    : 'Current Phasor Polygon — Parallel RLC (IL > IC)'}
                </div>
                <svg viewBox="0 0 320 165" className="w-full h-auto">
                  {/* Reference Voltage Ub */}
                  <line x1="28" y1="84" x2="235" y2="84" stroke="#10B981" strokeWidth="2.2" />
                  <polygon points="238,84 230,80 230,88" fill="#10B981" />
                  <text x="218" y="76" fontSize="11" fontWeight="700" className="fill-[#0F766E] dark:fill-[#34D399]">
                    Ub
                  </text>

                  {/* Resistive current IR slightly below Ub */}
                  <line x1="28" y1="89" x2="178" y2="89" stroke="#475569" strokeWidth="2.1" />
                  <polygon points="181,89 173,85 173,93" fill="#475569" />
                  <text x="148" y="102" fontSize="11" fontWeight="700" className="fill-[#475569] dark:fill-[#CBD5E1]">
                    IR
                  </text>

                  {/* Capacitive current IC upward from tip of IR */}
                  <line x1="181" y1="84" x2="181" y2="26" stroke="#9333EA" strokeWidth="2.2" />
                  <polygon points="181,23 177,31 185,31" fill="#9333EA" />
                  <text x="163" y="42" fontSize="11" fontWeight="700" className="fill-[#9333EA] dark:fill-[#C084FC]">
                    IC
                  </text>

                  {/* Inductive current IL downward from tip of IC */}
                  <line x1="188" y1="26" x2="188" y2="136" stroke="#0284C7" strokeWidth="2.2" />
                  <polygon points="188,139 184,131 192,131" fill="#0284C7" />
                  <text x="195" y="42" fontSize="11" fontWeight="700" className="fill-[#0284C7] dark:fill-[#38BDF8]">
                    IL
                  </text>

                  {/* Resultant Total Current I */}
                  <line x1="28" y1="84" x2="188" y2="139" stroke="#D97706" strokeWidth="2.6" />
                  <polygon points="189,139 181,141 184,133" fill="#D97706" />
                  <text x="95" y="128" fontSize="12" fontWeight="800" className="fill-[#B45309] dark:fill-[#FBBF24]">
                    I
                  </text>

                  {/* Phase Angle Arc φ */}
                  <path d="M 78 89 A 50 50 0 0 1 75 101" fill="none" className="stroke-[#475569] dark:stroke-[#98ABA3]" strokeWidth="1.4" />
                  <text x="84" y="102" fontSize="10.5" fontWeight="700" className="fill-[#475569] dark:fill-[#CBD5E1]">
                    φ
                  </text>
                </svg>
              </div>
            </div>
          </div>
        )}

        {activeChapter === 'power' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECEFEA] dark:border-[#243630]">
              <div>
                <span className="text-xs font-mono text-[#115E4B] dark:text-[#34D399] font-semibold">07 · Manual pag. 70</span>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#14201C] dark:text-[#E8EFEA] mt-0.5">
                  {lang === 'ro' ? 'Energia și puterea în curent alternativ' : 'Energy & Power in AC Circuits'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLaunchPreset({
                    topology: 'rlc-series',
                    voltageRms: 170,
                    frequencyHz: 50,
                    resistanceOhm: 350,
                    inductanceMh: 1273,
                    capacitanceUf: 63.66,
                    isOpenCircuit: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Încarcă Exercițiul 2.1.6' : 'Load Exercise 2.1.6'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="space-y-3 text-sm text-[#2A3A34] dark:text-[#C4D3CC] leading-relaxed">
                <p>
                  {lang === 'ro'
                    ? 'Înmulțind laturile triunghiului tensiunilor cu intensitatea efectivă I, obținem triunghiul puterilor:'
                    : 'Multiplying the voltage triangle sides by RMS current I yields the Power Triangle:'}
                </p>
                <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3.5 font-mono text-xs sm:text-sm space-y-1.5 text-[#14201C] dark:text-[#E8EFEA]">
                  <div className="text-[#0F766E] dark:text-[#34D399] font-semibold">Puterea activă: P = U · I · cos φ [W]</div>
                  <div className="text-[#D97706] dark:text-[#FBBF24] font-semibold">Puterea reactivă: Pr = U · I · sin φ [VAR]</div>
                  <div className="text-[#7C3AED] dark:text-[#C084FC] font-semibold">Puterea aparentă: Pa = U · I = √(P² + Pr²) [VA]</div>
                  <div>Factor de putere: cos φ = P / Pa</div>
                </div>
                <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                  {lang === 'ro'
                    ? 'Observație istorică: Unitatea VAR (volt-amper-reactiv) a fost adoptată de Comisia Electrotehnică Internațională în 1930, la propunerea academicianului român Constantin Budeanu (1886–1959).'
                    : 'The VAR unit was adopted internationally in 1930 on the proposal of Romanian academician Constantin Budeanu.'}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-4">
                <div className="text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] mb-2">
                  Triunghiul puterilor (Fig. 2.1.30)
                </div>
                <svg viewBox="0 0 320 150" className="w-full h-auto">
                  <line x1="40" y1="118" x2="245" y2="118" stroke="#10B981" strokeWidth="3" />
                  <line x1="245" y1="118" x2="245" y2="34" stroke="#F59E0B" strokeWidth="3" />
                  <line x1="40" y1="118" x2="245" y2="34" stroke="#A855F7" strokeWidth="3" />
                  <path d="M 85 118 A 45 45 0 0 0 80 101" fill="none" className="stroke-[#475569] dark:stroke-[#98ABA3]" strokeWidth="1.5" />
                  <text x="92" y="110" fontSize="11" className="fill-[#475569] dark:fill-[#98ABA3]">φ</text>
                  <text x="140" y="136" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-[#0F766E] dark:fill-[#34D399]">
                    P = U·I·cos φ (W)
                  </text>
                  <text x="253" y="80" fontSize="11" fontWeight="700" className="fill-[#D97706] dark:fill-[#FBBF24]">
                    Pr (VAR)
                  </text>
                  <text x="125" y="66" fontSize="11" fontWeight="700" className="fill-[#7C3AED] dark:fill-[#C084FC]">
                    Pa = U·I (VA)
                  </text>
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Chapter Navigation Bar */}
        <div className="pt-4 border-t border-[#ECEFEA] dark:border-[#243630] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#5A6C65] dark:text-[#98ABA3] flex items-center gap-1.5">
            <Sigma className="w-4 h-4 text-[#115E4B] dark:text-[#34D399]" />
            <span>
              {lang === 'ro'
                ? 'Sfat: Experimentează fiecare formulă în simulator pentru o înțelegere intuitivă.'
                : 'Tip: Test each formula inside the live simulator.'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {activeChapter !== 'power' ? (
              <button
                type="button"
                onClick={() => {
                  const idx = chapters.findIndex((c) => c.id === activeChapter);
                  if (idx >= 0 && idx < chapters.length - 1) {
                    selectChapter(chapters[idx + 1].id);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] text-xs font-semibold hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] cursor-pointer"
              >
                <span>{lang === 'ro' ? 'Capitolul următor' : 'Next chapter'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onNavigateTab('quiz');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer"
              >
                <span>{lang === 'ro' ? 'Mergi la Testul final' : 'Go to Final Quiz'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </article>
    </div>
  );
};
