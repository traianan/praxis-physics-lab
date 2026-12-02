import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, Download, FileJson } from 'lucide-react';
import {
  computeNewtonRingRadiusMm,
  computeParallelPlateDeltaNm,
  exportToCSV,
  exportToJSON,
  YoungParams,
} from '../utils/optics';
import { soundEngine } from '../utils/audio';

type CalcMode = 'young' | 'plate' | 'wedge' | 'newton' | 'haidinger';

interface OpticsCalculatorProps {
  onSendToSimulator: (preset: Partial<YoungParams>) => void;
  compact?: boolean;
}

export const OpticsCalculator: React.FC<OpticsCalculatorProps> = ({
  onSendToSimulator,
  compact = false,
}) => {
  const [mode, setMode] = useState<CalcMode>('young');

  // Young inputs
  const [lambdaNm, setLambdaNm] = useState('550');
  const [slitMm, setSlitMm] = useState('0.5');
  const [distM, setDistM] = useState('1.2');
  const [mediumN, setMediumN] = useState('1.0');
  const [orderK, setOrderK] = useState('2');
  const [plateActive, setPlateActive] = useState(false);
  const [plateEUm, setPlateEUm] = useState('1.2');
  const [plateN, setPlateN] = useState('1.56');

  // Parallel plate inputs
  const [filmDNm, setFilmDNm] = useState('170');
  const [filmN, setFilmN] = useState('1.73');
  const [filmIncDeg, setFilmIncDeg] = useState('60');
  const [filmLambdaNm, setFilmLambdaNm] = useState('500');

  // Optical wedge inputs
  const [wedgeLambdaNm, setWedgeLambdaNm] = useState('630');
  const [wedgeN, setWedgeN] = useState('1.5');
  const [wedgeAlphaArcmin, setWedgeAlphaArcmin] = useState('2.0');
  const [wedgeFringes, setWedgeFringes] = useState('10');

  // Newton rings inputs
  const [newtonLambdaNm, setNewtonLambdaNm] = useState('589');
  const [newtonRM, setNewtonRM] = useState('2.0');
  const [newtonN1, setNewtonN1] = useState('1.0');
  const [newtonK, setNewtonK] = useState('4');
  const [newtonBright, setNewtonBright] = useState(false);

  // Haidinger fringes in the focal plane of a converging lens
  const [haidingerDMm, setHaidingerDMm] = useState('0.8');
  const [haidingerN, setHaidingerN] = useState('1.5');
  const [haidingerLambdaNm, setHaidingerLambdaNm] = useState('550');
  const [haidingerFmm, setHaidingerFmm] = useState('100');
  const [haidingerQ, setHaidingerQ] = useState('1');

  const num = (v: string, fallback: number) => {
    const parsed = parseFloat(v.replace(',', '.'));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };
  const numNonNeg = (v: string, fallback: number) => {
    const parsed = parseFloat(v.replace(',', '.'));
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  };

  const youngResult = useMemo(() => {
    const lam = num(lambdaNm, 550);
    const a = num(slitMm, 0.5);
    const D = num(distM, 1.2);
    const n = num(mediumN, 1.0);
    const k = numNonNeg(orderK, 2);
    const iMm = ((lam * 1e-6) / n) * ((D * 1000) / a);
    const xkMm = k * iMm;
    const eUm = numNonNeg(plateEUm, 1.2);
    const nPl = num(plateN, 1.56);
    const shiftMm = plateActive ? ((nPl - n) * (eUm * 1e-3) * (D * 1000)) / a : 0;
    return { lam, a, D, n, k, iMm, xkMm, shiftMm, lamMediu: lam / n };
  }, [lambdaNm, slitMm, distM, mediumN, orderK, plateActive, plateEUm, plateN]);

  const plateResult = useMemo(() => {
    const d = num(filmDNm, 170);
    const n = num(filmN, 1.73);
    const inc = numNonNeg(filmIncDeg, 60);
    const lam = num(filmLambdaNm, 500);
    const calc = computeParallelPlateDeltaNm(d, n, inc, lam);
    const rRad = (calc.refractionDeg * Math.PI) / 180;
    const dMinDark = lam / (2 * n * Math.cos(rRad));
    const dMinBright = lam / (4 * n * Math.cos(rRad));
    return { d, n, inc, lam, ...calc, dMinDark, dMinBright };
  }, [filmDNm, filmN, filmIncDeg, filmLambdaNm]);

  const wedgeResult = useMemo(() => {
    const lam = num(wedgeLambdaNm, 630);
    const n = num(wedgeN, 1.5);
    const alphaMin = num(wedgeAlphaArcmin, 2.0);
    const alphaRad = (alphaMin / 60) * (Math.PI / 180);
    const iMm = (lam * 1e-6) / (2 * alphaRad * n);
    const count = Math.max(1, Math.round(num(wedgeFringes, 10)));
    const deltaDPerFringeNm = lam / (2 * n);
    const totalDeltaDUm = ((count - 1) * deltaDPerFringeNm) / 1000;
    return { lam, n, alphaMin, alphaRad, iMm, count, deltaDPerFringeNm, totalDeltaDUm };
  }, [wedgeLambdaNm, wedgeN, wedgeAlphaArcmin, wedgeFringes]);

  const newtonResult = useMemo(() => {
    const lam = num(newtonLambdaNm, 589);
    const R = num(newtonRM, 2.0);
    const n1 = num(newtonN1, 1.0);
    const k = Math.max(1, Math.round(num(newtonK, 4)));
    const rMm = computeNewtonRingRadiusMm(k, newtonBright, R, lam, n1);
    const dUm = (((rMm * 1e-3) ** 2) / (2 * R)) * 1e6;
    return { lam, R, n1, k, rMm, dUm };
  }, [newtonLambdaNm, newtonRM, newtonN1, newtonK, newtonBright]);

  const haidingerResult = useMemo(() => {
    const dMm = num(haidingerDMm, 0.8);
    const n = num(haidingerN, 1.5);
    const lamNm = num(haidingerLambdaNm, 550);
    const fMm = num(haidingerFmm, 100);
    const q = Math.max(0, Math.round(numNonNeg(haidingerQ, 1)));
    const radiusMm = fMm * Math.sqrt((q * n * lamNm * 1e-6) / dMm);
    const lambdaMm = lamNm * 1e-6;
    const centralPhase = (2 * n * dMm) / lambdaMm + 0.5;
    const centralIntensityRatio = Math.cos(Math.PI * centralPhase) ** 2;
    return { dMm, n, lamNm, fMm, q, radiusMm, centralIntensityRatio, centralPhase };
  }, [haidingerDMm, haidingerN, haidingerLambdaNm, haidingerFmm, haidingerQ]);

  const handleExportCalc = (format: 'csv' | 'json') => {
    soundEngine.playExport();
    const payload =
      mode === 'young'
        ? { modul: 'Dispozitiv Young', ...youngResult }
        : mode === 'plate'
          ? { modul: 'Lamă cu fețe plane și paralele', ...plateResult }
          : mode === 'wedge'
            ? { modul: 'Pană optică', ...wedgeResult }
            : mode === 'newton'
              ? { modul: 'Inelele lui Newton', isBright: newtonBright, ...newtonResult }
              : { modul: 'Inelele lui Haidinger', ...haidingerResult };

    if (format === 'json') {
      exportToJSON(`calculator-${mode}.json`, payload);
    } else {
      const entries = Object.entries(payload);
      exportToCSV(
        `calculator-${mode}.csv`,
        entries.map(([k]) => k),
        [entries.map(([, v]) => String(v))]
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode selector tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#DCE3DE] bg-[#F4F7F5] p-1">
          {(
            [
              { id: 'young', label: 'Dispozitiv Young' },
              { id: 'plate', label: 'Lamă plan-paralelă' },
              { id: 'wedge', label: 'Pană optică' },
              { id: 'newton', label: 'Inelele lui Newton' },
              { id: 'haidinger', label: 'Inelele lui Haidinger' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setMode(tab.id);
              }}
              className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === tab.id
                  ? 'bg-[#0D3B2E] text-white shadow-sm'
                  : 'text-[#2A3932] hover:text-[#111C18]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!compact && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportCalc('csv')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2D27] hover:border-[#0D3B2E]"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => handleExportCalc('json')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2D27] hover:border-[#0D3B2E]"
            >
              <FileJson className="w-3.5 h-3.5" />
              Export JSON
            </button>
          </div>
        )}
      </div>

      {/* Mode content */}
      {mode === 'young' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-white p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111C18]">
              <Calculator className="w-4 h-4 text-[#0D3B2E]" />
              Date de intrare — Dispozitiv Young
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Lungime de undă λ₀ (nm)" value={lambdaNm} onChange={setLambdaNm} />
              <InputField label="Distanță fante a (mm)" value={slitMm} onChange={setSlitMm} />
              <InputField label="Distanță ecran D (m)" value={distM} onChange={setDistM} />
              <InputField label="Indice mediu n" value={mediumN} onChange={setMediumN} />
              <InputField label="Ordin maxim k" value={orderK} onChange={setOrderK} />
            </div>

            <div className="border-t border-[#E6ECE8] pt-3">
              <label className="flex items-center gap-2 text-xs font-medium text-[#1F2D27] cursor-pointer">
                <input
                  type="checkbox"
                  checked={plateActive}
                  onChange={(e) => setPlateActive(e.target.checked)}
                  className="h-4 w-4 accent-[#0D3B2E]"
                />
                Include lamă transparentă în fața unei fante
              </label>
              {plateActive && (
                <div className="grid grid-cols-2 gap-3 mt-2.5">
                  <InputField label="Grosime lamă e (μm)" value={plateEUm} onChange={setPlateEUm} />
                  <InputField label="Indicele lamei nₗₐₘₐ" value={plateN} onChange={setPlateN} />
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="text-sm font-semibold text-[#0D3B2E]">Rezultate calculate</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <ResultCard
                  label="Interfranja i"
                  value={`${youngResult.iMm.toFixed(4)} mm`}
                  formula={`i = (λ₀ / n) · (D / a)`}
                />
                <ResultCard
                  label={`Poziția maximului xₖ (k = ${youngResult.k})`}
                  value={`${youngResult.xkMm.toFixed(4)} mm`}
                  formula="xₖ = k · i"
                />
                <ResultCard
                  label="Lungime de undă în mediu λ"
                  value={`${youngResult.lamMediu.toFixed(1)} nm`}
                  formula={`λ = λ₀ / n`}
                />
                <ResultCard
                  label="Deplasarea cu lamă Δ"
                  value={`${youngResult.shiftMm.toFixed(4)} mm`}
                  formula="Δ = (nₗ − n) · e · D / a"
                />
              </div>
            </div>

            {!compact && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCalculate();
                  onSendToSimulator({
                    wavelengthNm: Math.max(380, Math.min(750, youngResult.lam)),
                    slitDistanceMm: Math.max(0.15, Math.min(2.0, youngResult.a)),
                    screenDistanceM: Math.max(0.5, Math.min(3.0, youngResult.D)),
                    mediumIndex: Math.max(1.0, Math.min(1.7, youngResult.n)),
                    hasPlate: plateActive,
                    plateThicknessUm: numNonNeg(plateEUm, 1.2),
                    plateIndex: num(plateN, 1.56),
                    whiteLight: false,
                  });
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0D3B2E] px-4 py-2 text-xs font-medium text-white hover:bg-[#145341]"
              >
                Trimite parametrii în Simulatorul în timp real
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'plate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-white p-4 space-y-3">
            <div className="text-sm font-semibold text-[#111C18]">Date de intrare — Lamă cu fețe plane</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Grosime peliculă d (nm)" value={filmDNm} onChange={setFilmDNm} />
              <InputField label="Indice refracție n" value={filmN} onChange={setFilmN} />
              <InputField label="Unghi incidență i (°)" value={filmIncDeg} onChange={setFilmIncDeg} />
              <InputField label="Lungime de undă λ₀ (nm)" value={filmLambdaNm} onChange={setFilmLambdaNm} />
            </div>
          </div>
          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-4 space-y-2.5">
            <div className="text-sm font-semibold text-[#0D3B2E]">Rezultate (în lumină reflectată)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <ResultCard
                label="Diferență de drum δ"
                value={`${plateResult.deltaNm.toFixed(1)} nm`}
                formula={`δ = 2·d·n·cos(${plateResult.refractionDeg.toFixed(1)}°) + λ₀/2`}
              />
              <ResultCard
                label="Intensitate reflectată"
                value={`${(plateResult.intensityRatio * 100).toFixed(1)}%`}
                formula={plateResult.state}
              />
              <ResultCard
                label="Grosime minimă întunecată"
                value={`${plateResult.dMinDark.toFixed(1)} nm`}
                formula="dₘᵢₙ = λ₀ / (2·n·cos r)"
              />
              <ResultCard
                label="Grosime minimă luminoasă"
                value={`${plateResult.dMinBright.toFixed(1)} nm`}
                formula="dₘᵢₙ = λ₀ / (4·n·cos r)"
              />
            </div>
          </div>
        </div>
      )}

      {mode === 'wedge' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-white p-4 space-y-3">
            <div className="text-sm font-semibold text-[#111C18]">Date de intrare — Pană optică</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Lungime de undă λ₀ (nm)" value={wedgeLambdaNm} onChange={setWedgeLambdaNm} />
              <InputField label="Indice refracție pană n" value={wedgeN} onChange={setWedgeN} />
              <InputField label="Unghiul penei α (minute arc)" value={wedgeAlphaArcmin} onChange={setWedgeAlphaArcmin} />
              <InputField label="Număr franje luminoase" value={wedgeFringes} onChange={setWedgeFringes} />
            </div>
          </div>
          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-4 space-y-2.5">
            <div className="text-sm font-semibold text-[#0D3B2E]">Rezultate — Franje de egală grosime</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <ResultCard
                label="Interfranja i"
                value={`${wedgeResult.iMm.toFixed(3)} mm`}
                formula={`i = λ₀ / (2·α·n)`}
              />
              <ResultCard
                label="Pas grosime între franje"
                value={`${wedgeResult.deltaDPerFringeNm.toFixed(1)} nm`}
                formula={`Δd₁ = λ₀ / (2·n)`}
              />
              <ResultCard
                label={`Variație pe ${wedgeResult.count} franje`}
                value={`${wedgeResult.totalDeltaDUm.toFixed(3)} μm`}
                formula={`(${wedgeResult.count} − 1) · Δd₁`}
              />
              <ResultCard
                label="Unghi α în radiani"
                value={`${(wedgeResult.alphaRad * 1e4).toFixed(2)}·10⁻⁴ rad`}
                formula={`${wedgeResult.alphaMin}′`}
              />
            </div>
          </div>
        </div>
      )}

      {mode === 'newton' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-white p-4 space-y-3">
            <div className="text-sm font-semibold text-[#111C18]">Date de intrare — Inelele lui Newton</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Lungime de undă λ₀ (nm)" value={newtonLambdaNm} onChange={setNewtonLambdaNm} />
              <InputField label="Raza lentilei R (m)" value={newtonRM} onChange={setNewtonRM} />
              <InputField label="Indice strat intersticial n₁" value={newtonN1} onChange={setNewtonN1} />
              <InputField label="Ordinul inelului k (≥1)" value={newtonK} onChange={setNewtonK} />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setNewtonBright(false)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                  !newtonBright ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white' : 'border-[#DCE3DE] bg-white text-[#2A3932]'
                }`}
              >
                Inel întunecat (minim)
              </button>
              <button
                type="button"
                onClick={() => setNewtonBright(true)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                  newtonBright ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white' : 'border-[#DCE3DE] bg-white text-[#2A3932]'
                }`}
              >
                Inel luminos (maxim)
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-4 space-y-2.5">
            <div className="text-sm font-semibold text-[#0D3B2E]">Rezultate — Inel ordin {newtonResult.k}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <ResultCard
                label={`Raza inelului rₖ (k = ${newtonResult.k})`}
                value={`${newtonResult.rMm.toFixed(3)} mm`}
                formula={newtonBright ? 'rₖ = √[(k − 0,5)·λ₀·R / n₁]' : 'rₖ = √[k·λ₀·R / n₁]'}
              />
              <ResultCard
                label={`Grosimea stratului dₖ (k = ${newtonResult.k})`}
                value={`${newtonResult.dUm.toFixed(3)} μm`}
                formula="dₖ = rₖ² / (2·R)"
              />
            </div>
          </div>
        </div>
      )}

      {mode === 'haidinger' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-white p-4 space-y-3">
            <div className="text-sm font-semibold text-[#111C18]">Date de intrare — Inelele lui Haidinger</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Grosimea lamei d (mm)" value={haidingerDMm} onChange={setHaidingerDMm} />
              <InputField label="Indicele lamei n" value={haidingerN} onChange={setHaidingerN} />
              <InputField label="Lungimea de undă λ₀ (nm)" value={haidingerLambdaNm} onChange={setHaidingerLambdaNm} />
              <InputField label="Distanța focală f (mm)" value={haidingerFmm} onChange={setHaidingerFmm} />
              <InputField label="Diferența de ordin q (≥0)" value={haidingerQ} onChange={setHaidingerQ} />
            </div>
          </div>
          <div className="lg:col-span-6 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-4 space-y-2.5">
            <div className="text-sm font-semibold text-[#0D3B2E]">Rezultate în aproximația paraxială</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <ResultCard label={`Raza pentru q = ${haidingerResult.q}`} value={`${haidingerResult.radiusMm.toFixed(3)} mm`} formula="ρ(q) ≈ f·√(q·n·λ₀/d)" />
              <ResultCard label="Pasul radial pătratic" value={`${(haidingerResult.radiusMm ** 2 / Math.max(1, haidingerResult.q)).toFixed(3)} mm²`} formula="Δ(ρ²) ≈ n·λ₀·f²/d" />
              <ResultCard label="Faza în centru" value={`${(haidingerResult.centralPhase % 1).toFixed(3)} λ₀`} formula="δ₀/λ₀ = 2nd/λ₀ + 1/2" />
              <ResultCard label="Intensitate relativă în centru" value={`${(haidingerResult.centralIntensityRatio * 100).toFixed(1)}%`} formula="I/Iₘₐₓ = cos²(πδ₀/λ₀)" />
            </div>
            <p className="text-sm leading-relaxed text-[#4A5952]">q numără schimbarea de ordin față de centrul figurii. În lumină reflectată, inelele luminoase și întunecate alternează; poziția exactă depinde de faza centrală.</p>
          </div>
        </div>
      )}
    </div>
  );
};

const InputField: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({
  label,
  value,
  onChange,
}) => (
  <label className="block">
    <span className="block text-[11px] font-medium text-[#4A5952] mb-1">{label}</span>
    <input
      type="text"
      inputMode="decimal"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono-tabular text-sm text-[#111C18] focus:border-[#0D3B2E] focus:outline-none"
    />
  </label>
);

const ResultCard: React.FC<{ label: string; value: string; formula: string }> = ({
  label,
  value,
  formula,
}) => (
  <div className="rounded-lg border border-[#DCE3DE] bg-white p-3">
    <div className="text-[11px] text-[#55665E]">{label}</div>
    <div className="font-mono-tabular text-base font-bold text-[#0D3B2E] mt-0.5">{value}</div>
    <div className="font-math text-[11px] text-[#64748B] mt-1">{formula}</div>
  </div>
);
