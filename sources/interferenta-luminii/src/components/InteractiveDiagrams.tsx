import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../utils/audio';

interface DiagramProps {
  type:
    | 'coherence'
    | 'superposition'
    | 'young-geometry'
    | 'young-plate'
    | 'fresnel-mirrors'
    | 'parallel-plate'
    | 'wedge-newton';
  onQuickAction?: (action: 'simulator' | 'calculator') => void;
}

export const InteractiveDiagram: React.FC<DiagramProps> = ({ type, onQuickAction }) => {
  switch (type) {
    case 'coherence':
      return <CoherenceDiagram />;
    case 'superposition':
      return <SuperpositionDiagram />;
    case 'young-geometry':
      return <YoungGeometryDiagram onQuickAction={onQuickAction} />;
    case 'young-plate':
      return <YoungPlateDiagram onQuickAction={onQuickAction} />;
    case 'fresnel-mirrors':
      return <FresnelMirrorsDiagram />;
    case 'parallel-plate':
      return <ParallelPlateDiagram />;
    case 'wedge-newton':
      return <WedgeAndNewtonDiagram />;
    default:
      return null;
  }
};

/* 1. Coherence vs Incoherence animated SVG diagram */
const CoherenceDiagram: React.FC = () => {
  const [coherent, setCoherent] = useState(true);
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPhase((p) => (p + dt * 3.2) % (Math.PI * 200));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const buildWavePath = (yBase: number, freq: number, phaseOffset: number, jitter: boolean) => {
    const pts: string[] = [];
    for (let x = 70; x <= 480; x += 4) {
      const t = (x - 70) / 42;
      let localPhase = phaseOffset;
      if (jitter) {
        // Sudden random-like phase jumps mimicking independent atomic emission
        const segment = Math.floor((x - phase * 18) / 65);
        localPhase += Math.sin(segment * 12.9898) * 3.1;
      }
      const y = yBase + Math.sin(t * freq - phase + localPhase) * 9;
      pts.push(`${x === 70 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="mx-auto w-full max-w-[900px] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[#DCE3DE] bg-[#F4F7F5] p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setCoherent(true);
            }}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              coherent ? 'bg-[#0D3B2E] text-white shadow-sm' : 'text-[#3F4E47] hover:text-[#111C18]'
            }`}
          >
            Surse coerente
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setCoherent(false);
            }}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              !coherent ? 'bg-[#0D3B2E] text-white shadow-sm' : 'text-[#3F4E47] hover:text-[#111C18]'
            }`}
          >
            Surse necoerente
          </button>
        </div>
        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          className="min-h-[38px] rounded-lg border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2D27] hover:bg-[#F4F7F5]"
        >
          {playing ? 'Pauză animație' : 'Pornește animația'}
        </button>
      </div>

      <div className="rounded-xl border border-[#DCE3DE] bg-white p-3">
        <svg viewBox="0 0 520 215" className="mx-auto block h-auto w-full" role="img" aria-label="Diagramă unde coerente și necoerente">
          {/* Source 1 */}
          <circle cx="42" cy="58" r="14" fill={coherent ? '#0D3B2E' : '#B45309'} opacity="0.14" />
          <circle cx="42" cy="58" r="6" fill={coherent ? '#0D3B2E' : '#B45309'} />
          <text x="42" y="88" textAnchor="middle" className="fill-[#111C18] text-[12px] font-medium">
            S₁
          </text>

          {/* Source 2 */}
          <circle cx="42" cy="148" r="14" fill={coherent ? '#1D5A8A' : '#B45309'} opacity="0.14" />
          <circle cx="42" cy="148" r="6" fill={coherent ? '#1D5A8A' : '#B45309'} />
          <text x="42" y="178" textAnchor="middle" className="fill-[#111C18] text-[12px] font-medium">
            S₂
          </text>

          {/* Equilibrium lines */}
          <line x1="70" y1="58" x2="485" y2="58" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1" />
          <line x1="70" y1="148" x2="485" y2="148" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1" />

          {/* Waves */}
          <path
            d={buildWavePath(58, 1.35, 0, !coherent)}
            fill="none"
            stroke="#0D3B2E"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d={buildWavePath(148, coherent ? 1.35 : 1.72, coherent ? 0.5 : 1.9, !coherent)}
            fill="none"
            stroke="#1D5A8A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Phase comparison marker */}
          <line x1="280" y1="22" x2="280" y2="185" stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1" />
          <text x="286" y="25" className="fill-[#4A5952] text-[11px] font-medium">
            {coherent ? 'ω₁ = ω₂ · Δφ = constant → Interferență stabilă' : 'Salturi aleatorii de fază Δφ(t) → Fără franje'}
          </text>
        </svg>
      </div>
    </div>
  );
};

/* 2. Superposition & Phasor interactive diagram */
const SuperpositionDiagram: React.FC = () => {
  const [deltaRatio, setDeltaRatio] = useState(0.0); // δ / λ0 from 0 to 2
  const [phase, setPhase] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPhase((p) => (p + dt * 3.0) % (Math.PI * 200));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const dPhi = 2 * Math.PI * deltaRatio;
  const ampRatio = Math.abs(Math.cos(dPhi / 2));
  const intensityRatio = ampRatio * ampRatio;

  const makePath = (fn: (x: number) => number) => {
    const pts: string[] = [];
    for (let x = 20; x <= 330; x += 3) {
      const t = (x - 20) / 48;
      const y = 95 - fn(t) * 32;
      pts.push(`${x === 20 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const e1Path = makePath((t) => Math.sin(t * 2.1 - phase));
  const e2Path = makePath((t) => Math.sin(t * 2.1 - phase - dPhi));
  const sumPath = makePath((t) => (Math.sin(t * 2.1 - phase) + Math.sin(t * 2.1 - phase - dPhi)) * 0.5);

  // Phasor coordinates
  const cx = 435;
  const cy = 95;
  const R = 36;
  const ang1 = -phase;
  const ang2 = -phase - dPhi;
  const p1x = cx + R * Math.cos(ang1);
  const p1y = cy + R * Math.sin(ang1);
  const pxSum = cx + R * (Math.cos(ang1) + Math.cos(ang2));
  const pySum = cy + R * (Math.sin(ang1) + Math.sin(ang2));

  const stateLabel =
    intensityRatio > 0.9
      ? 'Maxim constructiv (A = 2E₀)'
      : intensityRatio < 0.1
        ? 'Minim distructiv (A ≈ 0)'
        : 'Stare intermediară';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-[#2A3932] mb-1.5">
            <span>Diferența de drum optic: δ / λ₀</span>
            <span className="font-mono-tabular font-semibold text-[#0D3B2E]">{deltaRatio.toFixed(2)} λ₀</span>
          </div>
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={deltaRatio}
            onChange={(e) => setDeltaRatio(parseFloat(e.target.value))}
            className="lab-slider"
            aria-label="Diferența de drum optic în unități de lungime de undă"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              { label: 'δ = 0 (Maxim)', val: 0 },
              { label: 'δ = λ₀/2 (Minim)', val: 0.5 },
              { label: 'δ = λ₀ (Maxim)', val: 1.0 },
              { label: 'δ = 3λ₀/2 (Minim)', val: 1.5 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDeltaRatio(preset.val);
                }}
                className="rounded-md border border-[#DCE3DE] bg-white px-2 py-1 text-[11px] font-medium text-[#2A3932] hover:border-[#0D3B2E]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <div className="text-left sm:text-right">
            <div className="text-xs font-semibold text-[#0D3B2E]">{stateLabel}</div>
            <div className="font-mono-tabular text-xs text-[#55665E]">
              I / I_max = {(intensityRatio * 100).toFixed(0)}% · Δφ = {(deltaRatio * 2).toFixed(2)}π rad
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="min-h-[38px] rounded-lg border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2D27] hover:bg-[#F4F7F5] shrink-0"
          >
            {running ? 'Pauză' : 'Redă'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#DCE3DE] bg-white p-3">
        <svg viewBox="0 0 530 190" className="w-full h-auto" role="img" aria-label="Superpoziția oscilațiilor și diagrama fazorială">
          {/* Axis */}
          <line x1="20" y1="95" x2="340" y2="95" stroke="#CBD5E1" strokeWidth="1" />
          <line x1="20" y1="25" x2="20" y2="165" stroke="#94A3B8" strokeWidth="1.2" />

          {/* Waves */}
          <path d={e1Path} fill="none" stroke="#1D5A8A" strokeWidth="1.6" strokeDasharray="4 3" opacity="0.8" />
          <path d={e2Path} fill="none" stroke="#D97706" strokeWidth="1.6" strokeDasharray="4 3" opacity="0.8" />
          <path d={sumPath} fill="none" stroke="#0D3B2E" strokeWidth="2.8" />

          {/* Legend */}
          <g className="text-[11px]">
            <line x1="28" y1="18" x2="46" y2="18" stroke="#1D5A8A" strokeWidth="2" strokeDasharray="4 2" />
            <text x="52" y="21" className="fill-[#1D5A8A]">E₁(t)</text>
            <line x1="95" y1="18" x2="113" y2="18" stroke="#D97706" strokeWidth="2" strokeDasharray="4 2" />
            <text x="119" y="21" className="fill-[#B45309]">E₂(t)</text>
            <line x1="164" y1="18" x2="186" y2="18" stroke="#0D3B2E" strokeWidth="3" />
            <text x="192" y="21" className="fill-[#0D3B2E] font-semibold">E(t) = E₁ + E₂ (scalat 1:2)</text>
          </g>

          {/* Phasor circle */}
          <circle cx={cx} cy={cy} r={R * 2} fill="none" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={cx} cy={cy} r={R} fill="none" stroke="#CBD5E1" strokeWidth="1" />
          <line x1={cx} y1={cy} x2={p1x} y2={p1y} stroke="#1D5A8A" strokeWidth="2" />
          <line x1={p1x} y1={p1y} x2={pxSum} y2={pySum} stroke="#D97706" strokeWidth="2" />
          <line x1={cx} y1={cy} x2={pxSum} y2={pySum} stroke="#0D3B2E" strokeWidth="2.8" />
          <circle cx={pxSum} cy={pySum} r="4" fill="#0D3B2E" />
          <text x={cx} y="182" textAnchor="middle" className="fill-[#4A5952] text-[11px] font-medium">
            Reprezentare fazorială
          </text>
        </svg>
      </div>
    </div>
  );
};

