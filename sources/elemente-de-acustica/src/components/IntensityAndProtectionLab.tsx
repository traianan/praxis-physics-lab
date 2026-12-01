import React, { useEffect, useState } from 'react';
import {
  Volume2,
  ShieldCheck,
  AlertTriangle,
  PlusCircle,
  ArrowRight,
  Gauge,
} from 'lucide-react';
import { DECIBEL_REFERENCES } from '../data/acousticsData';
import { audioEngine } from '../utils/audioEngine';
import { SimulationLogEntry } from '../utils/exportData';
import { TouchControl } from './TouchControl';
import { ReadoutCard } from './ReadoutCard';

export type IntensitySubTab = 'decibeli' | 'protectie';

interface IntensityAndProtectionLabProps {
  subTab: IntensitySubTab;
  onSubTabChange: (sub: IntensitySubTab) => void;
  presetPayload?: Record<string, number | string> | null;
  soundEnabled: boolean;
  onLogMeasurement: (entry: Omit<SimulationLogEntry, 'id' | 'timestamp'>) => void;
  onJumpToTab: (tab: 'unde' | 'intensitate' | 'aplicatii' | 'practica', sub?: string) => void;
}

const PROTECTION_OPTIONS = [
  { id: 'none', name: 'Fără protecție auditivă', attenuation: 0, note: 'Expunere directă a timpanului și urechii interne.' },
  { id: 'cotton', name: 'Tampoane vată / hârtie', attenuation: 7, note: 'Reducere slabă (~7 dB), neindicată pentru zgomote puternice.' },
  { id: 'earplugs', name: 'Dopuri interne (Earplugs)', attenuation: 20, note: 'Reducere eficientă de 15–30 dB dacă sunt introduse corect.' },
  { id: 'earmuffs', name: 'Căști antifonice (Earmuffs)', attenuation: 25, note: 'Izolează pavilionul și canalul auditiv cu ~25 dB.' },
  { id: 'combo', name: 'Combinat (Dopuri + Căști)', attenuation: 35, note: 'Combinarea adaugă încă 10–15 dB atenuare pentru medii extreme.' },
];

function formatSci(val: number): string {
  if (val === 0) return '0';
  const exp = Math.floor(Math.log10(val));
  const mant = val / Math.pow(10, exp);
  return `${mant.toFixed(2)} × 10^${exp}`;
}

