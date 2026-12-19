import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FileJson,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  computeFringeSpacingMm,
  computePlateShiftMm,
  evaluateWhiteLightRGBAtX,
  evaluateYoungAtX,
  exportToCSV,
  exportToJSON,
  getSpectralBandName,
  wavelengthToCss,
  wavelengthToRGB,
  YoungParams,
} from '../utils/optics';
import { soundEngine } from '../utils/audio';

export interface SimulationSnapshot {
  id: string;
  timestamp: string;
  wavelengthLabel: string;
  slitDistanceMm: number;
  screenDistanceM: number;
  mediumIndex: number;
  hasPlate: boolean;
  plateThicknessUm: number;
  plateIndex: number;
  fringeSpacingMm: number;
  plateShiftMm: number;
  probeXMm: number;
  probeDeltaNm: number;
  probeIntensityPct: number;
  probeState: string;
}

interface SimulatorProps {
  params: YoungParams;
  onChangeParams: (next: YoungParams) => void;
  compact?: boolean;
  soundEnabled: boolean;
  animationSpeed?: number;
  snapshots: SimulationSnapshot[];
  onAddSnapshot: (snap: SimulationSnapshot) => void;
  onClearSnapshots: () => void;
  onExportFeedback?: (msg: string) => void;
}

export const WaveInterferenceSimulator: React.FC<SimulatorProps> = ({
  params,
  onChangeParams,
  compact = false,
  soundEnabled,
  animationSpeed = 1,
  snapshots,
  onAddSnapshot,
  onClearSnapshots,
  onExportFeedback,
}) => {
  const translate = (text: string) => window.PraxisI18n?.tr?.(text) ?? text;
  const [playing, setPlaying] = useState(true);
  const [probeXMm, setProbeXMm] = useState(0); // -6 to +6 mm
  const [sonify, setSonify] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const tankCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenContainerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const timeRef = useRef(0);

  const xRangeMm = 6; // screen spans -6 mm to +6 mm

  const fringeSpacingMm = useMemo(() => computeFringeSpacingMm(params), [params]);
  const plateShiftMm = useMemo(() => computePlateShiftMm(params), [params]);
  const probeMetrics = useMemo(() => evaluateYoungAtX(params, probeXMm), [params, probeXMm]);

  // Update sonification when active
  useEffect(() => {
    if (sonify && soundEnabled && !params.whiteLight) {
      soundEngine.updateSonification(true, probeMetrics.relativeIntensity, params.wavelengthNm);
    } else if (sonify && soundEnabled && params.whiteLight) {
      soundEngine.updateSonification(true, probeMetrics.relativeIntensity, 550);
    } else {
      soundEngine.stopSonification();
    }
  }, [sonify, soundEnabled, probeMetrics.relativeIntensity, params.wavelengthNm, params.whiteLight]);

  useEffect(() => {
    return () => {
      soundEngine.stopSonification();
    };
  }, []);

  // Draw live 2D interference wave field on Canvas
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const drawFrame = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (playing) {
        timeRef.current += dt * 4.2 * animationSpeed;
      }

      const tank = tankCanvasRef.current;
      if (tank) {
        const ctx = tank.getContext('2d');
        if (ctx) {
          const w = tank.width;
          const h = tank.height;
          const img = ctx.createImageData(w, h);
          const data = img.data;

          const slitScreenX = Math.round(w * 0.14);
          // Visual separation proportional to slitDistanceMm
          const halfSlitPx = 12 + params.slitDistanceMm * 22;
          const s1Y = h / 2 - halfSlitPx;
          const s2Y = h / 2 + halfSlitPx;

          // Visual wavenumber scales inversely with wavelength & directly with n
          const kVis = (0.36 * params.mediumIndex * 550) / params.wavelengthNm;
          const platePhase = params.hasPlate
            ? ((params.plateIndex - params.mediumIndex) * params.plateThicknessUm * 4.0)
            : 0;
          const baseRGB = params.whiteLight
            ? { r: 245, g: 245, b: 235 }
            : wavelengthToRGB(params.wavelengthNm);

          const omegaT = timeRef.current;

          for (let y = 0; y < h; y++) {
            const dy1 = y - s1Y;
            const dy2 = y - s2Y;
            for (let x = 0; x < w; x++) {
              const idx = (y * w + x) * 4;
              if (x < slitScreenX) {
                // Plane wave before slits
                const wave = Math.sin(x * kVis - omegaT);
                const val = 0.5 + 0.45 * wave;
                data[idx] = Math.round(baseRGB.r * val * 0.65);
                data[idx + 1] = Math.round(baseRGB.g * val * 0.65);
                data[idx + 2] = Math.round(baseRGB.b * val * 0.65);
                data[idx + 3] = 255;
              } else if (x >= slitScreenX && x <= slitScreenX + 3) {
                // Barrier E1 with two slits
                const inSlit1 = Math.abs(dy1) < 4;
                const inSlit2 = Math.abs(dy2) < 4;
                if (inSlit1 || inSlit2) {
                  data[idx] = baseRGB.r;
                  data[idx + 1] = baseRGB.g;
                  data[idx + 2] = baseRGB.b;
                } else {
                  data[idx] = 24;
                  data[idx + 1] = 35;
                  data[idx + 2] = 30;
                }
                data[idx + 3] = 255;
              } else {
                const dx = x - slitScreenX;
                const r1 = Math.sqrt(dx * dx + dy1 * dy1);
                const r2 = Math.sqrt(dx * dx + dy2 * dy2);
                const e1 = Math.sin(r1 * kVis - omegaT - platePhase);
                const e2 = Math.sin(r2 * kVis - omegaT);
                const sum = (e1 + e2) * 0.5;
                // Modulate brightness so interference nodes appear dark and antinodes bright
                const envelope = 0.25 + 0.75 * Math.abs(sum);
                const crest = Math.max(0, sum);
                const bVal = 0.12 + 0.48 * envelope + 0.4 * crest;
                data[idx] = Math.min(255, Math.round(baseRGB.r * bVal));
                data[idx + 1] = Math.min(255, Math.round(baseRGB.g * bVal));
                data[idx + 2] = Math.min(255, Math.round(baseRGB.b * bVal));
                data[idx + 3] = 255;
              }
            }
          }
          ctx.putImageData(img, 0, 0);

          // Draw optional transparent plate indicator in front of S1
          if (params.hasPlate) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
            ctx.lineWidth = 1.5;
            ctx.fillRect(slitScreenX + 5, s1Y - 12, 8, 24);
            ctx.strokeRect(slitScreenX + 5, s1Y - 12, 8, 24);
          }

          // Labels S1, S2
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 11px IBM Plex Mono, monospace';
          ctx.fillText('S₁', slitScreenX - 18, s1Y + 4);
          ctx.fillText('S₂', slitScreenX - 18, s2Y + 4);
        }
      }

      if (playing) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    raf = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(raf);
  }, [playing, params, animationSpeed]);

  // Draw crisp Interference Screen E2 (vertical or horizontal band pattern)
  useEffect(() => {
    const screen = screenCanvasRef.current;
    if (!screen) return;
    const ctx = screen.getContext('2d');
    if (!ctx) return;

    const w = screen.width;
    const h = screen.height;
    const img = ctx.createImageData(w, h);
    const monoRGB = wavelengthToRGB(params.wavelengthNm);

    for (let px = 0; px < w; px++) {
      const xMm = ((px / (w - 1)) * 2 - 1) * xRangeMm;
      let r = 0;
      let g = 0;
      let b = 0;
      if (params.whiteLight) {
        const rgb = evaluateWhiteLightRGBAtX(params, xMm);
        r = rgb.r;
        g = rgb.g;
        b = rgb.b;
      } else {
        const metrics = evaluateYoungAtX(params, xMm);
        const inten = metrics.relativeIntensity;
        r = Math.round(monoRGB.r * inten);
        g = Math.round(monoRGB.g * inten);
        b = Math.round(monoRGB.b * inten);
      }

      for (let py = 0; py < h; py++) {
        const idx = (py * w + px) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [params]);

  // Real-time SVG Intensity Plot path
  const intensityCurvePath = useMemo(() => {
    const pts: string[] = [];
    const svgW = 480;
    const svgH = 110;
    for (let i = 0; i <= 160; i++) {
      const xMm = ((i / 160) * 2 - 1) * xRangeMm;
      const metrics = evaluateYoungAtX(params, xMm);
      const px = (i / 160) * svgW;
      const py = svgH - 12 - metrics.relativeIntensity * (svgH - 24);
      pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [params]);

  const probePxPct = ((probeXMm + xRangeMm) / (2 * xRangeMm)) * 100;
  const probeSvgX = ((probeXMm + xRangeMm) / (2 * xRangeMm)) * 480;
  const probeSvgY = 110 - 12 - probeMetrics.relativeIntensity * (110 - 24);

  const updateProbeFromPointer = (clientX: number) => {
    const el = screenContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const nextX = (ratio * 2 - 1) * xRangeMm;
    setProbeXMm(Number(nextX.toFixed(2)));
  };

  const handleLogSnapshot = () => {
    soundEngine.playCalculate();
    const snap: SimulationSnapshot = {
      id: `${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('ro-RO'),
      wavelengthLabel: params.whiteLight ? 'Lumină albă' : `${params.wavelengthNm} nm`,
      slitDistanceMm: params.slitDistanceMm,
      screenDistanceM: params.screenDistanceM,
      mediumIndex: params.mediumIndex,
      hasPlate: params.hasPlate,
      plateThicknessUm: params.hasPlate ? params.plateThicknessUm : 0,
      plateIndex: params.hasPlate ? params.plateIndex : 1,
      fringeSpacingMm: Number(fringeSpacingMm.toFixed(3)),
      plateShiftMm: Number(plateShiftMm.toFixed(3)),
      probeXMm: Number(probeXMm.toFixed(2)),
      probeDeltaNm: Number(probeMetrics.opticalPathDiffNm.toFixed(1)),
      probeIntensityPct: Number((probeMetrics.relativeIntensity * 100).toFixed(1)),
      probeState: probeMetrics.stateLabel,
    };
    onAddSnapshot(snap);
  };

  const showNotice = (msg: string) => {
    setExportNotice(msg);
    onExportFeedback?.(msg);
    setTimeout(() => setExportNotice(null), 3200);
  };

  const buildSpatialProfileData = () => {
    const samples = [];
    for (let i = 0; i <= 100; i++) {
      const xMm = Number((((i / 100) * 2 - 1) * xRangeMm).toFixed(2));
      const m = evaluateYoungAtX(params, xMm);
      samples.push({
        x_mm: xMm,
        diferenta_drum_optic_nm: Number(m.opticalPathDiffNm.toFixed(2)),
        diferenta_faza_rad: Number(m.phaseDiffRad.toFixed(3)),
        intensitate_relativa: Number(m.relativeIntensity.toFixed(4)),
        ordin_k: Number(m.orderK.toFixed(3)),
        stare: m.stateLabel,
      });
    }
    return samples;
  };

  const handleExportCSV = () => {
    soundEngine.playExport();
    if (snapshots.length > 0) {
      const headers = [
        'Ora',
        'Radiație',
        'Distanță fante a (mm)',
        'Distanță ecran D (m)',
        'Indice mediu n',
        'Lamă activă',
        'Grosime lamă e (μm)',
        'Indice lamă',
        'Interfranjă i (mm)',
        'Deplasare Δ (mm)',
        'Poziție sondă x (mm)',
        'Diferență drum δ (nm)',
        'Intensitate I/Imax (%)',
        'Stare interferență',
      ].map(translate);
      const rows = snapshots.map((s) => [
        s.timestamp,
        translate(s.wavelengthLabel),
        s.slitDistanceMm,
        s.screenDistanceM,
        s.mediumIndex,
        s.hasPlate ? translate('Da') : translate('Nu'),
        s.plateThicknessUm,
        s.plateIndex,
        s.fringeSpacingMm,
        s.plateShiftMm,
        s.probeXMm,
        s.probeDeltaNm,
        s.probeIntensityPct,
        translate(s.probeState),
      ]);
      exportToCSV('interferenta-luminii-masuratori.csv', headers, rows);
      showNotice(`Exportat CSV cu ${snapshots.length} măsurători înregistrate.`);
    } else {
      const profile = buildSpatialProfileData();
      const headers = [
        'x (mm)',
        'Diferență drum optic δ (nm)',
        'Diferență fază Δφ (rad)',
        'Intensitate relativă I/Imax',
        'Ordin k',
        'Stare',
      ].map(translate);
      const rows = profile.map((p) => [
        p.x_mm,
        p.diferenta_drum_optic_nm,
        p.diferenta_faza_rad,
        p.intensitate_relativa,
        p.ordin_k,
        translate(p.stare),
      ]);
      exportToCSV('interferenta-profil-intensitate.csv', headers, rows);
      showNotice('Exportat profilul spațial I(x) în timp real (101 puncte) în format CSV.');
    }
  };

  const handleExportJSON = () => {
    soundEngine.playExport();
    const payload = {
      lectie: 'Interferența luminii',
      exportatLa: new Date().toISOString(),
      parametriSimulare: {
        ...params,
        interfranjaCalculataMm: Number(fringeSpacingMm.toFixed(4)),
        deplasareLamaMm: Number(plateShiftMm.toFixed(4)),
      },
      sondaCurenta: {
        ...probeMetrics,
      },
      profilSpatialIntensitate: buildSpatialProfileData(),
      masuratoriInregistrate: snapshots,
    };
    exportToJSON('interferenta-luminii-date.json', payload);
    showNotice('Datele simulate și profilul grafic au fost exportate în format JSON.');
  };

  const waveColor = params.whiteLight ? '#0D3B2E' : wavelengthToCss(params.wavelengthNm, 1);

  return (
    <div className="space-y-4">
      {/* Top toolbar inside simulator */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setPlaying((p) => !p);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0D3B2E] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#145341] transition-colors"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pauză unde' : 'Redă unde'}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setSonify((s) => !s);
            }}
            disabled={!soundEnabled}
            title={
              soundEnabled
                ? 'Transformă intensitatea din punctul P în semnal audio'
                : 'Activează sunetul din antet pentru sonificare'
            }
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              sonify && soundEnabled
                ? 'border-[#0D3B2E] bg-emerald-50 text-[#0D3B2E]'
                : 'border-[#DCE3DE] bg-white text-[#2A3932] hover:border-[#0D3B2E] disabled:opacity-50'
            }`}
          >
            {sonify && soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            Sonificare P
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onChangeParams({
                wavelengthNm: 550,
                slitDistanceMm: 0.6,
                screenDistanceM: 1.2,
                mediumIndex: 1.0,
                hasPlate: false,
                plateThicknessUm: 1.2,
                plateIndex: 1.5,
                whiteLight: false,
              });
              setProbeXMm(0);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs font-medium text-[#2A3932] hover:bg-[#F4F7F5]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* Export actions */}
        <div className="flex flex-wrap items-center gap-2">
          {!compact && (
            <button
              type="button"
              onClick={handleLogSnapshot}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#0D3B2E] bg-white px-3 py-1.5 text-xs font-medium text-[#0D3B2E] hover:bg-emerald-50/50"
            >
              <Plus className="w-3.5 h-3.5" />
              Înregistrează măsurătoare
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2D27] hover:border-[#0D3B2E]"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCE3DE] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2D27] hover:border-[#0D3B2E]"
          >
            <FileJson className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {exportNotice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-700/30 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-[#0D3B2E]"
        >
          {exportNotice}
        </div>
      )}

      {/* Main Split Stage: Visual Canvases + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left/Top Stage (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          {/* 2D Wave Field Tank */}
          <div className="rounded-xl border border-[#DCE3DE] bg-[#0B1410] p-2.5">
            <div className="flex items-center justify-between text-[11px] text-emerald-100/80 mb-1.5 px-1">
              <span>Câmp de interferență 2D (fronturi de undă din S₁ și S₂)</span>
              <span className="font-mono-tabular">
                {params.whiteLight
                  ? 'Spectru complet (Lumină albă)'
                  : `λ₀ = ${params.wavelengthNm} nm (${getSpectralBandName(params.wavelengthNm)})`}
              </span>
            </div>
            <canvas
              ref={tankCanvasRef}
              width={320}
              height={160}
              className="w-full h-[155px] sm:h-[190px] rounded-lg object-cover block"
            />
          </div>

          {/* Interactive Screen E2 + Draggable Probe */}
          <div className="rounded-xl border border-[#DCE3DE] bg-white p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#111C18]">
                Franje pe ecranul E₂ &amp; Sondă mobilă P (atinge sau trage pe ecran)
              </span>
              <span className="font-mono-tabular text-[#4A5952]">
                Interval afișat: −6,0 mm … +6,0 mm
              </span>
            </div>

            <div
              ref={screenContainerRef}
              onPointerDown={(e) => {
                draggingRef.current = true;
                (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                updateProbeFromPointer(e.clientX);
              }}
              onPointerMove={(e) => {
                if (draggingRef.current) {
                  updateProbeFromPointer(e.clientX);
                }
              }}
              onPointerUp={() => {
                draggingRef.current = false;
              }}
              className="relative select-none touch-none cursor-ew-resize rounded-lg overflow-hidden border border-[#CBD5E1]"
            >
              <canvas ref={screenCanvasRef} width={480} height={56} className="w-full h-14 block" />
              {/* Center zero marker */}
              <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px bg-white/60" />
              {/* Interactive probe marker */}
              <div
                style={{ left: `${probePxPct}%` }}
                className="pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-between"
              >
                <div className="h-full w-0.5 bg-white shadow-[0_0_4px_rgba(0,0,0,0.9)]" />
                <div className="absolute -bottom-0.5 rounded bg-white px-1 py-0.2 text-[10px] font-bold text-[#111C18] shadow">
                  P
                </div>
              </div>
            </div>

            {/* Real-time Intensity Graph I(x) */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-[#55665E] mb-1">
                <span>Grafic în timp real: Intensitatea luminoasă I(x) / Iₘₐₓ</span>
                <span className="font-mono-tabular">
                  xₚ = {probeXMm >= 0 ? `+${probeXMm.toFixed(2)}` : probeXMm.toFixed(2)} mm
                </span>
              </div>
              <svg viewBox="0 0 480 110" className="w-full h-[105px] rounded-lg border border-[#E2E8F0] bg-[#FAFBF9]">
                <line x1="0" y1="98" x2="480" y2="98" stroke="#CBD5E1" strokeWidth="1" />
                <line x1="240" y1="8" x2="240" y2="102" stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" />
                <path
                  d={intensityCurvePath}
                  fill="none"
                  stroke={waveColor}
                  strokeWidth="2.4"
                />
                <line x1={probeSvgX} y1="6" x2={probeSvgX} y2="98" stroke="#DC2626" strokeDasharray="3 2" strokeWidth="1.2" />
                <circle cx={probeSvgX} cy={probeSvgY} r="4.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x="8" y="18" className="fill-[#64748B] text-[10px]">Iₘₐₓ = 4I₀</text>
                <text x="245" y="18" className="fill-[#64748B] text-[10px]">C (x=0)</text>
              </svg>
            </div>
          </div>
        </div>

        {/* Right/Bottom Control & Telemetry Deck (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          {/* Live numeric telemetry cards */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
              <div className="text-[11px] text-[#55665E]">Interfranja i</div>
              <div className="font-mono-tabular text-lg font-bold text-[#0D3B2E]">
                {fringeSpacingMm.toFixed(3)} mm
              </div>
            </div>
            <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
              <div className="text-[11px] text-[#55665E]">Intensitate în P</div>
              <div className="font-mono-tabular text-lg font-bold text-[#111C18]">
                {(probeMetrics.relativeIntensity * 100).toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
              <div className="text-[11px] text-[#55665E]">Diferență drum δ(P)</div>
              <div className="font-mono-tabular text-sm font-semibold text-[#111C18]">
                {probeMetrics.opticalPathDiffNm.toFixed(1)} nm ({probeMetrics.orderK.toFixed(2)} λ₀)
              </div>
            </div>
            <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3">
              <div className="text-[11px] text-[#55665E]">Stare în punctul P</div>
              <div className="text-xs font-semibold text-[#0D3B2E] mt-0.5">{probeMetrics.stateLabel}</div>
            </div>
          </div>

          {/* Interactive Sliders */}
          <div className="rounded-xl border border-[#DCE3DE] bg-white p-3.5 space-y-3.5">
            {/* Wavelength & White light toggle */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-medium text-[#1F2D27]">
                  Lungime de undă λ₀:{' '}
                  <span className="font-mono-tabular font-semibold text-[#0D3B2E]">
                    {params.whiteLight ? 'Lumină albă' : `${params.wavelengthNm} nm`}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onChangeParams({ ...params, whiteLight: !params.whiteLight });
                  }}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    params.whiteLight
                      ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white'
                      : 'border-[#DCE3DE] bg-[#F8FAF8] text-[#2A3932]'
                  }`}
                >
                  {params.whiteLight ? 'Monocromatic' : 'Lumină albă'}
                </button>
              </div>
              <input
                type="range"
                min={380}
                max={750}
                step={2}
                disabled={params.whiteLight}
                value={params.wavelengthNm}
                onChange={(e) =>
                  onChangeParams({ ...params, wavelengthNm: parseInt(e.target.value, 10) })
                }
                style={{
                  background: params.whiteLight
                    ? '#E2E8F0'
                    : 'linear-gradient(90deg, #6b21a8, #2563eb, #10b981, #eab308, #ef4444)',
                }}
                className="lab-slider disabled:opacity-50"
                aria-label="Lungimea de undă în vid"
              />
            </div>

            {/* Slit separation a */}
            <div>
              <div className="flex justify-between text-xs font-medium text-[#1F2D27] mb-1">
                <span>Distanța între fante a</span>
                <span className="font-mono-tabular font-semibold text-[#0D3B2E]">
                  {params.slitDistanceMm.toFixed(2)} mm
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={2.0}
                step={0.05}
                value={params.slitDistanceMm}
                onChange={(e) =>
                  onChangeParams({ ...params, slitDistanceMm: parseFloat(e.target.value) })
                }
                className="lab-slider"
                aria-label="Distanța dintre fante"
              />
            </div>

            {/* Screen distance D */}
            <div>
              <div className="flex justify-between text-xs font-medium text-[#1F2D27] mb-1">
                <span>Distanța până la ecran D</span>
                <span className="font-mono-tabular font-semibold text-[#0D3B2E]">
                  {params.screenDistanceM.toFixed(2)} m
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={3.0}
                step={0.1}
                value={params.screenDistanceM}
                onChange={(e) =>
                  onChangeParams({ ...params, screenDistanceM: parseFloat(e.target.value) })
                }
                className="lab-slider"
                aria-label="Distanța până la ecran"
              />
            </div>

            {/* Medium n */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#1F2D27] mb-1.5">
                <span>Indice de refracție mediu n</span>
                <span className="font-mono-tabular font-semibold text-[#0D3B2E]">
                  n = {params.mediumIndex.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={1.0}
                max={1.7}
                step={0.01}
                value={params.mediumIndex}
                onChange={(e) =>
                  onChangeParams({ ...params, mediumIndex: parseFloat(e.target.value) })
                }
                className="lab-slider"
                aria-label="Indicele de refracție al mediului"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[
                  { label: 'Aer (1,00)', n: 1.0 },
                  { label: 'Apă (1,33)', n: 1.33 },
                  { label: 'Glicerină (1,47)', n: 1.47 },
                ].map((m) => (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeParams({ ...params, mediumIndex: m.n });
                    }}
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                      Math.abs(params.mediumIndex - m.n) < 0.015
                        ? 'border-[#0D3B2E] bg-emerald-50 text-[#0D3B2E]'
                        : 'border-[#DCE3DE] bg-[#F8FAF8] text-[#4A5952]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Thin transparent plate in front of S1 */}
            <div className="border-t border-[#E6ECE8] pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#111C18]">
                  Lamă plan-paralelă pe fanta S₁
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onChangeParams({ ...params, hasPlate: !params.hasPlate });
                  }}
                  className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    params.hasPlate
                      ? 'bg-[#0D3B2E] text-white'
                      : 'border border-[#DCE3DE] bg-[#F8FAF8] text-[#2A3932]'
                  }`}
                >
                  {params.hasPlate ? 'Activă' : 'Dezactivată'}
                </button>
              </div>
              {params.hasPlate && (
                <div className="mt-2.5 space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#4A5952] mb-1">
                      <span>Grosime e (μm)</span>
                      <span className="font-mono-tabular font-semibold text-[#0D3B2E]">
                        {params.plateThicknessUm.toFixed(1)} μm (Δ = {plateShiftMm.toFixed(2)} mm)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={6.0}
                      step={0.1}
                      value={params.plateThicknessUm}
                      onChange={(e) =>
                        onChangeParams({ ...params, plateThicknessUm: parseFloat(e.target.value) })
                      }
                      className="lab-slider"
                      aria-label="Grosimea lamei transparente"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#4A5952] mb-1">
                      <span>Indicele lamei nₗₐₘₐ</span>
                      <span className="font-mono-tabular font-semibold text-[#0D3B2E]">
                        {params.plateIndex.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.2}
                      max={1.8}
                      step={0.02}
                      value={params.plateIndex}
                      onChange={(e) =>
                        onChangeParams({ ...params, plateIndex: parseFloat(e.target.value) })
                      }
                      className="lab-slider"
                      aria-label="Indicele lamei transparente"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Measurement log table (Full simulator mode) */}
      {!compact && (
        <div className="rounded-xl border border-[#DCE3DE] bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div>
              <h4 className="text-sm font-semibold text-[#111C18]">
                Jurnal de măsurători simulate ({snapshots.length})
              </h4>
              <p className="text-xs text-[#55665E]">
                Salvează configurații succesive pentru a compara rezultatele și a le exporta în CSV sau JSON.
              </p>
            </div>
            {snapshots.length > 0 && (
              <button
                type="button"
                onClick={onClearSnapshots}
                className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Golește jurnalul
              </button>
            )}
          </div>

          {snapshots.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBF9] px-4 py-4 text-center text-xs text-[#55665E]">
              Apasă „Înregistrează măsurătoare” pentru a adăuga punctul curent în tabel, sau folosește „Export CSV / JSON” pentru a descărca direct curba de intensitate I(x).
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-[#55665E]">
                    <th className="py-2 pr-3 font-medium">Ora</th>
                    <th className="py-2 pr-3 font-medium">Radiație</th>
                    <th className="py-2 pr-3 font-medium">a (mm)</th>
                    <th className="py-2 pr-3 font-medium">D (m)</th>
                    <th className="py-2 pr-3 font-medium">n</th>
                    <th className="py-2 pr-3 font-medium">i (mm)</th>
                    <th className="py-2 pr-3 font-medium">xₚ (mm)</th>
                    <th className="py-2 pr-3 font-medium">I / Iₘₐₓ</th>
                    <th className="py-2 font-medium">Stare</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF] font-mono-tabular">
                  {snapshots.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 pr-3 text-[#4A5952]">{s.timestamp}</td>
                      <td className="py-2 pr-3 font-sans font-medium text-[#111C18]">{s.wavelengthLabel}</td>
                      <td className="py-2 pr-3">{s.slitDistanceMm.toFixed(2)}</td>
                      <td className="py-2 pr-3">{s.screenDistanceM.toFixed(2)}</td>
                      <td className="py-2 pr-3">{s.mediumIndex.toFixed(2)}</td>
                      <td className="py-2 pr-3 font-semibold text-[#0D3B2E]">{s.fringeSpacingMm.toFixed(3)}</td>
                      <td className="py-2 pr-3">{s.probeXMm.toFixed(2)}</td>
                      <td className="py-2 pr-3">{s.probeIntensityPct.toFixed(1)}%</td>
                      <td className="py-2 font-sans text-[#2A3932]">{s.probeState}</td>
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
