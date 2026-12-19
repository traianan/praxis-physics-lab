import React, { useId, useMemo, useState } from 'react';
import { LessonTopic } from '../data/lessonContent';
import {
  computeNewtonRingRadiusMm,
  getSpectralBandName,
  wavelengthToRGB,
  YoungParams,
} from '../utils/optics';
import { SimulationSnapshot, WaveInterferenceSimulator } from './WaveInterferenceSimulator';

interface TopicSimulationProps {
  topic: LessonTopic;
  simParams: YoungParams;
  onChangeSimParams: (next: YoungParams) => void;
  soundEnabled: boolean;
  animationSpeed: number;
  snapshots: SimulationSnapshot[];
  onAddSnapshot: (snap: SimulationSnapshot) => void;
  onClearSnapshots: () => void;
}

const buttonBase = 'min-h-[44px] rounded-lg border px-3 py-2 text-sm font-medium transition-colors';
const activeButton = 'border-[#0D3B2E] bg-[#0D3B2E] text-white shadow-sm';
const idleButton = 'border-[#DCE3DE] bg-white text-[#2A3932] hover:border-[#0D3B2E]';
const panel = 'rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3 sm:p-4';

export const TopicSimulation: React.FC<TopicSimulationProps> = (props) => {
  const { topic } = props;
  const translate = (text: string) => window.PraxisI18n?.tr?.(text) ?? text;
  switch (topic.id) {
    case 'coerenta': return <CoherenceSimulation />;
    case 'superpozitie': return <SuperpositionSimulation />;
    case 'maxime-minime': return <FringeConditionSimulation />;
    case 'young-geometrie': return <YoungSimulation {...props} />;
    case 'young-avansat': return <YoungAdvancedSimulation {...props} />;
    case 'fresnel-irizatii': return <FresnelSimulation />;
    case 'lama-plan-paralela': return <HaidingerSimulation />;
    case 'pana-newton': return <WedgeNewtonSimulation />;
    default:
      return <p className="text-sm leading-relaxed text-[#3F4E47]">{translate('Această temă nu are o simulare numerică separată.')}</p>;
  }
};

