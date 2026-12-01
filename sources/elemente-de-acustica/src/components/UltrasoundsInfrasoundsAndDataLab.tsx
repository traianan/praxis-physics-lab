import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Download,
  FileJson,
  FileSpreadsheet,
  Trash2,
  Database,
  Activity,
  Zap,
  Waves,
} from 'lucide-react';
import {
  SimulationLogEntry,
  exportLogsToCSV,
  exportLogsToJSON,
} from '../utils/exportData';
import { TouchControl } from './TouchControl';
import { ReadoutCard } from './ReadoutCard';

export type ApplicationsSubTab = 'ultrasunete' | 'cavitatie' | 'infrasunete' | 'export';

interface UltrasoundsInfrasoundsAndDataLabProps {
  subTab: ApplicationsSubTab;
  onSubTabChange: (sub: ApplicationsSubTab) => void;
  presetPayload?: Record<string, number | string> | null;
  logs: SimulationLogEntry[];
  onClearLogs: () => void;
  onGenerateSweep: () => void;
}

const ACTIVE_APPS = [
  { title: 'Prelucrarea materialelor dure', desc: 'Șlefuire, tăiere și perforare de precizie folosind fenomenul de cavitație.' },
  { title: 'Sudarea și lipirea metalelor', desc: 'Permite sudarea pieselor din aluminiu în câmp ultrasonor fără flux coroziv.' },
  { title: 'Medicină activă', desc: 'Îndepărtarea tartrului dentar și pulverizarea calculilor renali (litotriție).' },
  { title: 'Emulsii și pasteurizare', desc: 'Obținerea emulsiilor farmaceutice și distrugerea microorganismelor din alimente.' },
];

const PASSIVE_APPS = [
  { title: 'Ecografia medicală (> 1 MHz)', desc: 'Sonda emite ultrasunete și detectează ecourile reflectate la interfețele organelor interne.' },
  { title: 'Defectoscopia nedistructivă', desc: 'Detectarea fisurilor sau golurilor interioare din piese metalice și suduri.' },
  { title: 'Locația ultrasonoră (Sonar)', desc: 'Determinarea reliefului submarin, detectarea aisbergurilor și a bancurilor de pești.' },
  { title: 'Microscopia cu ultrasunete', desc: 'Investigarea structurii microscopice a materialelor opace.' },
];