/* 3. Young Geometry Interactive Diagram */
const YoungGeometryDiagram: React.FC<{ onQuickAction?: (a: 'simulator' | 'calculator') => void }> = ({
  onQuickAction,
}) => {
  const [selectedPart, setSelectedPart] = useState<'slits' | 'pathdiff' | 'screen' | 'angle'>('pathdiff');

  const partNotes: Record<typeof selectedPart, { title: string; detail: string; eq: string }> = {
    slits: {
      title: 'Fantele coerente S₁ și S₂ (distanța a)',
      detail:
        'Cele două fante înguste divid același front de undă provenit de la sursa S. Conform principiului lui Huygens, devin surse secundare coerente.',
      eq: 'a = S₁S₂ (0,1 – 1 mm)',
    },
    pathdiff: {
      title: 'Diferența de drum geometric d = S₁B',
      detail:
        'Coborând perpendiculara din S₂ pe raza S₁P, segmentul S₁B reprezintă drumul suplimentar parcurs de unda de la S₁ (sau S₂) până în P.',
      eq: 'd = a · sin α ≈ (a · x) / D',
    },
    angle: {
      title: 'Aproximația unghiurilor mici (D ≫ a)',
      detail:
        'Deoarece distanța D până la ecran este de ordinul metrilor, unghiul α este foarte mic, astfel încât sin α ≈ tg α ≈ x / D.',
      eq: 'sin α ≈ tg α = x / D',
    },
    screen: {
      title: 'Ecranul de observație E₂ și franjele',
      detail:
        'În punctul central C (x = 0) se formează franja centrală (k = 0). Maximele succesive apar la distanța constantă i = λD / a.',
      eq: 'xₖ = k · (D / a) · λ',
    },
  };

  const info = partNotes[selectedPart];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'slits', label: 'Fantele S₁, S₂' },
              { id: 'pathdiff', label: 'Diferența de drum d' },
              { id: 'angle', label: 'Unghiul α' },
              { id: 'screen', label: 'Ecranul E₂ (C, P)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSelectedPart(item.id);
              }}
              className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedPart === item.id
                  ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white'
                  : 'border-[#DCE3DE] bg-white text-[#2A3932] hover:border-[#0D3B2E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {onQuickAction && (
          <button
            type="button"
            onClick={() => onQuickAction('simulator')}
            className="text-xs font-medium text-[#0D3B2E] underline underline-offset-4 hover:text-[#145341]"
          >
            Simulează dispozitivul Young →
          </button>
        )}
      </div>

      <div className="rounded-xl border border-[#DCE3DE] bg-white p-3">
        <svg viewBox="0 0 540 240" className="w-full h-auto" role="img" aria-label="Schema geometrică a dispozitivului Young">
          {/* Optical axis */}
          <line x1="70" y1="120" x2="475" y2="120" stroke="#94A3B8" strokeDasharray="4 4" strokeWidth="1.2" />

          {/* Source S */}
          <circle cx="40" cy="120" r="6" fill="#0D3B2E" />
          <text x="32" y="106" className="fill-[#111C18] text-[12px] font-semibold">S</text>
          <path d="M52,102 A24,24 0 0,1 52,138" fill="none" stroke="#1D5A8A" strokeWidth="1.4" />
          <path d="M68,90 A40,40 0 0,1 68,150" fill="none" stroke="#1D5A8A" strokeWidth="1.4" />

          {/* Slit screen E1 */}
          <g
            onClick={() => setSelectedPart('slits')}
            className="cursor-pointer"
          >
            <rect x="116" y="25" width="7" height="54" fill={selectedPart === 'slits' ? '#0D3B2E' : '#334155'} />
            <rect x="116" y="91" width="7" height="58" fill={selectedPart === 'slits' ? '#0D3B2E' : '#334155'} />
            <rect x="116" y="161" width="7" height="54" fill={selectedPart === 'slits' ? '#0D3B2E' : '#334155'} />
            <text x="110" y="20" className="fill-[#111C18] text-[12px] font-semibold">E₁</text>
            <text x="98" y="88" className="fill-[#0D3B2E] text-[12px] font-semibold">S₁</text>
            <text x="98" y="159" className="fill-[#0D3B2E] text-[12px] font-semibold">S₂</text>
            {/* Distance a */}
            <line x1="104" y1="85" x2="104" y2="155" stroke="#0D3B2E" strokeWidth="1" />
            <text x="88" y="124" className="fill-[#0D3B2E] text-[12px] italic font-semibold">a</text>
          </g>

          {/* Rays from S1 and S2 to P */}
          <line x1="123" y1="85" x2="460" y2="178" stroke="#1D5A8A" strokeWidth="2" />
          <line x1="123" y1="155" x2="460" y2="178" stroke="#1D5A8A" strokeWidth="2" />
          {/* Axis ray A to P */}
          <line
            x1="120"
            y1="120"
            x2="460"
            y2="178"
            stroke={selectedPart === 'angle' ? '#D97706' : '#64748B'}
            strokeWidth={selectedPart === 'angle' ? '2' : '1.2'}
            strokeDasharray="4 3"
          />

          {/* Perpendicular S2B for path difference */}
          <g onClick={() => setSelectedPart('pathdiff')} className="cursor-pointer">
            <line x1="123" y1="155" x2="141" y2="90" stroke="#DC2626" strokeWidth="1.8" />
            <line x1="123" y1="85" x2="141" y2="90" stroke="#DC2626" strokeWidth="3.2" />
            <circle cx="141" cy="90" r="2.8" fill="#DC2626" />
            <text x="145" y="84" className="fill-[#DC2626] text-[12px] font-semibold">B</text>
            <text x="131" y="72" className="fill-[#DC2626] text-[11px] font-semibold">d = S₁B</text>
          </g>

          {/* Angle alpha label */}
          <g onClick={() => setSelectedPart('angle')} className="cursor-pointer">
            <path d="M180,120 A60,60 0 0,1 178,130" fill="none" stroke="#D97706" strokeWidth="2" />
            <text x="188" y="133" className="fill-[#B45309] text-[12px] italic font-semibold">α</text>
          </g>

          {/* Screen E2 */}
          <g onClick={() => setSelectedPart('screen')} className="cursor-pointer">
            <rect x="460" y="25" width="7" height="190" fill={selectedPart === 'screen' ? '#0D3B2E' : '#334155'} />
            <text x="458" y="20" className="fill-[#111C18] text-[12px] font-semibold">E₂</text>
            <circle cx="460" cy="120" r="3.5" fill="#0D3B2E" />
            <text x="472" y="124" className="fill-[#111C18] text-[12px] font-semibold">C</text>
            <circle cx="460" cy="178" r="4" fill="#DC2626" />
            <text x="472" y="182" className="fill-[#DC2626] text-[12px] font-semibold">P</text>
            {/* x distance */}
            <line x1="485" y1="120" x2="485" y2="178" stroke="#0D3B2E" strokeWidth="1.4" />
            <text x="493" y="153" className="fill-[#0D3B2E] text-[12px] italic font-semibold">x</text>
          </g>

          {/* Distance D dimension */}
          <line x1="120" y1="224" x2="460" y2="224" stroke="#475569" strokeWidth="1.2" />
          <line x1="120" y1="219" x2="120" y2="229" stroke="#475569" strokeWidth="1.2" />
          <line x1="460" y1="219" x2="460" y2="229" stroke="#475569" strokeWidth="1.2" />
          <text x="290" y="218" textAnchor="middle" className="fill-[#111C18] text-[12px] italic font-semibold">
            D (D ≫ a)
          </text>
        </svg>

        <div className="mt-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAF8] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[#0D3B2E]">{info.title}</div>
            <div className="text-xs text-[#4A5952] mt-0.5">{info.detail}</div>
          </div>
          <div className="font-math text-sm font-semibold text-[#111C18] whitespace-nowrap bg-white border border-[#DCE3DE] rounded-md px-2.5 py-1 self-start sm:self-center">
            {info.eq}
          </div>
        </div>
      </div>
    </div>
  );
};