export const IntensityAndProtectionLab: React.FC<IntensityAndProtectionLabProps> = ({
  subTab,
  onSubTabChange,
  presetPayload,
  soundEnabled,
  onLogMeasurement,
  onJumpToTab,
}) => {
  const [levelDb, setLevelDb] = useState<number>(60);
  const [distanceM, setDistanceM] = useState<number>(2);
  const [ambientDb, setAmbientDb] = useState<number>(100);
  const [exposureHours, setExposureHours] = useState<number>(2);
  const [protectionId, setProtectionId] = useState<string>('none');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (presetPayload && typeof presetPayload.levelDb === 'number') {
      setLevelDb(presetPayload.levelDb);
    }
  }, [presetPayload]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  // I = I0 * 10^(L/10)
  const intensityWm2 = 1e-12 * Math.pow(10, levelDb / 10);
  const ratioI0 = Math.pow(10, levelDb / 10);
  // Power of equivalent isotropic source at distanceM: P = I * 4 * pi * r^2
  const sourcePowerW = intensityWm2 * 4 * Math.PI * distanceM * distanceM;

  // Protection calculations
  const protection = PROTECTION_OPTIONS.find((p) => p.id === protectionId) || PROTECTION_OPTIONS[0];
  const effectiveDb = Math.max(0, ambientDb - protection.attenuation);

  // Equal-energy classroom model using the NIOSH shift reference (85 dBA for 8 h).
  const referenceHours = 8 * 2 ** ((85 - effectiveDb) / 3);
  const isBelowReference = exposureHours <= referenceHours;

  const previewDbTone = (db: number) => {
    if (!soundEnabled) {
      showToast('Activează sunetul din bara de sus pentru previzualizare audio.');
      return;
    }
    // Safe perceptual scaling so 140 dB never hurts the user's speakers!
    const safeGain = Math.min(0.28, Math.max(0.015, (db / 140) * 0.26));
    audioEngine.playPureTone(1000, safeGain, 0.55);
  };

  return (
    <div className="space-y-4">
      {toastMsg && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 z-50 px-4 py-2.5 rounded-xl bg-[#0f3f31] text-white text-xs font-medium shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-1.5 flex items-center gap-1.5 flex-wrap acoustics-tabs">
        {[
          { id: 'decibeli', label: 'Intensitate I și decibeli (dB)' },
          { id: 'protectie', label: 'Protecția auzului și zgomotul' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
              aria-pressed={subTab === item.id}
            onClick={() => onSubTabChange(item.id as IntensitySubTab)}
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

      {subTab === 'decibeli' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#142019] dark:text-white flex items-center gap-2">
                  <Gauge className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400" />
                  Intensitatea sonoră I și scara în decibeli (dB)
                </h2>
                <p className="text-xs text-[#5c6d63] dark:text-[#96a89e] font-mono mt-0.5">
                  I = E / (Δt · S) · L = 10 · lg(I / I₀) · I₀ = 10⁻¹² W/m²
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => previewDbTone(levelDb)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0f3f31] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#155240]"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Sunet referință 1 kHz</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogMeasurement({
                      experiment: 'Intensitate dB',
                      summary: `Nivel ${levelDb} dB (I = ${formatSci(intensityWm2)} W/m²)`,
                      parameters: {
                        Nivel_L_dB: levelDb,
                        Intensitate_W_m2: formatSci(intensityWm2),
                        Raport_I_I0: ratioI0 >= 1e6 ? formatSci(ratioI0) : Math.round(ratioI0),
                        Distanță_sursă_m: distanceM,
                      },
                    });
                    showToast('Măsurătoare de intensitate salvată!');
                  }}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#dce3db] dark:border-[#283930] text-xs font-semibold text-[#0f3f31] dark:text-emerald-300 inline-flex items-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Înregistrează</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Readouts + Visual Bar Meter */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <ReadoutCard label="nivel sonor L" value={`${levelDb} dB`} accent="emerald" />
                  <ReadoutCard label="intensitate I" value={`${formatSci(intensityWm2)} W/m²`} accent="blue" />
                  <ReadoutCard
                    label="raport I / I₀"
                    value={ratioI0 >= 1e5 ? formatSci(ratioI0) : `${Math.round(ratioI0)}×`}
                    accent="amber"
                  />
                  <ReadoutCard
                    label={`putere P (la ${distanceM}m)`}
                    value={`${sourcePowerW < 0.01 ? formatSci(sourcePowerW) : sourcePowerW.toFixed(3)} W`}
                    accent="slate"
                  />
                </div>

                {/* Visual Decibel Gauge */}
                <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-[#fafbf9] dark:bg-[#0e1612] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span>0 dB (Prag audibilitate)</span>
                    <span className="text-amber-700 dark:text-amber-400">85 dB (Risc)</span>
                    <span className="text-rose-700 dark:text-rose-400">130 dB (Durere)</span>
                  </div>

                  <div className="relative h-7 rounded-full bg-[#e6ece6] dark:bg-[#1e2c25] overflow-hidden border border-[#d2dcd3] dark:border-[#2a3b32]">
                    <div
                      className={`h-full transition-all duration-200 ${
                        levelDb >= 120
                          ? 'bg-rose-600'
                          : levelDb >= 85
                            ? 'bg-amber-500'
                            : 'bg-[#0f3f31] dark:bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, (levelDb / 140) * 100)}%` }}
                    />
                    {/* Threshold markers */}
                    <div className="absolute top-0 bottom-0 w-0.5 bg-amber-800/60" style={{ left: `${(85 / 140) * 100}%` }} />
                    <div className="absolute top-0 bottom-0 w-0.5 bg-rose-900/70" style={{ left: `${(130 / 140) * 100}%` }} />
                  </div>

                  <div className="text-xs sm:text-sm text-[#2c3c33] dark:text-[#d0ddd5] flex items-center justify-between flex-wrap gap-2 pt-1">
                    <span>
                      <strong>Fiecare +10 dB</strong> înseamnă o creștere de <strong>10 ori</strong> a intensității fizice <span className="font-mono">I</span>.
                    </span>
                    <span
                      className={`font-semibold ${
                        levelDb >= 130
                          ? 'text-rose-700 dark:text-rose-400'
                          : levelDb >= 85
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-[#0f3f31] dark:text-emerald-400'
                      }`}
                    >
                      {levelDb >= 130
                        ? 'Pragul senzației de durere'
                        : levelDb >= 85
                          ? 'Zonă de risc auditiv'
                          : 'Zonă de confort / siguranță'}
                    </span>
                  </div>
                </div>

                {/* Sound Qualities Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#e2e8e1] dark:border-[#24332b] p-3.5 bg-[#f8faf7] dark:bg-[#111a16]">
                    <div className="text-sm font-semibold text-[#142019] dark:text-white">
                      Nivel fizic vs. tărie auditivă
                    </div>
                    <p className="text-xs text-[#4a5d52] dark:text-[#9cb0a4] mt-1 leading-relaxed">
                      Două sunete de aceeași intensitate fizică I, dar cu frecvențe diferite, nu produc aceeași senzație auditivă. Sensibilitatea maximă a auzului uman este între <strong>2 kHz și 3 kHz</strong> (prag ~5 dB).
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#e2e8e1] dark:border-[#24332b] p-3.5 bg-[#f8faf7] dark:bg-[#111a16]">
                    <div className="text-sm font-semibold text-[#142019] dark:text-white">
                      Cele 4 calități ale sunetului
                    </div>
                    <p className="text-xs text-[#4a5d52] dark:text-[#9cb0a4] mt-1 leading-relaxed">
                      Din punct de vedere anatomo-fiziologic, distingem: <strong>intensitatea</strong> (tăria), <strong>înălțimea</strong> (dată de frecvență), <strong>timbrul</strong> (dat de armonice) și <strong>durata</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Sliders + Reference Presets */}
              <div className="lg:col-span-5 rounded-xl border border-[#e2e8e1] dark:border-[#24332b] bg-[#fafbf9] dark:bg-[#111a16] p-4 space-y-4">
                <TouchControl
                  label="Nivel de intensitate sonoră"
                  symbol="L"
                  unit="dB"
                  value={levelDb}
                  min={0}
                  max={140}
                  step={1}
                  onChange={setLevelDb}
                />

                <TouchControl
                  label="Distanța față de sursă"
                  symbol="r"
                  unit="m"
                  value={distanceM}
                  min={1}
                  max={50}
                  step={1}
                  onChange={setDistanceM}
                />

                <div className="pt-2 border-t border-[#e2e8e1] dark:border-[#24332b]">
                  <div className="text-xs font-semibold text-[#55675c] dark:text-[#96a89e] mb-2">
                    Surse sonore tipice (selectează pentru comparare)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[192px] overflow-y-auto pr-1">
                    {DECIBEL_REFERENCES.map((ref) => (
                      <button
                        key={ref.label}
                        type="button"
                        onClick={() => setLevelDb(ref.levelDb)}
                        className={`min-h-[42px] px-3 py-1.5 rounded-lg border text-left text-xs transition-colors flex items-center justify-between gap-2 ${
                          levelDb === ref.levelDb
                            ? 'border-[#0f3f31] bg-[#0f3f31] text-white'
                            : 'border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] hover:bg-[#eef5f0]'
                        }`}
                      >
                        <span>{ref.label}</span>
                        <span className="font-mono font-semibold shrink-0">{ref.levelDb} dB</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'protectie' && (
        <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#142019] dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400" />
                Simulator de protecție auditivă și limite de expunere
              </h2>
              <p className="text-xs text-[#5c6d63] dark:text-[#96a89e] mt-0.5">
                Testează eficiența protectoarelor auditive pentru diferite medii zgomotoase
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToTab('unde', 'urechea')}
              className="text-xs font-semibold text-[#0f3f31] dark:text-emerald-300 underline underline-offset-4 inline-flex items-center gap-1"
            >
              <span>Vezi anatomia urechii</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 space-y-4 rounded-xl border border-[#e2e8e1] dark:border-[#24332b] bg-[#fafbf9] dark:bg-[#111a16] p-4">
              <TouchControl
                label="Nivelul zgomotului ambiental"
                symbol={<>L<sub>ext</sub></>}
                unit="dB"
                value={ambientDb}
                min={65}
                max={145}
                step={5}
                onChange={setAmbientDb}
              />

              <TouchControl
                label="Durata zilnică de expunere"
                symbol="t"
                unit="ore"
                value={exposureHours}
                min={0.25}
                max={12}
                step={0.25}
                decimals={2}
                onChange={setExposureHours}
              />

              <div className="space-y-2 pt-2 border-t border-[#e2e8e1] dark:border-[#24332b]">
                <div className="text-xs font-semibold text-[#55675c] dark:text-[#96a89e]">
                  Echipament de protecție utilizat
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PROTECTION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setProtectionId(opt.id)}
                      className={`w-full min-h-[46px] px-3.5 py-2 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 ${
                        protectionId === opt.id
                          ? 'border-[#0f3f31] bg-[#eef5f0] text-[#0f3f31] dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold">{opt.name}</div>
                        <div className="text-[11px] opacity-80">{opt.note}</div>
                      </div>
                      <span className="font-mono text-xs font-semibold shrink-0">-{opt.attenuation} dB</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <ReadoutCard label="zgomot extern" value={`${ambientDb} dB`} accent="slate" />
                <ReadoutCard label="atenuare" value={`-${protection.attenuation} dB`} accent="blue" />
                <ReadoutCard
                  label="nivel la timpan"
                  value={`${effectiveDb} dB`}
                  accent={effectiveDb >= 85 ? 'rose' : 'emerald'}
                />
              </div>

              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  isBelowReference
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50/80 text-rose-950 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  {isBelowReference ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-700 dark:text-rose-400" />
                  )}
                  <span>
                    {isBelowReference
                      ? 'Expunere sub reperul zilnic din model'
                      : 'Expunere peste reperul zilnic din model'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed">
                  Reper calculat: <strong className="font-mono">
                    {referenceHours >= 24 ? 'peste 24 h' : referenceHours >= 1 ? referenceHours.toFixed(2) + ' h' : Math.round(referenceHours * 3600) + ' s'}
                  </strong>
                </p>
                <p className="text-xs leading-relaxed">
                  Model didactic pentru zgomot continuu: reperul ocupațional este 85 dBA timp de 8 ore, iar la fiecare 3 dB în plus durata se înjumătățește. Atenuarea echipamentului este estimată.
                  {' '}<a href="https://www.cdc.gov/niosh/noise/about/noise.html" target="_blank" rel="noopener">Sursa NIOSH</a>
                </p>
              </div>

              <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-[#f8faf7] dark:bg-[#111a16] p-4 space-y-2.5 text-xs text-[#314238] dark:text-[#c7d6cd]">
                <div className="font-semibold text-sm text-[#142019] dark:text-white">
                  Semne de avertizare și efecte ale zgomotului excesiv
                </div>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    Un zgomot este periculos dacă trebuie să strigi pentru a-ți auzi vocea peste el, dacă apar dureri de urechi sau țiuituri (tinitus) după expunere.
                  </li>
                  <li>
                    <strong>Verificarea protectoarelor:</strong> Schimbarea felului în care îți auzi vocea poate indica o etanșare, dar atenuarea reală depinde de potrivire și se verifică printr-un test de etanșare.
                  </li>
                  <li>
                    <strong>Efecte asupra organismului:</strong> accelerarea ritmului cardiac, creșterea presiunii arteriale, oboseală și accentuarea stresului.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