export const UltrasoundsInfrasoundsAndDataLab: React.FC<UltrasoundsInfrasoundsAndDataLabProps> = ({
  subTab,
  onSubTabChange,
  presetPayload,
  logs,
  onClearLogs,
  onGenerateSweep,
}) => {
  const [generatorType, setGeneratorType] = useState<'piezo' | 'magneto'>('piezo');
  const [usFreqKhz, setUsFreqKhz] = useState<number>(1500);
  const [appCategory, setAppCategory] = useState<'active' | 'pasive'>('pasive');
  const [cavitationIntensity, setCavitationIntensity] = useState<number>(0.7);
  const [barrierFreqHz, setBarrierFreqHz] = useState<number>(16000);

  const cavitationCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (presetPayload && presetPayload.generator === 'piezo') {
      setGeneratorType('piezo');
      setUsFreqKhz(1500);
    }
  }, [presetPayload]);

  // Cavitation animation
  useEffect(() => {
    if (subTab !== 'cavitatie') return;
    let rafId = 0;
    let t = 0;

    const bubbles = Array.from({ length: 18 }, (_, i) => ({
      x: 0.15 + ((i * 37) % 75) / 100,
      y: 0.2 + ((i * 53) % 65) / 100,
      phase: i * 0.6,
    }));

    const draw = () => {
      t += 0.045 * (0.5 + cavitationIntensity);
      const canvas = cavitationCanvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.PraxisCanvasResolution?.ratio(rect.width, rect.height) || window.devicePixelRatio || 1;
        if (rect.width > 0 && rect.height > 0) {
          const width = Math.round(rect.width * dpr);
          const height = Math.round(rect.height * dpr);
          if (canvas.width !== width) canvas.width = width;
          if (canvas.height !== height) canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const w = rect.width;
            const h = rect.height;
            const isDark = document.documentElement.classList.contains('dark');
            ctx.clearRect(0, 0, w, h);

            // Liquid background
            ctx.fillStyle = isDark ? 'rgba(14, 116, 144, 0.14)' : 'rgba(224, 242, 254, 0.55)';
            ctx.fillRect(0, 0, w, h);

            // Ultrasonic transducer tip at top
            ctx.fillStyle = isDark ? '#34d399' : '#0f3f31';
            ctx.fillRect(w * 0.35, 0, w * 0.3, 14);

            // Propagating ultrasonic wavefronts
            for (let k = 0; k < 5; k++) {
              const wy = ((t * 28 + k * 36) % (h - 20)) + 16;
              ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(3, 105, 161, 0.25)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(w * 0.2, wy);
              ctx.lineTo(w * 0.8, wy);
              ctx.stroke();
            }

            // Cavitation bubbles growing and imploding
            bubbles.forEach((b) => {
              const cycle = (t * 0.45 + b.phase) % (Math.PI * 2);
              const normalized = cycle / (Math.PI * 2); // 0 -> 1
              const bx = b.x * w;
              const by = b.y * h;

              if (normalized < 0.82) {
                const r = 2 + (normalized / 0.82) * (9 + cavitationIntensity * 9);
                ctx.beginPath();
                ctx.arc(bx, by, r, 0, Math.PI * 2);
                ctx.strokeStyle = isDark ? '#7dd3fc' : '#0284c7';
                ctx.fillStyle = isDark ? 'rgba(125, 211, 252, 0.25)' : 'rgba(255, 255, 255, 0.75)';
                ctx.lineWidth = 1.6;
                ctx.fill();
                ctx.stroke();
              } else {
                // Implosion shock ring
                const shockR = (normalized - 0.82) * 85;
                ctx.beginPath();
                ctx.arc(bx, by, shockR, 0, Math.PI * 2);
                ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.65)' : 'rgba(217, 119, 6, 0.7)';
                ctx.lineWidth = 2;
                ctx.stroke();
              }
            });
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [subTab, cavitationIntensity]);

  const wavelengthWaterMm = (1500 / (usFreqKhz * 1000)) * 1000;
  const barrierLambdaCm = (343 / barrierFreqHz) * 100;

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-1.5 flex items-center gap-1.5 flex-wrap acoustics-tabs">
        {[
          { id: 'ultrasunete', label: 'Ultrasunete' },
          { id: 'cavitatie', label: 'Cavitație' },
          { id: 'infrasunete', label: 'Infrasunete și protecție mediu' },
          { id: 'export', label: `Date simulate și Export (${logs.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
              aria-pressed={subTab === item.id}
            onClick={() => onSubTabChange(item.id as ApplicationsSubTab)}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              subTab === item.id
                ? 'border border-[#0f3f31]/40 bg-[#eef5f0] text-[#0f3f31] dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'text-[#4c5e53] dark:text-[#9eb0a5] hover:bg-[#f4f7f4] dark:hover:bg-[#1b2922]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: ULTRASUNETE */}
      {subTab === 'ultrasunete' && (
        <div className="space-y-4">
          <div>
            {/* Left: Transducer Diagram & Parameters */}
            <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-semibold text-[#142019] dark:text-white flex items-center gap-2">
                  <Zap className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400" />
                  Generatori de ultrasunete
                </h2>
                <div className="inline-flex rounded-xl border border-[#dce3db] dark:border-[#283930] p-1 bg-[#f6f8f5] dark:bg-[#101814]">
                  <button
                    type="button"
                    onClick={() => setGeneratorType('piezo')}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold ${
                      generatorType === 'piezo'
                        ? 'bg-white dark:bg-[#1c2b24] text-[#0f3f31] dark:text-emerald-300 shadow-xs'
                        : 'text-[#5b6c62]'
                    }`}
                  >
                    Piezoelectric
                  </button>
                  <button
                    type="button"
                    onClick={() => setGeneratorType('magneto')}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold ${
                      generatorType === 'magneto'
                        ? 'bg-white dark:bg-[#1c2b24] text-[#0f3f31] dark:text-emerald-300 shadow-xs'
                        : 'text-[#5b6c62]'
                    }`}
                  >
                    Magnetostrictiv
                  </button>
                </div>
              </div>

              {/* Animated SVG of Generator */}
              <div className="acoustics-generator rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-[#f8faf7] dark:bg-[#0e1612] p-3">
                {generatorType === 'piezo' ? (
                  <svg viewBox="0 0 500 180" className="w-full h-auto">
                    {/* AC Source */}
                    <circle cx="65" cy="90" r="24" fill="#ffffff" stroke="#0f3f31" strokeWidth="2.5" />
                    <path d="M 52 90 Q 58 76 65 90 T 78 90" fill="none" stroke="#0f3f31" strokeWidth="2.5" />
                    <text x="65" y="132" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor">
                      Sursă AC ({usFreqKhz} kHz)
                    </text>

                    {/* Wires to electrodes */}
                    <path d="M 65 66 L 65 44 L 185 44 L 185 68" fill="none" stroke="#475569" strokeWidth="2.5" />
                    <path d="M 65 114 L 65 138 L 185 138 L 185 112" fill="none" stroke="#475569" strokeWidth="2.5" />

                    {/* Electrodes + Quartz crystal */}
                    <rect x="160" y="68" width="50" height="8" fill="#d97706" rx="2" />
                    <rect x="160" y="76" width="50" height="28" fill="#bae6fd" stroke="#0284c7" strokeWidth="2">
                      <animate attributeName="height" values="28;23;31;28" dur="0.35s" repeatCount="indefinite" />
                    </rect>
                    <rect x="160" y="104" width="50" height="8" fill="#d97706" rx="2" />
                    <text x="185" y="156" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor">
                      Lamelă cuarț + electrozi
                    </text>

                    {/* Emitted ultrasonic beam */}
                    {[0, 1, 2, 3].map((idx) => (
                      <path
                        key={idx}
                        d={`M ${245 + idx * 36} 62 Q ${260 + idx * 36} 90 ${245 + idx * 36} 118`}
                        fill="none"
                        stroke="#0284c7"
                        strokeWidth="3"
                        strokeLinecap="round"
                      >
                        <animateTransform
                          attributeName="transform"
                          type="translate"
                          values="0,0; 34,0"
                          dur="0.6s"
                          repeatCount="indefinite"
                        />
                        <animate attributeName="opacity" values="0.9;0.1" dur="0.6s" repeatCount="indefinite" />
                      </path>
                    ))}
                    <text x="355" y="156" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0284c7">
                      Fascicul ultrasonor îngust
                    </text>
                  </svg>
                ) : (
                  <svg viewBox="0 0 500 180" className="w-full h-auto">
                    {/* AC Source */}
                    <circle cx="65" cy="90" r="24" fill="#ffffff" stroke="#0f3f31" strokeWidth="2.5" />
                    <path d="M 52 90 Q 58 76 65 90 T 78 90" fill="none" stroke="#0f3f31" strokeWidth="2.5" />
                    <text x="65" y="132" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor">
                      Sursă AC
                    </text>

                    {/* Coil + Ferromagnetic Bar */}
                    <path d="M 89 75 L 145 75 M 89 105 L 145 105" stroke="#475569" strokeWidth="2.5" />
                    <rect x="140" y="72" width="110" height="36" rx="4" fill="#cbd5e1" stroke="#334155" strokeWidth="2">
                      <animate attributeName="width" values="110;118;104;110" dur="0.4s" repeatCount="indefinite" />
                    </rect>
                    {/* Coil windings */}
                    {[155, 175, 195, 215, 235].map((wx) => (
                      <path
                        key={wx}
                        d={`M ${wx} 62 C ${wx + 8} 62, ${wx + 8} 118, ${wx} 118`}
                        fill="none"
                        stroke="#b45309"
                        strokeWidth="3.5"
                      />
                    ))}
                    <text x="195" y="150" textAnchor="middle" fontSize="11" fontWeight="600" fill="currentColor">
                      Bobină + bară feromagnetică
                    </text>

                    {[0, 1, 2].map((idx) => (
                      <path
                        key={idx}
                        d={`M ${285 + idx * 36} 62 Q ${300 + idx * 36} 90 ${285 + idx * 36} 118`}
                        fill="none"
                        stroke="#0f3f31"
                        strokeWidth="3"
                        strokeLinecap="round"
                      >
                        <animateTransform
                          attributeName="transform"
                          type="translate"
                          values="0,0; 34,0"
                          dur="0.65s"
                          repeatCount="indefinite"
                        />
                      </path>
                    ))}
                  </svg>
                )}
              </div>

              <p className="text-xs sm:text-sm text-[#314238] dark:text-[#c7d6cd] leading-relaxed">
                {generatorType === 'piezo'
                  ? 'Efect piezoelectric invers: aplicând o tensiune alternativă electrozilor de pe fețele cristalului de cuarț, lamela se deformează periodic cu aceeași frecvență, generând ultrasunete până la ~150 MHz.'
                  : 'Magnetostricțiune: o bară feromagnetică aflată în câmpul magnetic alternativ al unei bobine se lungește și se scurtează periodic, generând unde ultrasonore de putere mare.'}
              </p>

              <TouchControl
                label="Frecvența sursei AC"
                symbol="ν"
                unit="kHz"
                value={usFreqKhz}
                min={25}
                max={3000}
                step={25}
                onChange={setUsFreqKhz}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <ReadoutCard label="frecvența ν" value={`${usFreqKhz} kHz`} accent="emerald" />
                <ReadoutCard label="λ în apă / țesut" value={`${wavelengthWaterMm.toFixed(2)} mm`} accent="blue" />
              </div>
            </div>

            </div>
        </div>
      )}

      {subTab === 'cavitatie' && (
        <div>
            <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-semibold text-[#142019] dark:text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400" />
                  Fenomenul de cavitație în lichide
                </h2>
              </div>

              <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] overflow-hidden">
                <canvas role="img" aria-label="Animație de cavitație" ref={cavitationCanvasRef} className="w-full h-[180px] block" />
              </div>

              <TouchControl
                label="Intensitatea câmpului ultrasonor"
                value={cavitationIntensity}
                min={0.2}
                max={1}
                step={0.1}
                decimals={1}
                onChange={setCavitationIntensity}
              />

              <p className="text-xs text-[#4a5d52] dark:text-[#a6b8ad] leading-relaxed">
                Datorită variațiilor mari de presiune, în lichid apar microgoluri (bule) cu gaze și vapori care vibrează și apoi implodează violent, producând șocuri hidraulice locale foarte mari (curățare, emulsii, dar și erodarea elicelor).
              </p>

              {/* Active vs Passive Applications */}
              <details className="pt-2 border-t border-[#e2e8e1] dark:border-[#24332b] space-y-3">
                <summary>Aplicații tehnice și medicale</summary>
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl border border-[#dce3db] dark:border-[#283930] p-1 bg-[#f6f8f5] dark:bg-[#101814]">
                    <button
                      type="button"
                      onClick={() => setAppCategory('pasive')}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${
                        appCategory === 'pasive'
                          ? 'bg-white dark:bg-[#1c2b24] text-[#0f3f31] dark:text-emerald-300 shadow-xs'
                          : 'text-[#5b6c62]'
                      }`}
                    >
                      Pasive (investigare)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAppCategory('active')}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${
                        appCategory === 'active'
                          ? 'bg-white dark:bg-[#1c2b24] text-[#0f3f31] dark:text-emerald-300 shadow-xs'
                          : 'text-[#5b6c62]'
                      }`}
                    >
                      Active (intervenție)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(appCategory === 'active' ? ACTIVE_APPS : PASSIVE_APPS).map((app) => (
                    <div
                      key={app.title}
                      className="rounded-xl border border-[#e2e8e1] dark:border-[#24332b] bg-[#f8faf7] dark:bg-[#111a16] p-3"
                    >
                      <div className="text-xs font-bold text-[#0f3f31] dark:text-emerald-400">
                        {app.title}
                      </div>
                      <p className="text-[11px] text-[#4a5d52] dark:text-[#9cb0a4] mt-1 leading-relaxed">
                        {app.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </details>
            </div>
        </div>
      )}

      {/* SUB-TAB 2: INFRASUNETE ȘI PROTECȚIA MEDIULUI */}
      {subTab === 'infrasunete' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-4">
            <h2 className="text-lg font-semibold text-[#142019] dark:text-white flex items-center gap-2">
              <Waves className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              Infrasunete (&lt; 16 Hz) — surse și efecte
            </h2>
            <p className="text-sm text-[#314238] dark:text-[#c7d6cd] leading-relaxed">
              Infrasunetele sunt oscilații mecanice cu frecvența sub 16 Hz. Având lungimi de undă foarte mari (zeci de metri în aer), ele se atenuează extrem de greu și pot intra în rezonanță cu cavități, clădiri sau organe interne.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  title: 'Surse naturale',
                  body: 'Furtuni, erupții vulcanice, valuri oceanice, maree, cascade și vânturi puternice (de ex. Föhn sau Mistral).',
                },
                {
                  title: 'Surse artificiale și industriale',
                  body: 'Decolarea avioanelor cu reacție, lansarea rachetelor, vibrația podurilor, motoare navale și explozii.',
                },
                {
                  title: 'Efecte asupra organismelor',
                  body: 'Animalele pot percepe pulsurile care preced cutremurele; la oameni expunerea prelungită poate scădea reflexele, orientarea și echilibrul.',
                },
                {
                  title: 'Rezonanța în cavități',
                  body: 'La explozii, unda infrasonică rezonează în cavitățile întâlnite, fiind responsabilă pentru spargerea geamurilor.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border border-[#e2e8e1] dark:border-[#24332b] bg-[#f8faf7] dark:bg-[#111a16] p-3.5"
                >
                  <div className="text-xs font-bold text-[#142019] dark:text-white">{card.title}</div>
                  <p className="text-xs text-[#4a5d52] dark:text-[#9cb0a4] mt-1 leading-relaxed">{card.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#142019] dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400" />
              Calculator ecranare și lungime de undă
            </h2>
            <p className="text-xs text-[#55675c] dark:text-[#96a89e]">
              Compară cât de ușor se poate bloca un sunet înalt/ultrasunet față de un infrasunet în funcție de lungimea de undă λ.
            </p>

            <TouchControl
              label="Frecvența undei în aer"
              symbol="ν"
              unit="Hz"
              value={barrierFreqHz}
              min={5}
              max={20000}
              step={5}
              onChange={setBarrierFreqHz}
            />

            <div className="grid grid-cols-2 gap-2.5">
              <ReadoutCard label="frecvența ν" value={`${barrierFreqHz} Hz`} accent="emerald" />
              <ReadoutCard
                label="lungimea λ"
                value={barrierLambdaCm >= 100 ? `${(barrierLambdaCm / 100).toFixed(2)} m` : `${barrierLambdaCm.toFixed(1)} cm`}
                accent="amber"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Infrasunet (10 Hz)', f: 10 },
                { label: 'Voce (500 Hz)', f: 500 },
                { label: 'Sunet înalt (16 kHz)', f: 16000 },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => setBarrierFreqHz(b.f)}
                  className="min-h-[38px] px-3 rounded-lg border border-[#dce3db] dark:border-[#283930] bg-[#f8faf7] dark:bg-[#17221d] text-xs font-medium"
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-[#eef5f0] dark:bg-emerald-950/30 border border-[#d4e4d9] dark:border-emerald-900/50 p-3.5 text-xs text-[#1f3b2e] dark:text-[#cde3d5]">
              {barrierLambdaCm < 5
                ? `Cu λ ≈ ${barrierLambdaCm.toFixed(1)} cm, o barieră absorbantă de doar 3–4 cm din vată de sticlă sau spumă poliuretanică oprește eficient propagarea.`
                : `Cu λ ≈ ${(barrierLambdaCm / 100).toFixed(2)} m, unda ocolește ușor obstacolele mici prin difracție și este greu de izolat fonic.`}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: DATE SIMULATE ȘI EXPORT CSV / JSON */}
      {subTab === 'export' && (
        <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#142019] dark:text-white flex items-center gap-2">
                <Database className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400" />
                Jurnalul datelor simulate
              </h2>
              <p className="text-xs text-[#5c6d63] dark:text-[#96a89e] mt-0.5">
                Exportă măsurătorile din simulatoare în format CSV (compatibil Excel) sau JSON.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onGenerateSweep}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#dce3db] dark:border-[#283930] bg-[#f8faf7] dark:bg-[#17221d] text-xs font-semibold hover:bg-[#eef5f0]"
              >
                + Generează serie demo (8 puncte)
              </button>

              <button
                type="button"
                disabled={logs.length === 0}
                onClick={() => exportLogsToCSV(logs)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0f3f31] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#155240] disabled:opacity-45"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                disabled={logs.length === 0}
                onClick={() => exportLogsToJSON(logs)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#0f3f31] text-[#0f3f31] dark:border-emerald-400 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#eef5f0] dark:hover:bg-emerald-950/40 disabled:opacity-45"
              >
                <FileJson className="w-4 h-4" />
                <span>Export JSON</span>
              </button>

              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLogs}
                  aria-label="Șterge toate măsurătorile"
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#cfd9cf] dark:border-[#283930] p-8 text-center space-y-2">
              <Download className="w-7 h-7 mx-auto text-[#7c8f83]" />
              <div className="text-sm font-medium text-[#2c3c33] dark:text-[#d0ddd5]">
                Nu există încă măsurători înregistrate
              </div>
              <p className="text-xs text-[#5c6d63] dark:text-[#96a89e] max-w-md mx-auto">
                Apasă „Înregistrează” în orice simulator (Unde sonore, Bătăi, Decibeli, Ecou) sau folosește butonul „Generează serie demo” de mai sus.
              </p>
            </div>
          ) : (
            <div role="region" aria-label="Tabel de măsurători" tabIndex={0} className="acoustics-log overflow-auto rounded-xl border border-[#dce3db] dark:border-[#24332b]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f7f4] dark:bg-[#18241e] text-[#4a5d52] dark:text-[#a6b8ad] border-b border-[#dce3db] dark:border-[#24332b]">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Oră</th>
                    <th className="py-2.5 px-3 font-semibold">Experiment</th>
                    <th className="py-2.5 px-3 font-semibold">Descriere</th>
                    <th className="py-2.5 px-3 font-semibold">Parametri măsurați</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2ed] dark:divide-[#202d26] font-mono tabular-nums">
                  {logs.map((row) => (
                    <tr key={row.id} className="hover:bg-[#f8faf7] dark:hover:bg-[#192620]">
                      <td className="py-2.5 px-3 whitespace-nowrap text-[#5c6d63] dark:text-[#96a89e]">
                        {row.timestamp}
                      </td>
                      <td className="py-2.5 px-3 font-sans font-semibold text-[#0f3f31] dark:text-emerald-300 whitespace-nowrap">
                        {row.experiment}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-[#142019] dark:text-[#e9f0eb]">
                        {row.summary}
                      </td>
                      <td className="py-2.5 px-3 text-[#314238] dark:text-[#c7d6cd]">
                        {Object.entries(row.parameters)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' · ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