const CoherenceSimulation: React.FC = () => {
  const translate = (text: string) => window.PraxisI18n?.tr?.(text) ?? text;
  const [coherent, setCoherent] = useState(true);
  const [phaseRad, setPhaseRad] = useState(0);
  const visibility = coherent ? 1 : 0;
  const intensityAtPhase = (1 + visibility * Math.cos(phaseRad)) / 2;
  const graph = useMemo(() => {
    const points = Array.from({ length: 121 }, (_, index) => {
      const x = (index / 120) * 480;
      const phase = (index / 120) * Math.PI * 4 + phaseRad;
      const intensity = (1 + visibility * Math.cos(phase)) / 2;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${(94 - intensity * 70).toFixed(1)}`;
    });
    return points.join(' ');
  }, [phaseRad, visibility]);

  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-[#3F4E47]">{translate('Simulează vizibilitatea franjelor: faza rămâne fixă pentru surse coerente, iar media termenului de interferență dispare pentru surse independente.')}</p>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className={`lg:col-span-5 ${panel} space-y-3`}>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tipul surselor luminoase">
            <button type="button" aria-pressed={coherent} onClick={() => setCoherent(true)} className={`${buttonBase} ${coherent ? activeButton : idleButton}`}>Surse coerente</button>
            <button type="button" aria-pressed={!coherent} onClick={() => setCoherent(false)} className={`${buttonBase} ${!coherent ? activeButton : idleButton}`}>Surse independente</button>
          </div>
          <label className="block text-sm font-medium text-[#2A3932]">
            <span className="mb-1 flex justify-between gap-3"><span>Faza relativă Δφ</span><strong className="font-mono-tabular text-[#0D3B2E]">{(phaseRad / Math.PI).toFixed(2)}π rad</strong></span>
            <input type="range" min={0} max={2 * Math.PI} step={0.05} value={phaseRad} disabled={!coherent} onChange={(event) => setPhaseRad(Number(event.target.value))} className="lab-slider w-full disabled:opacity-50" aria-label="Faza relativă a surselor coerente" />
          </label>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Metric label="Vizibilitatea franjelor" value={`${(visibility * 100).toFixed(0)}%`} />
            <Metric label={coherent ? 'Intensitate în P' : 'Intensitate medie'} value={`${(intensityAtPhase * 100).toFixed(1)}% Iₘₐₓ`} />
          </div>
          <p className="text-sm leading-relaxed text-[#4A5952]">Pentru două fascicule de intensități egale, I(P)/Iₘₐₓ = ½[1 + V cos(Δφ)], unde V este vizibilitatea.</p>
        </div>
        <div className="lg:col-span-7 rounded-xl border border-[#DCE3DE] bg-white p-3">
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm text-[#4A5952]"><span>Intensitatea relativă în funcție de fază</span><span>{coherent ? 'franje stabile' : 'medie uniformă, fără franje'}</span></div>
          <svg viewBox="0 0 480 112" className="block h-auto w-full" role="img" aria-label="Intensitate în funcție de faza relativă pentru surse coerente sau independente">
            <line x1="0" y1="24" x2="480" y2="24" stroke="#E2E8F0" />
            <line x1="0" y1="94" x2="480" y2="94" stroke="#CBD5E1" />
            <path d={graph} fill="none" stroke="#0D7464" strokeWidth="3" strokeLinecap="round" />
            {[0, 1, 2, 3, 4].map((index) => <text key={index} x={index * 120} y="108" textAnchor={index === 0 ? 'start' : index === 4 ? 'end' : 'middle'} className="fill-[#55665E] text-[10px]">{index}π</text>)}
          </svg>
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <Metric label="Iₘₐₓ / I₀" value={coherent ? '4' : '2 (medie)'}/>
            <Metric label="Termen încrucișat mediu" value={coherent ? '2I₀ cos(Δφ)' : '0'} />
          </div>
        </div>
      </div>
    </div>
  );
};

const SuperpositionSimulation: React.FC = () => {
  const [pathRatio, setPathRatio] = useState(0.5);
  const [amplitudeRatio, setAmplitudeRatio] = useState(1);
  const phase = 2 * Math.PI * pathRatio;
  const numerator = Math.max(0, 1 + amplitudeRatio ** 2 + 2 * amplitudeRatio * Math.cos(phase));
  const intensity = numerator / (1 + amplitudeRatio) ** 2;
  const visibility = (2 * amplitudeRatio) / (1 + amplitudeRatio ** 2);
  const curve = useMemo(() => Array.from({ length: 161 }, (_, index) => {
    const x = (index / 160) * 480;
    const phaseAtX = (index / 160) * Math.PI * 4;
    const value = (1 + amplitudeRatio ** 2 + 2 * amplitudeRatio * Math.cos(phaseAtX)) / (1 + amplitudeRatio) ** 2;
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${(104 - value * 84).toFixed(1)}`;
  }).join(' '), [amplitudeRatio]);
  const markerX = (pathRatio / 2) * 480;
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-[#3F4E47]">Variază simultan diferența de drum și raportul amplitudinilor. Graficul și intensitatea din punctul ales se recalculează folosind relația generală, inclusiv pentru fascicule inegale.</p>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className={`lg:col-span-5 ${panel} space-y-4`}>
          <Range label="Diferență de drum δ / λ₀" value={pathRatio} min={0} max={2} step={0.01} format={(value) => `${value.toFixed(2)} λ₀`} onChange={setPathRatio} />
          <Range label="Raportul amplitudinilor E₂ / E₁" value={amplitudeRatio} min={0.1} max={2} step={0.01} format={(value) => value.toFixed(2)} onChange={setAmplitudeRatio} />
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Metric label="I(P) / Iₘₐₓ" value={`${(intensity * 100).toFixed(1)}%`} />
            <Metric label="Vizibilitatea V" value={`${(visibility * 100).toFixed(1)}%`} />
          </div>
          <p className="text-sm leading-relaxed text-[#4A5952]">I(P) ∝ E₁² + E₂² + 2E₁E₂ cos Δφ, cu Δφ = 2πδ/λ₀.</p>
        </div>
        <div className="lg:col-span-7 rounded-xl border border-[#DCE3DE] bg-white p-3">
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm text-[#4A5952]"><span>Distribuția intensității</span><span>δ / λ₀ = {pathRatio.toFixed(2)}</span></div>
          <svg viewBox="0 0 480 126" className="block h-auto w-full" role="img" aria-label="Curba intensității rezultante pentru amplitudini și fază variabile">
            <line x1="0" y1="20" x2="480" y2="20" stroke="#E2E8F0" />
            <line x1="0" y1="104" x2="480" y2="104" stroke="#CBD5E1" />
            <path d={curve} fill="none" stroke="#0D7464" strokeWidth="3" strokeLinecap="round" />
            <line x1={markerX} y1="18" x2={markerX} y2="106" stroke="#B42318" strokeDasharray="4 3" />
            <circle cx={markerX} cy={104 - intensity * 84} r="5" fill="#B42318" />
            <text x={markerX} y="122" textAnchor="middle" className="fill-[#B42318] text-[10px]">P</text>
            <text x="4" y="15" className="fill-[#55665E] text-[10px]">Iₘₐₓ</text>
            <text x="4" y="119" className="fill-[#55665E] text-[10px]">0</text>
          </svg>
          <div className="mt-2 rounded-lg bg-[#F8FAF8] p-2 text-center text-sm text-[#2A3932]">Δφ = {phase.toFixed(2)} rad · I(P) / Iₘₐₓ = {(intensity * 100).toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
};

const FringeConditionSimulation: React.FC = () => {
  const [pathRatio, setPathRatio] = useState(0.5);
  const phase = 2 * Math.PI * pathRatio;
  const intensity = Math.cos(phase / 2) ** 2;
  const state = intensity > 0.98 ? 'Maxim constructiv' : intensity < 0.02 ? 'Minim distructiv' : 'Valoare intermediară';
  const path = Array.from({ length: 161 }, (_, index) => {
    const x = (index / 160) * 480;
    const ratio = (index / 160) * 4;
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${(101 - Math.cos(Math.PI * ratio) ** 2 * 78).toFixed(1)}`;
  }).join(' ');
  const markerX = (pathRatio / 4) * 480;
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-[#3F4E47]">Alege diferența de drum într-un punct P și verifică direct dacă acolo se obține un maxim sau un minim. Diagrama arată unde se află punctul pe profilul de intensitate.</p>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className={`lg:col-span-5 ${panel} space-y-3`}>
          <Range label="Diferență de drum δ / λ₀" value={pathRatio} min={0} max={4} step={0.01} format={(value) => `${value.toFixed(2)} λ₀`} onChange={setPathRatio} />
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Metric label="Starea în P" value={state} />
            <Metric label="Intensitate relativă" value={`${(intensity * 100).toFixed(1)}%`} />
          </div>
          <div className="rounded-lg bg-white p-3 text-center text-sm leading-relaxed text-[#2A3932]">
            <div>Maxim: δ = kλ₀</div>
            <div>Minim: δ = (k + ½)λ₀</div>
          </div>
        </div>
        <div className="lg:col-span-7 rounded-xl border border-[#DCE3DE] bg-white p-3">
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm text-[#4A5952]"><span>I / Iₘₐₓ = cos²(πδ / λ₀)</span><span>P: {pathRatio.toFixed(2)} λ₀</span></div>
          <svg viewBox="0 0 480 118" className="block h-auto w-full" role="img" aria-label="Maxime și minime de interferență cu punctul P selectat">
            <line x1="0" y1="101" x2="480" y2="101" stroke="#CBD5E1" />
            <path d={path} fill="none" stroke="#1D5A8A" strokeWidth="3" strokeLinecap="round" />
            <line x1={markerX} y1="10" x2={markerX} y2="104" stroke="#B42318" strokeDasharray="4 3" />
            <circle cx={markerX} cy={101 - intensity * 78} r="5" fill="#B42318" />
            {[0, 1, 2, 3, 4].map((tick) => <text key={tick} x={tick * 120} y="116" textAnchor={tick === 0 ? 'start' : tick === 4 ? 'end' : 'middle'} className="fill-[#55665E] text-[10px]">{(tick / 2).toFixed(1)}λ₀</text>)}
          </svg>
        </div>
      </div>
    </div>
  );
};

const YoungSimulation: React.FC<TopicSimulationProps> = (props) => (
  <div className="space-y-3">
    <p className="text-sm leading-relaxed text-[#3F4E47]">Dispozitiv Young: modifică geometria fantelor și a ecranului, apoi urmărește fronturile de undă, interfranja și intensitatea la sonda P.</p>
    <WaveInterferenceSimulator compact params={props.simParams} onChangeParams={props.onChangeSimParams} soundEnabled={props.soundEnabled} animationSpeed={props.animationSpeed} snapshots={props.snapshots} onAddSnapshot={props.onAddSnapshot} onClearSnapshots={props.onClearSnapshots} />
  </div>
);

const YoungAdvancedSimulation: React.FC<TopicSimulationProps> = (props) => (
  <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="max-w-3xl text-sm leading-relaxed text-[#3F4E47]">În același montaj Young, urmărește separat spectrul luminii albe și deplasarea figurii produsă de o lamă transparentă.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => props.onChangeSimParams({ ...props.simParams, whiteLight: true })} className={`${buttonBase} ${props.simParams.whiteLight ? activeButton : idleButton}`}>Lumină albă</button>
        <button type="button" onClick={() => props.onChangeSimParams({ ...props.simParams, hasPlate: true, plateIndex: 1.5 })} className={`${buttonBase} ${props.simParams.hasPlate ? activeButton : idleButton}`}>Activează lama</button>
      </div>
    </div>
    <WaveInterferenceSimulator compact params={props.simParams} onChangeParams={props.onChangeSimParams} soundEnabled={props.soundEnabled} animationSpeed={props.animationSpeed} snapshots={props.snapshots} onAddSnapshot={props.onAddSnapshot} onClearSnapshots={props.onClearSnapshots} />
  </div>
);

const FresnelSimulation: React.FC = () => {
  const [mode, setMode] = useState<'mirrors' | 'film'>('mirrors');
  const [angleDeg, setAngleDeg] = useState(2);
  const [sourceRadiusM, setSourceRadiusM] = useState(0.1);
  const [screenDistanceM, setScreenDistanceM] = useState(1.5);
  const [wavelengthNm, setWavelengthNm] = useState(550);
  const [filmThicknessNm, setFilmThicknessNm] = useState(250);
  const [filmIndex, setFilmIndex] = useState(1.33);
  const [incidenceDeg, setIncidenceDeg] = useState(20);
  const sourceSeparationMm = 2 * sourceRadiusM * Math.sin((2 * angleDeg * Math.PI) / 180) * 1000;
  const fringeSpacingMm = (wavelengthNm * 1e-6 * screenDistanceM * 1000) / sourceSeparationMm;
  const filmColor = useMemo(() => thinFilmColor(filmThicknessNm, filmIndex, incidenceDeg), [filmThicknessNm, filmIndex, incidenceDeg]);
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-[#3F4E47]">Experimentele sunt distincte în același modul: oglinzile Fresnel produc franje pe ecran, iar pelicula subțire selectează culorile prin reflexie.</p>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Simulare Fresnel și pelicule subțiri">
        <button type="button" role="tab" aria-selected={mode === 'mirrors'} onClick={() => setMode('mirrors')} className={`${buttonBase} ${mode === 'mirrors' ? activeButton : idleButton}`}>Oglinzi Fresnel</button>
        <button type="button" role="tab" aria-selected={mode === 'film'} onClick={() => setMode('film')} className={`${buttonBase} ${mode === 'film' ? activeButton : idleButton}`}>Pelicule subțiri</button>
      </div>
      {mode === 'mirrors' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className={`lg:col-span-5 ${panel} space-y-3`}>
            <Range label="Unghiul mic α" value={angleDeg} min={0.25} max={5} step={0.05} format={(value) => `${value.toFixed(2)}°`} onChange={setAngleDeg} />
            <Range label="Distanța SO până la oglinzi" value={sourceRadiusM} min={0.05} max={0.2} step={0.005} format={(value) => `${(value * 100).toFixed(1)} cm`} onChange={setSourceRadiusM} />
            <Range label="Distanța până la ecran D" value={screenDistanceM} min={0.5} max={3} step={0.05} format={(value) => `${value.toFixed(2)} m`} onChange={setScreenDistanceM} />
            <Range label="Lungimea de undă λ₀" value={wavelengthNm} min={400} max={700} step={5} format={(value) => `${value} nm · ${getSpectralBandName(value).toLowerCase()}`} onChange={setWavelengthNm} />
            <div className="grid grid-cols-2 gap-2 text-sm"><Metric label="Separarea virtuală S₁S₂" value={`${sourceSeparationMm.toFixed(2)} mm`} /><Metric label="Interfranja i" value={`${fringeSpacingMm.toFixed(3)} mm`} /></div>
            <p className="text-sm leading-relaxed text-[#4A5952]">s = S₁S₂ = 2·SO·sin(2α); i = λ₀D/s. Unghiul dintre direcțiile OS₁ și OS₂ este 2α. Fasciculele provin din aceeași sursă reală S.</p>
          </div>
          <div className="rounded-xl border border-[#DCE3DE] bg-white p-3 lg:col-span-7">
            <FringeStrip spacingMm={fringeSpacingMm} label="Franje produse de imaginile virtuale S₁ și S₂" />
            <div className="mt-3 rounded-lg bg-[#F8FAF8] p-3 text-sm text-[#2A3932]">La micșorarea lui α, imaginile virtuale se apropie și interfranja crește.</div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className={`lg:col-span-5 ${panel} space-y-3`}>
            <Range label="Grosimea peliculei d" value={filmThicknessNm} min={0} max={900} step={5} format={(value) => `${value} nm`} onChange={setFilmThicknessNm} />
            <Range label="Indicele de refracție n" value={filmIndex} min={1.1} max={1.8} step={0.01} format={(value) => value.toFixed(2)} onChange={setFilmIndex} />
            <Range label="Unghiul de incidență i" value={incidenceDeg} min={0} max={60} step={1} format={(value) => `${value}°`} onChange={setIncidenceDeg} />
            <div className="flex items-center gap-3 rounded-lg bg-white p-3 text-sm"><span className="h-12 w-16 shrink-0 rounded border border-[#DCE3DE]" style={{ backgroundColor: filmColor.color }} aria-label={`Culoare reflectată ${filmColor.color}`} /><span>Culoare reflectată schematic: <strong>{filmColor.label}</strong><br/>Intensitate spectrală medie: <strong>{(filmColor.mean * 100).toFixed(1)}%</strong></span></div>
            <p className="text-sm leading-relaxed text-[#4A5952]">Model pentru o reflexie cu salt de fază π: δ = 2nd cos r + λ₀/2. Culorile sunt o aproximație spectrală, nu o măsurare colorimetrică.</p>
          </div>
          <div className="rounded-xl border border-[#DCE3DE] bg-white p-3 lg:col-span-7">
            <FilmSpectrum thicknessNm={filmThicknessNm} refractiveIndex={filmIndex} incidenceDeg={incidenceDeg} />
            <svg viewBox="0 0 520 126" className="mt-2 block h-auto w-full" role="img" aria-label="Intensitatea relativă reflectată în spectrul vizibil">
              <line x1="0" y1="112" x2="520" y2="112" stroke="#CBD5E1" />
              {Array.from({ length: 38 }, (_, index) => {
                const wavelength = 380 + index * 10;
                const phase = filmPhase(filmThicknessNm, filmIndex, incidenceDeg, wavelength);
                const value = Math.cos(Math.PI * phase) ** 2;
                const { r, g, b } = wavelengthToRGB(wavelength);
                return <rect key={wavelength} x={index * (520 / 38)} y={112 - value * 94} width={520 / 38 + 1} height={value * 94} fill={`rgb(${r},${g},${b})`} opacity="0.85" />;
              })}
              <text x="0" y="124" className="fill-[#55665E] text-[10px]">380 nm</text><text x="520" y="124" textAnchor="end" className="fill-[#55665E] text-[10px]">750 nm</text>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};

const HaidingerSimulation: React.FC = () => {
  const [thicknessMm, setThicknessMm] = useState(0.8);
  const [index, setIndex] = useState(1.5);
  const [wavelengthNm, setWavelengthNm] = useState(550);
  const [focalMm, setFocalMm] = useState(100);
  const [order, setOrder] = useState(1);
  const gradientId = useId().replace(/:/g, '');
  const lambdaMm = wavelengthNm * 1e-6;
  const radiusMm = focalMm * Math.sqrt((order * index * lambdaMm) / thicknessMm);
  const centralPhase = (2 * index * thicknessMm) / lambdaMm + 0.5;
  const centralIntensity = Math.cos(Math.PI * centralPhase) ** 2;
  const selectedRingRadiusSvg = 100 * Math.sqrt(order / 6);
  const radialStops = Array.from({ length: 61 }, (_, step) => {
    const q = (step / 60) * 6;
    const intensity = Math.cos(Math.PI * (centralPhase - q)) ** 2;
    const value = Math.round(intensity * 255);
    return <stop key={step} offset={`${(step / 60) * 100}%`} stopColor={`rgb(${value},${value},${value})`} />;
  });
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-[#3F4E47]">Cele două raze reflectate de fețele lamei, pentru aceeași înclinație, rămân paralele și sunt focalizate în același punct P. Lentila transformă unghiul în poziție în planul focal; toate direcțiile cu aceeași înclinație formează un cerc. Modifică parametrii pentru a urmări inelele lui Haidinger și raza calculată.</p>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className={`lg:col-span-5 ${panel} space-y-3`}>
          <Range label="Grosimea lamei d" value={thicknessMm} min={0.2} max={2} step={0.01} format={(value) => `${value.toFixed(2)} mm`} onChange={setThicknessMm} />
          <Range label="Indicele lamei n" value={index} min={1.1} max={2} step={0.01} format={(value) => value.toFixed(2)} onChange={setIndex} />
          <Range label="Lungimea de undă λ₀" value={wavelengthNm} min={400} max={700} step={5} format={(value) => `${value} nm`} onChange={setWavelengthNm} />
          <Range label="Distanța focală f" value={focalMm} min={50} max={300} step={5} format={(value) => `${value} mm`} onChange={setFocalMm} />
          <Range label="Diferența de ordin q față de centru" value={order} min={0.5} max={6} step={0.5} format={(value) => `${value.toFixed(1)}`} onChange={setOrder} />
          <div className="grid grid-cols-2 gap-2 text-sm"><Metric label={`Raza pentru q = ${order.toFixed(1)}`} value={`${radiusMm.toFixed(3)} mm`} /><Metric label="Intensitate în centru" value={`${(centralIntensity * 100).toFixed(1)}%`} /></div>
          <p className="text-sm leading-relaxed text-[#4A5952]">În reflexie: δ = 2nd cos r + λ₀/2, iar refracția respectă sin i = n sin r. Pentru unghiuri mici, ρ² ≈ q·n·λ₀·f²/d; pasul Δ(ρ²) ≈ n·λ₀·f²/d.</p>
        </div>
        <div className="rounded-xl border border-[#DCE3DE] bg-white p-3 lg:col-span-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-3">
            <svg viewBox="0 0 260 240" className="mx-auto block h-auto w-full max-w-[280px]" role="img" aria-label="Inele Haidinger calculate în planul focal">
              <defs><radialGradient id={gradientId} cx="120" cy="120" r="100" gradientUnits="userSpaceOnUse">{radialStops}</radialGradient></defs>
              <circle cx="120" cy="120" r="101" fill="#fff" stroke="#9AA9A0" />
              <circle cx="120" cy="120" r="100" fill={`url(#${gradientId})`} />
              <circle cx="120" cy="120" r="100" fill="none" stroke="#52665B" strokeOpacity="0.55" />
              <circle cx="120" cy="120" r={selectedRingRadiusSvg} fill="none" stroke="#B42318" strokeWidth="1.5" strokeDasharray="4 3" />
              <circle cx="120" cy="120" r="3" fill="#B42318" />
            </svg>
            <div className="space-y-2 text-sm text-[#2A3932]">
              <h3 className="font-semibold text-[#0D3B2E]">Schița montajului</h3>
              <svg viewBox="0 0 340 190" className="block h-auto w-full" role="img" aria-label="Montaj Haidinger în reflexie: două raze reflectate de fețele lamei paralele ajung în același punct din planul focal al lentilei">
                <defs>
                  <marker id={`${gradientId}-arrow`} markerWidth="4" markerHeight="4" viewBox="0 0 4 4" refX="3.5" refY="2" orient="auto" markerUnits="userSpaceOnUse">
                    <path d="M0 0 L4 2 L0 4 Z" fill="context-stroke" />
                  </marker>
                </defs>
                <line x1="24" y1="100" x2="318" y2="100" stroke="#C8D6E8" strokeDasharray="4 4" />
                <line x1="27" y1="70" x2="27" y2="155" stroke="#55665E" strokeWidth="2" />
                <circle cx="27" cy="126" r="4" fill="#0D3B2E" />
                <text x="8" y="174" className="fill-[#55665E] text-[11px]">plan focal</text>
                <text x="32" y="122" className="fill-[#0D3B2E] text-[12px] font-semibold">P</text>
                <line x1="130" y1="58" x2="130" y2="146" stroke="#0D7464" strokeWidth="2" />
                <path d="M122 72 L130 58 L138 72 M122 132 L130 146 L138 132" fill="none" stroke="#0D7464" strokeWidth="2" strokeLinejoin="round" />
                <text x="91" y="169" className="fill-[#0D3B2E] text-[11px]">lentilă convergentă</text>
                <rect x="260" y="42" width="28" height="70" rx="2" fill="#DBEEF7" stroke="#1D5A8A" strokeWidth="2" />
                <line x1="258" y1="42" x2="258" y2="112" stroke="#1D5A8A" strokeWidth="1" />
                <text x="231" y="132" className="fill-[#1D5A8A] text-[11px]">lamă (n, d)</text>
                <line x1="172" y1="27" x2="258" y2="48" stroke="#B97819" strokeWidth="2" markerEnd={`url(#${gradientId}-arrow)`} />
                <text x="178" y="19" className="fill-[#8A5A10] text-[10px]">incidentă</text>
                <line x1="258" y1="48" x2="130" y2="80" stroke="#0D7464" strokeWidth="2.5" markerEnd={`url(#${gradientId}-arrow)`} />
                <path d="M258 48 L288 53 L258 58" fill="none" stroke="#1D5A8A" strokeWidth="2.5" />
                <line x1="258" y1="58" x2="130" y2="90" stroke="#1D5A8A" strokeWidth="2.5" markerEnd={`url(#${gradientId}-arrow)`} />
                <line x1="130" y1="80" x2="27" y2="126" stroke="#0D7464" strokeWidth="2.5" markerEnd={`url(#${gradientId}-arrow)`} />
                <line x1="130" y1="90" x2="27" y2="126" stroke="#1D5A8A" strokeWidth="2.5" markerEnd={`url(#${gradientId}-arrow)`} />
                <text x="38" y="53" className="fill-[#0D7464] text-[10px]">reflexie pe prima față</text>
                <text x="38" y="143" className="fill-[#1D5A8A] text-[10px]">reflexie pe a doua față</text>
              </svg>
              <p>O pereche de raze paralele de aceeași înclinație interferează în P. Direcțiile cu aceeași înclinație, în jurul axei optice, dau inele concentrice.</p>
              <Metric label="Pasul radial pătratic Δ(ρ²)" value={`${(index * lambdaMm * focalMm ** 2 / thicknessMm).toFixed(3)} mm²`} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const WedgeNewtonSimulation: React.FC = () => {
  const [mode, setMode] = useState<'newton' | 'wedge'>('newton');
  const [wavelengthNm, setWavelengthNm] = useState(589);
  const [index, setIndex] = useState(1);
  const [lensRadiusM, setLensRadiusM] = useState(2);
  const [wedgeAngleArcmin, setWedgeAngleArcmin] = useState(2);
  const [order, setOrder] = useState(4);
  const [brightRing, setBrightRing] = useState(false);
  const gradientId = useId().replace(/:/g, '');
  const darkRadiusMm = computeNewtonRingRadiusMm(order, false, lensRadiusM, wavelengthNm, index);
  const brightRadiusMm = computeNewtonRingRadiusMm(order, true, lensRadiusM, wavelengthNm, index);
  const selectedRadiusMm = brightRing ? brightRadiusMm : darkRadiusMm;
  const gapThicknessUm = ((selectedRadiusMm * 1e-3) ** 2 / (2 * lensRadiusM)) * 1e6;
  const angleRad = (wedgeAngleArcmin / 60) * (Math.PI / 180);
  const wedgeSpacingMm = (wavelengthNm * 1e-6) / (2 * index * angleRad);
  const lambdaMm = wavelengthNm * 1e-6;
  const ringStops = Array.from({ length: 61 }, (_, step) => {
    const radiusRatio = step / 60;
    const radiusSq = radiusRatio ** 2 * 9;
    const phase = index * radiusSq / (lensRadiusM * 1000 * lambdaMm) + 0.5;
    const intensity = Math.cos(Math.PI * phase) ** 2;
    const value = Math.round(intensity * 255);
    return <stop key={step} offset={`${radiusRatio * 100}%`} stopColor={`rgb(${value},${value},${value})`} />;
  });
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-[#3F4E47]">Alege montajul și schimbă parametrii. Montajul Newton produce inele circulare, iar pana produce franje drepte de egală grosime.</p>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Montajul interferometric">
        <button type="button" role="tab" aria-selected={mode === 'newton'} onClick={() => setMode('newton')} className={`${buttonBase} ${mode === 'newton' ? activeButton : idleButton}`}>Inelele lui Newton</button>
        <button type="button" role="tab" aria-selected={mode === 'wedge'} onClick={() => setMode('wedge')} className={`${buttonBase} ${mode === 'wedge' ? activeButton : idleButton}`}>Pană optică</button>
      </div>
      {mode === 'newton' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className={`lg:col-span-5 ${panel} space-y-3`}>
            <Range label="Lungimea de undă λ₀" value={wavelengthNm} min={400} max={700} step={1} format={(value) => `${value} nm`} onChange={setWavelengthNm} />
            <Range label="Raza de curbură a lentilei R" value={lensRadiusM} min={0.5} max={5} step={0.05} format={(value) => `${value.toFixed(2)} m`} onChange={setLensRadiusM} />
            <Range label="Indicele stratului dintre lentilă și placă n₁" value={index} min={1} max={1.6} step={0.01} format={(value) => value.toFixed(2)} onChange={setIndex} />
            <Range label="Ordinul inelului k" value={order} min={1} max={12} step={1} format={(value) => `${value}`} onChange={setOrder} />
            <div className="flex flex-wrap gap-2"><button type="button" aria-pressed={!brightRing} onClick={() => setBrightRing(false)} className={`${buttonBase} ${!brightRing ? activeButton : idleButton}`}>Inel întunecat</button><button type="button" aria-pressed={brightRing} onClick={() => setBrightRing(true)} className={`${buttonBase} ${brightRing ? activeButton : idleButton}`}>Inel luminos</button></div>
            <div className="grid grid-cols-2 gap-2 text-sm"><Metric label={`Raza inelului ${brightRing ? 'luminos' : 'întunecat'} k=${order}`} value={`${selectedRadiusMm.toFixed(3)} mm`} /><Metric label="Grosimea peliculei în acel punct" value={`${gapThicknessUm.toFixed(3)} μm`} /></div>
            <p className="text-sm leading-relaxed text-[#4A5952]">Minim: rₖ² = kλ₀R/n₁. Maxim: rₖ² = (k − ½)λ₀R/n₁. În centru, pata reflectată este întunecată.</p>
          </div>
          <div className="rounded-xl border border-[#DCE3DE] bg-white p-3 lg:col-span-7">
            <svg viewBox="0 0 280 250" className="mx-auto block h-auto w-full max-w-[380px]" role="img" aria-label="Inelele lui Newton calculate pentru lentila plan-convexă">
              <defs><radialGradient id={gradientId} cx="125" cy="125" r="112" gradientUnits="userSpaceOnUse">{ringStops}</radialGradient></defs>
              <circle cx="125" cy="125" r="112" fill={`url(#${gradientId})`} stroke="#52665B" />
              <circle cx="125" cy="125" r="4" fill="#B42318" />
              <circle cx="125" cy="125" r={Math.min(100, (selectedRadiusMm / 3) * 100)} fill="none" stroke="#B42318" strokeWidth="2" strokeDasharray="5 4" />
            </svg>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#2A3932]">
              <div className="rounded-lg bg-[#F8FAF8] p-3"><strong className="text-[#0D3B2E]">Lentilă plan-convexă</strong><p className="mt-1">Stratul subțire dintre suprafața curbată și placa plană are grosimea d(r) ≈ r²/(2R).</p></div>
              <div className="rounded-lg bg-[#F8FAF8] p-3"><strong className="text-[#0D3B2E]">Diferență de drum</strong><p className="mt-1">δ(r) = 2n₁d(r) + λ₀/2; faza suplimentară de π face centrul întunecat în reflexie.</p></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className={`lg:col-span-5 ${panel} space-y-3`}>
            <Range label="Lungimea de undă λ₀" value={wavelengthNm} min={400} max={700} step={1} format={(value) => `${value} nm`} onChange={setWavelengthNm} />
            <Range label="Indicele penei n" value={index} min={1} max={1.7} step={0.01} format={(value) => value.toFixed(2)} onChange={setIndex} />
            <Range label="Unghiul mic α" value={wedgeAngleArcmin} min={0.5} max={8} step={0.1} format={(value) => `${value.toFixed(1)}′`} onChange={setWedgeAngleArcmin} />
            <div className="grid grid-cols-2 gap-2 text-sm"><Metric label="Interfranja i" value={`${wedgeSpacingMm.toFixed(3)} mm`} /><Metric label="Variația grosimii pe franjă" value={`${(wavelengthNm / (2 * index)).toFixed(1)} nm`} /></div>
            <p className="text-sm leading-relaxed text-[#4A5952]">i = λ₀/(2nα), cu α exprimat în radiani. Franjele reflectate sunt paralele cu muchia penei.</p>
          </div>
          <div className="rounded-xl border border-[#DCE3DE] bg-white p-3 lg:col-span-7">
            <FringeStrip spacingMm={wedgeSpacingMm} label="Modelul franjelor de egală grosime" />
            <svg viewBox="0 0 480 150" className="mt-3 block h-auto w-full" role="img" aria-label="Secțiunea penei optice cu grosime variabilă">
              <polygon points="36,120 440,120 440,30" fill="#DBEEF7" stroke="#1D5A8A" strokeWidth="2" />
              <line x1="92" y1="18" x2="92" y2="100" stroke="#0D3B2E" strokeWidth="3" />
              <line x1="92" y1="100" x2="92" y2="120" stroke="#B42318" strokeWidth="3" />
              <text x="50" y="113" className="fill-[#0D3B2E] text-[14px]">α</text><text x="101" y="117" className="fill-[#B42318] text-[12px]">d(x)</text>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};

const Range: React.FC<{ label: string; value: number; min: number; max: number; step: number; format: (value: number) => string; onChange: (value: number) => void }> = ({ label, value, min, max, step, format, onChange }) => (
  <label className="block text-sm font-medium text-[#2A3932]">
    <span className="mb-1 flex flex-wrap justify-between gap-x-3"><span>{label}</span><strong className="font-mono-tabular text-[#0D3B2E]">{format(value)}</strong></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="lab-slider w-full" aria-label={label} />
  </label>
);

const Metric: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="min-w-0 rounded-lg border border-[#E2E8E4] bg-white px-3 py-2">
    <div className="text-xs leading-snug text-[#55665E]">{label}</div>
    <div className="mt-1 break-words font-mono-tabular text-sm font-semibold text-[#0D3B2E]">{value}</div>
  </div>
);

const FringeStrip: React.FC<{ spacingMm: number; label: string }> = ({ spacingMm, label }) => {
  const period = Math.min(120, Math.max(20, spacingMm * 28));
  return (
    <div>
      <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm text-[#4A5952]"><span>{label}</span><span>i = {spacingMm.toFixed(3)} mm</span></div>
      <svg viewBox="0 0 520 132" className="block h-auto w-full rounded-lg border border-[#DCE3DE] bg-[#07100C]" role="img" aria-label={`${label}; interfranja ${spacingMm.toFixed(3)} mm`}>
        {Array.from({ length: 104 }, (_, index) => {
          const x = index * 5;
          const value = Math.cos(Math.PI * (x - 260) / period) ** 2;
          const color = Math.round(14 + value * 225);
          return <rect key={index} x={x} y="0" width="5.1" height="132" fill={`rgb(${Math.round(color * 0.95)},${color},${Math.round(color * 0.92)})`} />;
        })}
        <line x1="260" y1="0" x2="260" y2="132" stroke="#fff" strokeOpacity="0.72" strokeDasharray="4 4" />
        <text x="266" y="18" className="fill-white text-[11px]">C</text>
      </svg>
      <div className="mt-2 flex justify-between text-xs text-[#55665E]"><span>Minim</span><span>Maxim central</span><span>Minim</span></div>
    </div>
  );
};

const FilmSpectrum: React.FC<{ thicknessNm: number; refractiveIndex: number; incidenceDeg: number }> = ({ thicknessNm, refractiveIndex, incidenceDeg }) => (
  <div className="flex min-h-[150px] items-center justify-center rounded-lg border border-[#DCE3DE] bg-[#07100C] p-4">
    <div className="h-20 w-full max-w-[440px] rounded-md border border-white/30 shadow-inner" style={{ background: `linear-gradient(180deg, #f8fafc 0%, ${thinFilmColor(thicknessNm, refractiveIndex, incidenceDeg).color} 45%, #0b1410 100%)` }} />
  </div>
);

function filmPhase(thicknessNm: number, refractiveIndex: number, incidenceDeg: number, wavelengthNm: number): number {
  const incidence = (incidenceDeg * Math.PI) / 180;
  const sinRefraction = Math.min(0.999, Math.sin(incidence) / refractiveIndex);
  const cosRefraction = Math.sqrt(1 - sinRefraction ** 2);
  return (2 * refractiveIndex * thicknessNm * cosRefraction) / wavelengthNm + 0.5;
}

function thinFilmColor(thicknessNm: number, refractiveIndex: number, incidenceDeg: number): { color: string; label: string; mean: number } {
  let red = 0; let green = 0; let blue = 0; let intensitySum = 0; let count = 0;
  for (let wavelength = 380; wavelength <= 750; wavelength += 10) {
    const intensity = Math.cos(Math.PI * filmPhase(thicknessNm, refractiveIndex, incidenceDeg, wavelength)) ** 2;
    const color = wavelengthToRGB(wavelength);
    red += color.r * intensity; green += color.g * intensity; blue += color.b * intensity;
    intensitySum += intensity; count += 1;
  }
  const max = Math.max(red, green, blue);
  const scale = max > 0 ? 230 / max : 0;
  const rgb = { r: Math.round(red * scale), g: Math.round(green * scale), b: Math.round(blue * scale) };
  const dominant = Math.max(rgb.r, rgb.g, rgb.b);
  const label = dominant < 8 ? 'foarte întunecată' : rgb.r >= rgb.g && rgb.r >= rgb.b ? 'roșu-portocalie' : rgb.g >= rgb.r && rgb.g >= rgb.b ? 'verde' : 'albastru-violet';
  return { color: `rgb(${rgb.r},${rgb.g},${rgb.b})`, label, mean: intensitySum / count };
}