/* 4. Young with Transparent Plate Diagram */
const YoungPlateDiagram: React.FC<{ onQuickAction?: (a: 'simulator' | 'calculator') => void }> = ({
  onQuickAction,
}) => {
  const [plateActive, setPlateActive] = useState(true);
  const [plateIndex, setPlateIndex] = useState(1.5);

  const shiftPx = plateActive ? Math.round((plateIndex - 1) * 90) : 0;
  const newCenterY = 115 - shiftPx;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setPlateActive((v) => !v);
            }}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              plateActive
                ? 'bg-[#0D3B2E] text-white'
                : 'border border-[#DCE3DE] bg-white text-[#2A3932]'
            }`}
          >
            {plateActive ? 'Lamă prezentă în fața S₁' : 'Fără lamă (simetric)'}
          </button>
          {plateActive && (
            <div className="flex items-center gap-2 min-w-[170px]">
              <span className="text-xs text-[#4A5952] whitespace-nowrap">n_lamă = {plateIndex.toFixed(2)}</span>
              <input
                type="range"
                min={1.2}
                max={1.8}
                step={0.05}
                value={plateIndex}
                onChange={(e) => setPlateIndex(parseFloat(e.target.value))}
                className="lab-slider"
                aria-label="Indicele de refracție al lamei"
              />
            </div>
          )}
        </div>
        {onQuickAction && (
          <button
            type="button"
            onClick={() => onQuickAction('simulator')}
            className="text-xs font-medium text-[#0D3B2E] underline underline-offset-4"
          >
            Testează deplasarea în Simulator →
          </button>
        )}
      </div>

      <div className="rounded-xl border border-[#DCE3DE] bg-white p-3">
        <svg viewBox="0 0 530 220" className="w-full h-auto" role="img" aria-label="Deplasarea franjei centrale la introducerea unei lame transparente">
          <line x1="70" y1="115" x2="455" y2="115" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1.2" />

          {/* Slits */}
          <rect x="90" y="25" width="7" height="48" fill="#334155" />
          <rect x="90" y="85" width="7" height="60" fill="#334155" />
          <rect x="90" y="157" width="7" height="48" fill="#334155" />
          <text x="72" y="83" className="fill-[#111C18] text-[12px] font-semibold">S₁</text>
          <text x="72" y="155" className="fill-[#111C18] text-[12px] font-semibold">S₂</text>

          {/* Transparent plate in front of S1 */}
          {plateActive && (
            <g>
              <rect x="110" y="55" width="16" height="48" fill="#0284C7" fillOpacity="0.22" stroke="#0284C7" strokeWidth="1.5" />
              <text x="118" y="47" textAnchor="middle" className="fill-[#0369A1] text-[11px] font-medium">
                Lamă (e, n)
              </text>
            </g>
          )}

          {/* Rays to shifted central fringe C1 */}
          <line x1="97" y1="79" x2="450" y2={newCenterY} stroke="#0D3B2E" strokeWidth="2.2" />
          <line x1="97" y1="151" x2="450" y2={newCenterY} stroke="#1D5A8A" strokeWidth="2.2" />

          {/* Screen */}
          <rect x="450" y="20" width="8" height="190" fill="#334155" />
          <circle cx="450" cy="115" r="3" fill="#64748B" />
          <text x="466" y="119" className="fill-[#475569] text-[12px]">C (δ_geom = 0)</text>

          <circle cx="450" cy={newCenterY} r="4.5" fill="#DC2626" />
          <text x="466" y={newCenterY + 4} className="fill-[#DC2626] text-[12px] font-semibold">
            {plateActive ? 'C₁ (franja centrală deplasată)' : 'C (franja centrală)'}
          </text>

          {plateActive && (
            <g>
              <line x1="436" y1="115" x2="436" y2={newCenterY} stroke="#DC2626" strokeWidth="1.5" />
              <text x="428" y={(115 + newCenterY) / 2 + 4} textAnchor="end" className="fill-[#DC2626] text-[12px] font-semibold">
                Δ = (n−1)e·D/a
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

/* 5. Fresnel Mirrors Diagram */
const FresnelMirrorsDiagram: React.FC = () => {
  const [angleDeg, setAngleDeg] = useState(8);
  const center = { x: 245, y: 135 };
  const source = { x: 215, y: 55 };
  const radius = Math.hypot(source.x - center.x, source.y - center.y);
  const pointP = { x: 455, y: 35 };
  const mirrorAAngle = Math.atan2(108 - center.y, 170 - center.x) + Math.PI;
  const mirrorBAngle = mirrorAAngle - (angleDeg * Math.PI) / 180;
  const sourceAngle = Math.atan2(source.y - center.y, source.x - center.x);
  const s1Angle = 2 * mirrorAAngle - sourceAngle;
  const s2Angle = 2 * mirrorBAngle - sourceAngle;
  const source1 = { x: center.x + radius * Math.cos(s1Angle), y: center.y + radius * Math.sin(s1Angle) };
  const source2 = { x: center.x + radius * Math.cos(s2Angle), y: center.y + radius * Math.sin(s2Angle) };
  const mirrorA = { x: center.x - 80 * Math.cos(mirrorAAngle), y: center.y - 80 * Math.sin(mirrorAAngle) };
  const mirrorB = { x: center.x + 80 * Math.cos(mirrorBAngle), y: center.y + 80 * Math.sin(mirrorBAngle) };
  const reflectedHit = (image: typeof source1, mirrorAngle: number) => {
    const ray = { x: pointP.x - image.x, y: pointP.y - image.y };
    const mirror = { x: Math.cos(mirrorAngle), y: Math.sin(mirrorAngle) };
    const offset = { x: center.x - image.x, y: center.y - image.y };
    const denominator = ray.x * mirror.y - ray.y * mirror.x;
    const t = (offset.x * mirror.y - offset.y * mirror.x) / denominator;
    return { x: image.x + t * ray.x, y: image.y + t * ray.y };
  };
  const hitA = reflectedHit(source1, mirrorAAngle);
  const hitB = reflectedHit(source2, mirrorBAngle);
  const e1X = 355;
  const directRayY = source.y + ((pointP.y - source.y) * (e1X - source.x)) / (pointP.x - source.x);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
        <div className="flex items-center gap-3 min-w-[240px]">
          <span className="text-xs font-medium text-[#2A3932] whitespace-nowrap">
            Unghiul dintre oglinzi α: {angleDeg}°
          </span>
          <input
            type="range"
            min={4}
            max={14}
            step={1}
            value={angleDeg}
            onChange={(e) => setAngleDeg(parseInt(e.target.value, 10))}
            className="lab-slider"
            aria-label="Unghiul dintre oglinzile Fresnel"
          />
        </div>
        <span className="text-xs text-[#55665E]">
          Separarea surselor virtuale S₁, S₂ crește odată cu 2α ({angleDeg * 2}°)
        </span>
      </div>

      <div className="rounded-xl border border-[#DCE3DE] bg-white p-3">
        <svg viewBox="0 0 530 230" className="w-full h-auto" role="img" aria-label="Schema oglinzilor lui Fresnel">
          {/* Center O and circle */}
          <circle cx={center.x} cy={center.y} r={radius} fill="none" stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1.2" />
          <circle cx={center.x} cy={center.y} r="3" fill="#111C18" />
          <text x="247" y="152" className="fill-[#111C18] text-[12px] font-semibold">O</text>

          {/* Source S */}
          <circle cx={source.x} cy={source.y} r="5" fill="#0D3B2E" />
          <text x={source.x - 15} y={source.y - 8} className="fill-[#0D3B2E] text-[12px] font-semibold">S</text>

          {/* Direct light is interrupted by the opaque E1 screen */}
          <line x1={source.x} y1={source.y} x2={e1X} y2={directRayY} stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1={e1X + 6} y1={directRayY} x2={pointP.x} y2={pointP.y} stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="4 3" />

          {/* Virtual source construction and reflected rays */}
          <line x1={source1.x} y1={source1.y} x2={pointP.x} y2={pointP.y} stroke="#0D3B2E" strokeWidth="1.2" strokeDasharray="4 3" opacity="0.55" />
          <line x1={source2.x} y1={source2.y} x2={pointP.x} y2={pointP.y} stroke="#1D5A8A" strokeWidth="1.2" strokeDasharray="4 3" opacity="0.55" />
          <line x1={source.x} y1={source.y} x2={hitA.x} y2={hitA.y} stroke="#0D3B2E" strokeWidth="1.5" />
          <line x1={hitA.x} y1={hitA.y} x2={pointP.x} y2={pointP.y} stroke="#0D3B2E" strokeWidth="1.8" />
          <line x1={source.x} y1={source.y} x2={hitB.x} y2={hitB.y} stroke="#1D5A8A" strokeWidth="1.5" />
          <line x1={hitB.x} y1={hitB.y} x2={pointP.x} y2={pointP.y} stroke="#1D5A8A" strokeWidth="1.8" />

          {/* Mirror OA and OB */}
          <line x1={mirrorA.x} y1={mirrorA.y} x2={center.x} y2={center.y} stroke="#0D3B2E" strokeWidth="3.2" />
          <line x1={center.x} y1={center.y} x2={mirrorB.x} y2={mirrorB.y} stroke="#1D5A8A" strokeWidth="3.2" />
          <text x={mirrorA.x - 10} y={mirrorA.y - 2} className="fill-[#111C18] text-[12px] font-semibold">A</text>
          <text x={mirrorB.x + 5} y={mirrorB.y + 5} className="fill-[#111C18] text-[12px] font-semibold">B</text>

          {/* Virtual images S1, S2 */}
          <circle cx={source1.x} cy={source1.y} r="4.5" fill="#0D3B2E" />
          <text x={source1.x - 25} y={source1.y + 4} className="fill-[#0D3B2E] text-[12px] font-semibold">S₁</text>
          <circle cx={source2.x} cy={source2.y} r="4.5" fill="#1D5A8A" />
          <text x={source2.x + 6} y={Math.min(225, source2.y + 15)} className="fill-[#1D5A8A] text-[12px] font-semibold">S₂</text>

          {/* Screen E1 shield & E2 screen */}
          <rect x={e1X} y="20" width="6" height="50" fill="#64748B" />
          <path d={`M${e1X - 3},${directRayY - 3} L${e1X + 9},${directRayY + 3} M${e1X + 9},${directRayY - 3} L${e1X - 3},${directRayY + 3}`} stroke="#DC2626" strokeWidth="1.5" />
          <text x={e1X - 22} y="16" className="fill-[#475569] text-[11px] font-semibold">E₁ opac</text>

          <rect x="455" y="20" width="7" height="175" fill="#334155" />
          <text x="464" y="28" className="fill-[#111C18] text-[12px] font-semibold">E₂</text>
          <circle cx={pointP.x} cy={pointP.y} r="4" fill="#DC2626" />
          <text x="468" y={pointP.y + 4} className="fill-[#DC2626] text-[12px] font-semibold">P</text>
        </svg>
      </div>
    </div>
  );
};

/* 6. Parallel Plate Interactive Ray Diagram */
const ParallelPlateDiagram: React.FC = () => {
  const [incDeg, setIncDeg] = useState(40);
  const [plateN, setPlateN] = useState(1.5);
  const [plateThicknessInput, setPlateThicknessInput] = useState('0.8');
  const [wavelengthInput, setWavelengthInput] = useState('550');
  const [focalLengthInput, setFocalLengthInput] = useState('100');

  const iRad = (incDeg * Math.PI) / 180;
  const rRad = Math.asin(Math.sin(iRad) / plateN);
  const rDeg = (rRad * 180) / Math.PI;
  const ax = 88;
  const ay = 125;
  const bottomY = 190;
  const internalShift = Math.tan(rRad) * (bottomY - ay);
  const bx = ax + internalShift;
  const cx = ax + 2 * internalShift;
  const dirX = Math.sin(iRad);
  const dirY = -Math.cos(iRad);
  const transverseX = Math.cos(iRad);
  const transverseY = Math.sin(iRad);
  const beamSeparation = cx - ax;
  const plateThicknessMm = Math.min(3, Math.max(0.1, Number(plateThicknessInput) || 0.8));
  const wavelengthNm = Math.min(700, Math.max(400, Number(wavelengthInput) || 550));
  const focalLengthMm = Math.min(300, Math.max(50, Number(focalLengthInput) || 100));
  const lensMargin = 55;
  const firstLensDistance = lensMargin + beamSeparation * dirX;
  const firstHit = { x: ax + firstLensDistance * dirX, y: ay + firstLensDistance * dirY };
  const secondHit = { x: cx + lensMargin * dirX, y: ay + lensMargin * dirY };
  const lensCenter = { x: (firstHit.x + secondHit.x) / 2, y: (firstHit.y + secondHit.y) / 2 };
  const lensHalfHeight = Math.hypot(firstHit.x - secondHit.x, firstHit.y - secondHit.y) / 2 + 12;
  const focus = { x: lensCenter.x + 55 * dirX, y: lensCenter.y + 55 * dirY };
  const lambdaMm = wavelengthNm * 1e-6;
  const ringRadiusMm = (orderDifference: number) =>
    focalLengthMm * Math.sqrt((orderDifference * plateN * lambdaMm) / plateThicknessMm);
  const maxPatternRadiusMm = ringRadiusMm(6);
  const patternStops = Array.from({ length: 121 }, (_, index) => {
    const offset = index / 120;
    const rhoMm = maxPatternRadiusMm * offset;
    const thetaAir = Math.atan(rhoMm / focalLengthMm);
    const sinFilm = Math.sin(thetaAir) / plateN;
    const cosFilm = Math.sqrt(Math.max(0, 1 - sinFilm * sinFilm));
    const phase = (2 * plateN * plateThicknessMm * cosFilm) / lambdaMm + 0.5;
    const intensity = Math.cos(Math.PI * phase) ** 2;
    const channel = Math.round(20 + intensity * 226);
    return { offset, color: `rgb(${Math.round(channel * 0.92)}, ${Math.round(channel)}, ${Math.round(channel * 0.95)})` };
  });

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
        <label className="block min-w-0 text-sm font-medium text-[#2A3932]">
          <span className="mb-1 flex flex-wrap justify-between gap-x-3"><span>Unghi de incidență i</span><strong className="font-mono-tabular text-[#0D3B2E]">i = {incDeg}° → r = {rDeg.toFixed(1)}°</strong></span>
          <input type="range" min={15} max={70} step={1} value={incDeg} onChange={(e) => setIncDeg(Number(e.target.value))} className="lab-slider w-full" aria-label="Unghi de incidență pe lama plan-paralelă" />
        </label>
        <label className="block min-w-0 text-sm font-medium text-[#2A3932]">
          <span className="mb-1 flex flex-wrap justify-between gap-x-3"><span>Indicele lamei n</span><strong className="font-mono-tabular text-[#0D3B2E]">n = {plateN.toFixed(2)}</strong></span>
          <input type="range" min={1.25} max={2} step={0.05} value={plateN} onChange={(e) => setPlateN(Number(e.target.value))} className="lab-slider w-full" aria-label="Indice de refracție al lamei" />
        </label>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 items-start gap-3">
        <section className="min-w-0 rounded-xl border border-[#DCE3DE] bg-white p-3" aria-labelledby="parallel-plate-sketch-title">
          <h4 id="parallel-plate-sketch-title" className="mb-2 text-sm font-semibold text-[#0D3B2E]">Lama, lentila și planul focal</h4>
          <svg viewBox="0 0 440 250" className="mx-auto block h-auto w-full max-w-[500px]" role="img" aria-label="Raze reflectate de o lamă plan-paralelă, focalizate de o lentilă convergentă">
            <rect x="28" y="125" width={cx - 18} height="65" rx="2" fill="#DBEEF7" stroke="#1D5A8A" strokeWidth="2" />
            <text x="39" y="162" fill="#1D5A8A" fontSize="13" fontWeight="600">d, n</text>
            <line x1={ax} y1="65" x2={ax} y2="153" stroke="#94A3B8" strokeDasharray="4 4" strokeWidth="1.5" />
            <line x1={ax - 40 * dirX} y1={ay - 40 * Math.cos(iRad)} x2={ax} y2={ay} stroke="#123D31" strokeWidth="3" />
            <line x1={ax} y1={ay} x2={bx} y2={bottomY} stroke="#123D31" strokeWidth="3" />
            <line x1={bx} y1={bottomY} x2={cx} y2={ay} stroke="#123D31" strokeWidth="3" />
            <line x1={ax} y1={ay} x2={firstHit.x} y2={firstHit.y} stroke="#B42318" strokeWidth="3" />
            <line x1={cx} y1={ay} x2={secondHit.x} y2={secondHit.y} stroke="#1D5A8A" strokeWidth="3" />
            <circle cx={ax} cy={ay} r="3.5" fill="#123D31" /><text x={ax - 13} y={ay - 5} fill="#17231D" fontSize="12" fontWeight="700">A</text>
            <circle cx={bx} cy={bottomY} r="3.5" fill="#123D31" /><text x={bx - 4} y={bottomY + 16} fill="#17231D" fontSize="12" fontWeight="700">B</text>
            <circle cx={cx} cy={ay} r="3.5" fill="#123D31" /><text x={cx + 5} y={ay - 5} fill="#17231D" fontSize="12" fontWeight="700">C</text>
            <path d={`M${lensCenter.x - transverseX * lensHalfHeight} ${lensCenter.y - transverseY * lensHalfHeight} Q${lensCenter.x + dirX * 14} ${lensCenter.y + dirY * 14} ${lensCenter.x + transverseX * lensHalfHeight} ${lensCenter.y + transverseY * lensHalfHeight} Q${lensCenter.x - dirX * 14} ${lensCenter.y - dirY * 14} ${lensCenter.x - transverseX * lensHalfHeight} ${lensCenter.y - transverseY * lensHalfHeight}Z`} fill="#D7EEE4" stroke="#0D7464" strokeWidth="2" />
            <text x={lensCenter.x - 26} y={lensCenter.y + lensHalfHeight + 20} fill="#17231D" fontSize="12" fontWeight="600">lentilă</text>
            <line x1={firstHit.x} y1={firstHit.y} x2={focus.x} y2={focus.y} stroke="#B42318" strokeWidth="2" />
            <line x1={secondHit.x} y1={secondHit.y} x2={focus.x} y2={focus.y} stroke="#1D5A8A" strokeWidth="2" />
            <line x1={focus.x - transverseX * 30} y1={focus.y - transverseY * 30} x2={focus.x + transverseX * 30} y2={focus.y + transverseY * 30} stroke="#55665E" strokeWidth="2" />
            <circle cx={focus.x} cy={focus.y} r="5" fill="#0D3B2E" />
            <text x={focus.x + 7} y={focus.y + 4} fill="#17231D" fontSize="12" fontWeight="600">F</text>
            <text x={focus.x + transverseX * 34} y={focus.y + transverseY * 34 + 4} fill="#4A5952" fontSize="11">plan focal</text>
            <text x="34" y="25" fill="#4A5952" fontSize="11">schemă de principiu</text>
          </svg>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#2A3932]" aria-label="Legenda razelor">
            <span><b className="text-[#123D31]">1</b> incidentă</span><span><b className="text-[#B42318]">2</b> reflectată</span><span><b className="text-[#1D5A8A]">3</b> reflectată în interiorul lamei</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5952]">Razele 2 și 3 ies paralele; lentila le focalizează în planul focal. Unghiuri și distanțe desenate schematic.</p>
        </section>

        <section className="min-w-0 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3" aria-labelledby="haidinger-title">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h4 id="haidinger-title" className="text-sm font-semibold text-[#0D3B2E]">Inelele lui Haidinger</h4>
            <span className="text-sm text-[#4A5952]">franje de egală înclinație</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(150px,0.8fr)_minmax(180px,1fr)] items-center gap-3">
            <svg viewBox="0 0 240 240" className="mx-auto block h-auto w-full max-w-[240px]" role="img" aria-label="Franje circulare concentrice Haidinger în planul focal al lentilei">
              <defs><radialGradient id="haidinger-intensity" cx="120" cy="120" r="100" gradientUnits="userSpaceOnUse">{patternStops.map((stop) => <stop key={stop.offset} offset={`${stop.offset * 100}%`} stopColor={stop.color} />)}</radialGradient></defs>
              <circle cx="120" cy="120" r="101" fill="#fff" stroke="#9AA9A0" strokeWidth="1" />
              <circle cx="120" cy="120" r="100" fill="url(#haidinger-intensity)" />
              <circle cx="120" cy="120" r="100" fill="none" stroke="#52665B" strokeOpacity="0.55" strokeWidth="1" />
            </svg>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-sm text-[#2A3932]">d (mm)<input type="number" min="0.1" max="3" step="0.1" value={plateThicknessInput} onChange={(e) => setPlateThicknessInput(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5CE] bg-white px-2 py-2 font-mono-tabular" /></label>
              <label className="text-sm text-[#2A3932]">λ₀ (nm)<input type="number" min="400" max="700" step="10" value={wavelengthInput} onChange={(e) => setWavelengthInput(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5CE] bg-white px-2 py-2 font-mono-tabular" /></label>
              <label className="text-sm text-[#2A3932]">f (mm)<input type="number" min="50" max="300" step="10" value={focalLengthInput} onChange={(e) => setFocalLengthInput(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5CE] bg-white px-2 py-2 font-mono-tabular" /></label>
              <div className="rounded-lg bg-white px-2 py-2 text-sm text-[#2A3932]">n<strong className="mt-1 block font-mono-tabular text-[#0D3B2E]">{plateN.toFixed(2)}</strong></div>
            </div>
          </div>
          <div className="mt-2 rounded-lg bg-white p-2.5 text-center text-sm text-[#17231D]">
            <span className="block">2nd cos r = mλ₀; sin i = n sin r</span>
            <span className="mt-1 block">ρ<sub>q</sub> ≈ f√(q nλ₀ / d) &nbsp; (unghiuri mici)</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-sm">
            {[1, 2, 3].map((q) => <div key={q} className="rounded-lg border border-[#DCE3DE] bg-white px-1.5 py-2"><span className="block text-[#55665E]">q = {q}</span><strong className="font-mono-tabular text-[#0D3B2E]">ρ ≈ {ringRadiusMm(q).toFixed(2)} mm</strong></div>)}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5952]">ρ este raza măsurată în focarul lentilei; q indică diferența de ordin față de centru. Inelele luminoase și întunecate alternează. Intensitatea presupune două fascicule de amplitudini egale.</p>
        </section>
      </div>
    </div>
  );
};

/* 7. Optical Wedge & Newton Rings Switchable Diagram */
const WedgeAndNewtonDiagram: React.FC = () => {
  const [mode, setMode] = useState<'newton' | 'wedge'>('newton');
  const [lensR, setLensR] = useState(2.0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (mode === 'newton') {
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(w, h) * 0.45;
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const idx = (y * w + x) * 4;
          if (dist > maxR) {
            img.data[idx] = 248;
            img.data[idx + 1] = 250;
            img.data[idx + 2] = 248;
            img.data[idx + 3] = 255;
          } else {
            // r in mm mapped proportionally
            const rMm = (dist / maxR) * 4.0;
            const deltaNorm = (rMm * rMm) / (lensR * 0.55) + 0.5;
            const intensity = Math.pow(Math.cos(Math.PI * deltaNorm), 2);
            const v = Math.round(255 * intensity);
            img.data[idx] = Math.round(v * 0.2);
            img.data[idx + 1] = Math.round(v * 0.92);
            img.data[idx + 2] = Math.round(v * 0.48);
            img.data[idx + 3] = 255;
          }
        }
      }
      ctx.putImageData(img, 0, 0);
    } else {
      // Wedge fringes
      const img = ctx.createImageData(w, h);
      const period = 34 / (lensR * 0.6);
      for (let x = 0; x < w; x++) {
        const intensity = Math.pow(Math.sin((Math.PI * x) / period), 2);
        for (let y = 0; y < h; y++) {
          const idx = (y * w + x) * 4;
          img.data[idx] = Math.round(255 * intensity * 0.95);
          img.data[idx + 1] = Math.round(255 * intensity * 0.48);
          img.data[idx + 2] = Math.round(255 * intensity * 0.12);
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
  }, [mode, lensR]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
        <div className="inline-flex rounded-lg border border-[#DCE3DE] bg-white p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setMode('newton');
            }}
            className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium ${
              mode === 'newton' ? 'bg-[#0D3B2E] text-white' : 'text-[#2A3932]'
            }`}
          >
            Inelele lui Newton
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setMode('wedge');
            }}
            className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium ${
              mode === 'wedge' ? 'bg-[#0D3B2E] text-white' : 'text-[#2A3932]'
            }`}
          >
            Pana optică
          </button>
        </div>

        <div className="flex items-center gap-3 min-w-[210px]">
          <span className="text-xs font-medium text-[#2A3932] whitespace-nowrap">
            {mode === 'newton' ? `Rază lentilă R: ${lensR.toFixed(1)} m` : `Unghi α: ${(lensR * 0.5).toFixed(1)}′`}
          </span>
          <input
            type="range"
            min={0.8}
            max={4.0}
            step={0.2}
            value={lensR}
            onChange={(e) => setLensR(parseFloat(e.target.value))}
            className="lab-slider"
            aria-label="Parametru geometric"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center rounded-xl border border-[#DCE3DE] bg-white p-3">
        <div className="md:col-span-7">
          {mode === 'newton' ? (
            <svg viewBox="0 0 330 185" className="w-full h-auto" role="img" aria-label="Secțiune montaj inelele lui Newton">
              {/* Flat glass base */}
              <rect x="25" y="138" width="280" height="22" fill="#0284C7" fillOpacity="0.16" stroke="#1D5A8A" strokeWidth="1.5" />
              {/* Plano-convex lens */}
              <path d="M 35,88 L 295,88 Q 165,188 35,88 Z" fill="#0D3B2E" fillOpacity="0.09" stroke="#0D3B2E" strokeWidth="1.8" />
              {/* Center contact point O */}
              <circle cx="165" cy="138" r="3" fill="#DC2626" />
              <text x="165" y="176" textAnchor="middle" className="fill-[#DC2626] text-[11px] font-semibold">
                O (d = 0 → pată întunecată)
              </text>
              {/* Incident and reflected rays */}
              <line x1="220" y1="22" x2="220" y2="128" stroke="#0D3B2E" strokeWidth="1.8" />
              <line x1="220" y1="128" x2="220" y2="138" stroke="#D97706" strokeWidth="1.8" />
              <text x="228" y="134" className="fill-[#B45309] text-[11px] font-semibold">d_k</text>
              <line x1="165" y1="138" x2="220" y2="138" stroke="#1D5A8A" strokeWidth="1.5" />
              <text x="192" y="152" textAnchor="middle" className="fill-[#1D5A8A] text-[11px] font-semibold">r_k</text>
            </svg>
          ) : (
            <svg viewBox="0 0 330 185" className="w-full h-auto" role="img" aria-label="Secțiune pană optică">
              <polygon points="35,140 295,140 295,78" fill="#0284C7" fillOpacity="0.15" stroke="#1D5A8A" strokeWidth="1.8" />
              <text x="48" y="135" className="fill-[#0D3B2E] text-[12px] font-semibold">α</text>
              <line x1="190" y1="22" x2="190" y2="103" stroke="#0D3B2E" strokeWidth="1.8" />
              <line x1="190" y1="103" x2="190" y2="140" stroke="#D97706" strokeWidth="2" />
              <text x="198" y="126" className="fill-[#B45309] text-[11px] font-semibold">d_k</text>
              <text x="165" y="168" textAnchor="middle" className="fill-[#4A5952] text-[11px]">
                Franje de egală grosime paralele cu muchia penei
              </text>
            </svg>
          )}
        </div>
        <div className="md:col-span-5 flex flex-col items-center">
          <canvas
            ref={canvasRef}
            width={180}
            height={180}
            className="rounded-xl border border-[#DCE3DE] w-[160px] h-[160px]"
          />
          <span className="mt-1.5 text-[11px] font-medium text-[#4A5952]">
            {mode === 'newton' ? 'Vedere de sus (inele concentrice)' : 'Vedere de sus (franje echidistante)'}
          </span>
        </div>
      </div>
    </div>
  );
};
