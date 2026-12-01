import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  PlusCircle,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Radio,
  Waves,
  Ear,
} from 'lucide-react';
import { ACOUSTIC_MEDIA, TIMBRE_PRESETS } from '../data/acousticsData';
import { audioEngine } from '../utils/audioEngine';
import { SimulationLogEntry } from '../utils/exportData';
import { TouchControl } from './TouchControl';
import { ReadoutCard } from './ReadoutCard';

export type WaveSubTab = 'oscilatii' | 'armonice' | 'spectru' | 'urechea' | 'ecou';

interface AcousticWaveLabProps {
  subTab: WaveSubTab;
  onSubTabChange: (sub: WaveSubTab) => void;
  presetPayload?: Record<string, number | string> | null;
  soundEnabled: boolean;
  onLogMeasurement: (entry: Omit<SimulationLogEntry, 'id' | 'timestamp'>) => void;
  onJumpToTab: (tab: 'unde' | 'intensitate' | 'aplicatii' | 'practica', sub?: string) => void;
}

type EarPartId = 'externa' | 'timpan' | 'oscioare' | 'cohlee' | 'nerv';

const EAR_PARTS: Record<
  EarPartId,
  { title: string; zone: string; desc: string; tip: string }
> = {
  externa: {
    title: 'Pavilion și conduct auditiv extern',
    zone: 'Urechea externă',
    desc: 'Captează undele sonore din aer și le direcționează prin canalul auditiv către timpan, amplificând ușor frecvențele vocii umane.',
    tip: 'Dopurile de protecție (earplugs) se poziționează în conductul auditiv extern și reduc zgomotul cu 15–30 dB.',
  },
  timpan: {
    title: 'Membrana timpanică (Timpanul)',
    zone: 'Limită ureche externă / medie',
    desc: 'Separată de urechea externă, vibrează sub acțiunea variațiilor de presiune ale undei sonore cu aceeași frecvență ca sunetul recepționat.',
    tip: 'Sunetele extrem de intense (> 130 dB) produc senzație de durere la nivelul timpanului și îi pot provoca leziuni.',
  },
  oscioare: {
    title: 'Ciocănelul, nicovala și scărița',
    zone: 'Urechea medie',
    desc: 'Lanț de trei oscioare care preiau vibrațiile timpanului și le transmit amplificate mecanic către fereastra ovală a urechii interne.',
    tip: 'Trompa lui Eustachio echilibrează presiunea aerului din urechea medie cu presiunea atmosferică.',
  },
  cohlee: {
    title: 'Cohleea (melcul) și receptorii',
    zone: 'Urechea internă',
    desc: 'Conține lichid și celule ciliate sensibile la diferite frecvențe: baza cohleei detectează sunetele înalte, iar vârful pe cele joase.',
    tip: 'Expunerea prelungită la peste 85 dB distruge treptat celulele ciliate; prima afectare apare la frecvențele înalte (copii, fluiere, consoanele S, F, H).',
  },
  nerv: {
    title: 'Nervul auditiv',
    zone: 'Calea nervoasă spre creier',
    desc: 'Conduce impulsurile nervoase generate în urechea internă către cortexul auditiv din creier, unde sunt interpretate ca sunete.',
    tip: 'Leziunile terminațiilor nervoase auditive cauzate de zgomote puternice prelungite sunt ireversibile.',
  },
};

export const AcousticWaveLab: React.FC<AcousticWaveLabProps> = ({
  subTab,
  onSubTabChange,
  presetPayload,
  soundEnabled,
  onLogMeasurement,
  onJumpToTab,
}) => {
  // 1) Pure oscillations state
  const [freq, setFreq] = useState<number>(440);
  const [amp, setAmp] = useState<number>(0.6);
  const [mediumId, setMediumId] = useState<string>('aer');
  const [isPlayingAnim, setIsPlayingAnim] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'experiment' | 'grafice'>('experiment');
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [openExplain, setOpenExplain] = useState<boolean>(false);
  const [openIntro, setOpenIntro] = useState<boolean>(false);

  // 2) Harmonics & Beats state
  const [harmonicMode, setHarmonicMode] = useState<'timbru' | 'batai'>('timbru');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('orga');
  const [harmonics, setHarmonics] = useState<[number, number, number, number, number]>([1.0, 0.55, 0.35, 0.22, 0.12]);
  const [baseFreq, setBaseFreq] = useState<number>(262); // Do4
  const [beatFreq1, setBeatFreq1] = useState<number>(440);
  const [beatFreq2, setBeatFreq2] = useState<number>(444);
  const [isHarmonicAudioPlaying, setIsHarmonicAudioPlaying] = useState<boolean>(false);

  // 3) Spectrum & Ear state
  const [spectrumFreqLog, setSpectrumFreqLog] = useState<number>(Math.log10(1000)); // 10^3 = 1000 Hz
  const [selectedEarPart, setSelectedEarPart] = useState<EarPartId>('timpan');
  const [earDemoDb, setEarDemoDb] = useState<number>(65);

  // 4) Echo & Sonar state
  const [echoMediumId, setEchoMediumId] = useState<string>('aer');
  const [echoDistance, setEchoDistance] = useState<number>(170);
  const [echoPulseActive, setEchoPulseActive] = useState<boolean>(false);
  const [echoProgress, setEchoProgress] = useState<number>(0); // 0 -> 1 (out and back)

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const harmonicCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animPhaseRef = useRef<number>(0);

  // Apply incoming presets from Practical Examples
  useEffect(() => {
    if (!presetPayload) return;
    if (presetPayload.medium && typeof presetPayload.medium === 'string') {
      setEchoMediumId(presetPayload.medium);
      setMediumId(presetPayload.medium);
    }
    if (typeof presetPayload.distance === 'number') {
      setEchoDistance(presetPayload.distance);
    }
    if (presetPayload.mode === 'batai') {
      setHarmonicMode('batai');
      if (typeof presetPayload.f1 === 'number') setBeatFreq1(presetPayload.f1);
      if (typeof presetPayload.f2 === 'number') setBeatFreq2(presetPayload.f2);
    }
  }, [presetPayload]);

  // Stop audio on subTab change or mute
  useEffect(() => {
    audioEngine.stopContinuous();
    setIsAudioPlaying(false);
    setIsHarmonicAudioPlaying(false);
    setEchoPulseActive(false);
  }, [subTab, soundEnabled]);

  useEffect(() => {
    return () => {
      audioEngine.stopContinuous();
    };
  }, []);

  // Update live audio if currently playing when parameters change
  useEffect(() => {
    if (isAudioPlaying && soundEnabled && subTab === 'oscilatii') {
      audioEngine.playPureTone(freq, amp * 0.28);
    }
  }, [freq, amp, isAudioPlaying, soundEnabled, subTab]);

  useEffect(() => {
    if (isHarmonicAudioPlaying && soundEnabled && subTab === 'armonice') {
      if (harmonicMode === 'timbru') {
        audioEngine.playHarmonicTone(baseFreq, harmonics, 0.24);
      } else {
        audioEngine.playBeatTones(beatFreq1, beatFreq2, 0.22);
      }
    }
  }, [baseFreq, harmonics, beatFreq1, beatFreq2, harmonicMode, isHarmonicAudioPlaying, soundEnabled, subTab]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const currentMedium = ACOUSTIC_MEDIA.find((m) => m.id === mediumId) || ACOUSTIC_MEDIA[0];
  const wavelength = currentMedium.speed / freq;
  const periodMs = (1 / freq) * 1000;
  // Illustrative acoustic intensity (with reference displacement amplitude A_m = amp * 1e-6 m)
  const ampMeters = amp * 1e-6;
  const intensityWm2 = 2 * Math.PI * Math.PI * ampMeters * ampMeters * freq * freq * currentMedium.density * currentMedium.speed;
  const levelDb = Math.max(0, 10 * Math.log10(Math.max(intensityWm2, 1e-12) / 1e-12));

  // Animation loop for Pure Wave Canvas
  useEffect(() => {
    if (subTab !== 'oscilatii') return;
    let rafId = 0;
    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (isPlayingAnim) {
        animPhaseRef.current += dt * simSpeed * (2 + freq / 250);
      }

      const canvas = waveCanvasRef.current;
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

            // Grid
            ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,63,49,0.08)';
            ctx.lineWidth = 1;
            for (let gx = 0; gx < w; gx += 40) {
              ctx.beginPath();
              ctx.moveTo(gx, 0);
              ctx.lineTo(gx, h);
              ctx.stroke();
            }
            for (let gy = 0; gy < h; gy += 36) {
              ctx.beginPath();
              ctx.moveTo(0, gy);
              ctx.lineTo(w, gy);
              ctx.stroke();
            }

            const phase = animPhaseRef.current;
            const k = (2 * Math.PI * (freq / 220)) / (w * 0.45);

            if (viewMode === 'experiment') {
              // Top half: Longitudinal air molecules compression/rarefaction
              const bandTop = 18;
              const bandHeight = h * 0.44;
              ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.05)' : 'rgba(15, 63, 49, 0.03)';
              ctx.fillRect(16, bandTop, w - 32, bandHeight);

              // Sound source speaker cone on the left
              const coneOffset = Math.sin(phase) * amp * 7;
              ctx.fillStyle = isDark ? '#34d399' : '#0f3f31';
              ctx.beginPath();
              ctx.moveTo(16, bandTop + bandHeight * 0.25);
              ctx.lineTo(28 + coneOffset, bandTop + bandHeight * 0.12);
              ctx.lineTo(28 + coneOffset, bandTop + bandHeight * 0.88);
              ctx.lineTo(16, bandTop + bandHeight * 0.75);
              ctx.closePath();
              ctx.fill();

              // Air particles
              const cols = 34;
              const rows = 5;
              for (let r = 0; r < rows; r++) {
                const baseY = bandTop + 16 + (r * (bandHeight - 32)) / (rows - 1);
                for (let c = 0; c < cols; c++) {
                  const baseX = 48 + (c * (w - 72)) / (cols - 1);
                  const disp = Math.sin(phase - k * (baseX - 48)) * amp * 11;
                  const compression = Math.cos(phase - k * (baseX - 48));
                  ctx.beginPath();
                  ctx.arc(baseX + disp, baseY, 3.1, 0, Math.PI * 2);
                  ctx.fillStyle =
                    compression > 0.35
                      ? isDark
                        ? '#34d399'
                        : '#0f3f31'
                      : isDark
                        ? '#647d70'
                        : '#7d9286';
                  ctx.fill();
                }
              }

              // Labels for compression & rarefaction
              ctx.font = '13px system-ui, sans-serif';
              ctx.fillStyle = isDark ? '#a7bdb0' : '#4a5d52';
              ctx.fillText('Undă longitudinală (compresiuni și rarefieri ale mediului)', 46, bandTop + 12);

              // Bottom half: Synchronized pressure / displacement graph
              const axisY = h * 0.76;
              ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(20,32,25,0.25)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(42, axisY);
              ctx.lineTo(w - 18, axisY);
              ctx.stroke();

              ctx.beginPath();
              const maxAmpPx = h * 0.18 * amp;
              for (let x = 42; x <= w - 18; x += 2) {
                const y = axisY - Math.sin(phase - k * (x - 42)) * maxAmpPx;
                if (x === 42) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.strokeStyle = isDark ? '#38bdf8' : '#1d6396';
              ctx.lineWidth = 2.5;
              ctx.stroke();

              ctx.fillStyle = isDark ? '#93c5fd' : '#1d6396';
              ctx.fillText('Variația presiunii acustice Δp(x, t)', 46, h * 0.56);
            } else {
              // Grafice și spectru: Full oscilloscope wave + wavelength bracket
              const axisY = h * 0.52;
              ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(20,32,25,0.25)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(24, axisY);
              ctx.lineTo(w - 24, axisY);
              ctx.stroke();

              const maxAmpPx = h * 0.36 * amp;
              ctx.beginPath();
              for (let x = 24; x <= w - 24; x += 2) {
                const y = axisY - Math.sin(phase - k * (x - 24)) * maxAmpPx;
                if (x === 24) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.strokeStyle = isDark ? '#34d399' : '#0f3f31';
              ctx.lineWidth = 2.8;
              ctx.stroke();

              // Wavelength indicator
              const pxLambda = (2 * Math.PI) / k;
              if (pxLambda < w - 80) {
                const startX = 48;
                const endX = startX + pxLambda;
                const bracketY = axisY - maxAmpPx - 14;
                ctx.strokeStyle = isDark ? '#fbbf24' : '#b46914';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(startX, bracketY + 6);
                ctx.lineTo(startX, bracketY);
                ctx.lineTo(endX, bracketY);
                ctx.lineTo(endX, bracketY + 6);
                ctx.stroke();
                ctx.font = '600 13px ui-monospace, monospace';
                ctx.fillStyle = isDark ? '#fbbf24' : '#b46914';
                ctx.fillText(`λ = ${wavelength.toFixed(2)} m`, (startX + endX) / 2 - 36, bracketY - 6);
              }
            }
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [subTab, isPlayingAnim, simSpeed, freq, amp, viewMode, wavelength]);

  // Animation loop for Harmonics & Beats Canvas
  useEffect(() => {
    if (subTab !== 'armonice') return;
    let rafId = 0;
    let t = 0;

    const draw = () => {
      t += 0.04;
      const canvas = harmonicCanvasRef.current;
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

            // Grid
            ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,63,49,0.08)';
            ctx.lineWidth = 1;
            for (let gx = 0; gx < w; gx += 40) {
              ctx.beginPath();
              ctx.moveTo(gx, 0);
              ctx.lineTo(gx, h);
              ctx.stroke();
            }

            if (harmonicMode === 'timbru') {
              const axisY = h * 0.5;
              ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(20,32,25,0.2)';
              ctx.beginPath();
              ctx.moveTo(20, axisY);
              ctx.lineTo(w - 20, axisY);
              ctx.stroke();

              const norm = harmonics.reduce((a, b) => a + b, 0) || 1;
              const maxAmp = h * 0.36;

              // Draw individual weak harmonics first
              harmonics.forEach((ampVal, idx) => {
                if (idx === 0 || ampVal < 0.05) return;
                ctx.beginPath();
                for (let x = 20; x <= w - 20; x += 2) {
                  const theta = ((x - 20) / (w - 40)) * Math.PI * 4 * (idx + 1) - t * (idx + 1) * 0.6;
                  const y = axisY - (ampVal / norm) * maxAmp * Math.sin(theta);
                  if (x === 20) ctx.moveTo(x, y);
                  else ctx.lineTo(x, y);
                }
                ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(100, 116, 139, 0.22)';
                ctx.lineWidth = 1;
                ctx.stroke();
              });

              // Composite waveform
              ctx.beginPath();
              for (let x = 20; x <= w - 20; x += 2) {
                let sum = 0;
                harmonics.forEach((ampVal, idx) => {
                  const theta = ((x - 20) / (w - 40)) * Math.PI * 4 * (idx + 1) - t * (idx + 1) * 0.6;
                  sum += ampVal * Math.sin(theta);
                });
                const y = axisY - (sum / norm) * maxAmp;
                if (x === 20) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.strokeStyle = isDark ? '#34d399' : '#0f3f31';
              ctx.lineWidth = 2.8;
              ctx.stroke();
            } else {
              // Beats visualization: two close waves + beat envelope
              const axisY = h * 0.52;
              ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(20,32,25,0.2)';
              ctx.beginPath();
              ctx.moveTo(20, axisY);
              ctx.lineTo(w - 20, axisY);
              ctx.stroke();

              const maxAmp = h * 0.36;
              const diff = Math.abs(beatFreq2 - beatFreq1);
              const carrierCycles = 26;
              const envelopeCycles = Math.max(0.5, diff * 0.35);

              // Envelope dashed curve
              ctx.beginPath();
              for (let x = 20; x <= w - 20; x += 3) {
                const u = (x - 20) / (w - 40);
                const env = Math.abs(Math.cos(Math.PI * envelopeCycles * u - t * 0.35));
                const y = axisY - env * maxAmp;
                if (x === 20) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.setLineDash([5, 4]);
              ctx.strokeStyle = isDark ? '#fbbf24' : '#b46914';
              ctx.lineWidth = 1.6;
              ctx.stroke();
              ctx.setLineDash([]);

              // Resulting interfered wave
              ctx.beginPath();
              for (let x = 20; x <= w - 20; x += 1.5) {
                const u = (x - 20) / (w - 40);
                const y1 = Math.sin(2 * Math.PI * carrierCycles * u - t);
                const y2 = Math.sin(2 * Math.PI * (carrierCycles + envelopeCycles * 2) * u - t * 1.03);
                const y = axisY - ((y1 + y2) / 2) * maxAmp;
                if (x === 20) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.strokeStyle = isDark ? '#38bdf8' : '#1d6396';
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [subTab, harmonicMode, harmonics, beatFreq1, beatFreq2]);

  // Echo animation loop
  const echoMedium = ACOUSTIC_MEDIA.find((m) => m.id === echoMediumId) || ACOUSTIC_MEDIA[0];
  const echoTimeSec = (2 * echoDistance) / echoMedium.speed;

  useEffect(() => {
    if (subTab !== 'ecou' || !echoPulseActive) return;
    let rafId = 0;
    const visualDurationMs = Math.max(900, Math.min(2600, echoTimeSec * 900));
    const start = performance.now();

    const step = (now: number) => {
      const p = (now - start) / visualDurationMs;
      if (p >= 1) {
        setEchoProgress(1);
        setEchoPulseActive(false);
        return;
      }
      setEchoProgress(p);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [echoPulseActive, echoTimeSec, subTab]);

  const handleToggleAudio = () => {
    if (!soundEnabled) {
      showToast('Activează sunetul din bara de sus pentru a asculta.');
      return;
    }
    if (isAudioPlaying) {
      audioEngine.stopContinuous();
      setIsAudioPlaying(false);
    } else {
      audioEngine.playPureTone(freq, amp * 0.28);
      setIsAudioPlaying(true);
    }
  };

  const handleToggleHarmonicAudio = () => {
    if (!soundEnabled) {
      showToast('Activează sunetul din bara de sus pentru a asculta.');
      return;
    }
    if (isHarmonicAudioPlaying) {
      audioEngine.stopContinuous();
      setIsHarmonicAudioPlaying(false);
    } else {
      if (harmonicMode === 'timbru') {
        audioEngine.playHarmonicTone(baseFreq, harmonics, 0.24);
      } else {
        audioEngine.playBeatTones(beatFreq1, beatFreq2, 0.22);
      }
      setIsHarmonicAudioPlaying(true);
    }
  };

  const handleTriggerEcho = () => {
    setEchoProgress(0);
    setEchoPulseActive(true);
    if (soundEnabled) {
      const audioDelay = Math.max(0.15, Math.min(2.0, echoTimeSec * 0.55));
      audioEngine.playEchoPing(audioDelay, 0.5);
    }
  };

  const spectrumFreq = Math.round(Math.pow(10, spectrumFreqLog));
  const spectrumCategory =
    spectrumFreq < 16
      ? { name: 'Infrasunete', color: 'text-amber-700 dark:text-amber-400', detail: 'Sub 16 Hz — vibrații de joasă frecvență (seisme, furtuni, valuri oceanice).' }
      : spectrumFreq <= 20000
        ? { name: 'Sunete audibile', color: 'text-[#0f3f31] dark:text-emerald-400', detail: '16 Hz – 20 kHz — percepute de urechea umană (sensibilitate maximă la 2–3 kHz).' }
        : { name: 'Ultrasunete', color: 'text-sky-700 dark:text-sky-400', detail: 'Peste 20 kHz — fascicule direcționate, energie mare (ecografie, sonar, cavitație).' };

  return (
    <div className="space-y-4">
      {/* Toast notification */}
      {toastMsg && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 z-50 px-4 py-2.5 rounded-xl bg-[#0f3f31] text-white text-xs font-medium shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Sub-tabs bar (matching screenshot's inner rounded white strip) */}
      <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-1.5 flex items-center gap-1.5 flex-wrap acoustics-tabs">
        {[
          { id: 'oscilatii', label: 'Oscilații și unde pure' },
          { id: 'armonice', label: 'Armonice, timbru și bătăi' },
          { id: 'spectru', label: 'Spectrul acustic' },
          { id: 'urechea', label: 'Urechea umană' },
          { id: 'ecou', label: 'Ecou și sonar' },
        ].map((item) => {
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={subTab === item.id}
              onClick={() => onSubTabChange(item.id as WaveSubTab)}
              className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border border-[#0f3f31]/40 bg-[#eef5f0] text-[#0f3f31] dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'text-[#4c5e53] dark:text-[#9eb0a5] hover:bg-[#f4f7f4] dark:hover:bg-[#1b2922]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: OSCILAȚII ȘI UNDE PURE */}
      {subTab === 'oscilatii' && (
        <div className="space-y-4">
          <div className="acoustics-panel-heading flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-[#142019] dark:text-white">
                Propagarea undei sonore
              </h2>
              <span className="font-mono text-xs text-[#475a50] dark:text-[#c4d2c8]">
                v = λ · ν · I = 2π²·A²·ν²·ρ·v
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-5">
            {/* Toolbar matching screenshot */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-[#dce3db] dark:border-[#283930] p-1 bg-[#f6f8f5] dark:bg-[#101814]">
                  <button
                    type="button"
                    onClick={() => setViewMode('experiment')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      viewMode === 'experiment'
                        ? 'bg-white dark:bg-[#1c2b24] text-[#0f3f31] dark:text-emerald-300 shadow-xs'
                        : 'text-[#5b6c62] dark:text-[#96a89e]'
                    }`}
                  >
                    Experiment
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grafice')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      viewMode === 'grafice'
                        ? 'bg-white dark:bg-[#1c2b24] text-[#0f3f31] dark:text-emerald-300 shadow-xs'
                        : 'text-[#5b6c62] dark:text-[#96a89e]'
                    }`}
                  >
                    Grafice și lungime λ
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPlayingAnim((p) => !p)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0f3f31] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#155240] active:scale-[0.98] transition-all"
                >
                  {isPlayingAnim ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isPlayingAnim ? 'Pauză' : 'Start'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFreq(440);
                    setAmp(0.6);
                    setMediumId('aer');
                    setSimSpeed(1);
                    animPhaseRef.current = 0;
                  }}
                  aria-label="Resetează parametrii"
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-[#dce3db] dark:border-[#283930] text-[#3a4b41] dark:text-[#c7d6cd] hover:bg-[#f2f6f2] dark:hover:bg-[#1b2922]"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <select
                  value={simSpeed}
                  onChange={(e) => setSimSpeed(parseFloat(e.target.value))}
                  aria-label="Viteză animație"
                  className="min-h-[42px] px-3 rounded-xl border border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] text-xs font-mono font-medium text-[#1e3026] dark:text-[#dbe7e0]"
                >
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    isAudioPlaying
                      ? 'border-[#0f3f31] bg-[#e6f0ea] text-[#0f3f31] dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] text-[#22342a] dark:text-[#d7e5dc] hover:bg-[#f1f5f0]'
                  }`}
                >
                  {isAudioPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{isAudioPlaying ? 'Oprește tonul' : 'Ascultă tonul'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onLogMeasurement({
                      experiment: 'Undă sonoră',
                      summary: `Sunet ${freq} Hz în ${currentMedium.name}`,
                      parameters: {
                        Frecvență_Hz: freq,
                        Mediu: currentMedium.name,
                        Viteză_m_s: currentMedium.speed,
                        Lungime_undă_m: Number(wavelength.toFixed(4)),
                        Nivel_estimat_dB: Number(levelDb.toFixed(1)),
                      },
                    });
                    showToast('Măsurătoare salvată în jurnalul de date!');
                  }}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#0f3f31]/30 dark:border-emerald-500/40 bg-[#f4f8f5] dark:bg-[#182620] text-[#0f3f31] dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#e8f0ea]"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Înregistrează</span>
                </button>
              </div>
            </div>

            {/* 2-Column Workspace */}
            <div className="acoustics-workspace grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Stage: Readouts + Canvas + Formula */}
              <div className="acoustics-scene lg:col-span-8 space-y-3.5">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <ReadoutCard label="frecvența ν" value={`${freq} Hz`} accent="emerald" />
                  <ReadoutCard label="perioada T" value={`${periodMs.toFixed(2)} ms`} accent="blue" />
                  <ReadoutCard label="viteza v" value={`${currentMedium.speed} m/s`} accent="amber" />
                  <ReadoutCard label="lungimea λ" value={`${wavelength.toFixed(2)} m`} accent="slate" />
                  <ReadoutCard label="nivel L (est.)" value={`${levelDb.toFixed(1)} dB`} accent="rose" />
                </div>

                <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-[#fafbf9] dark:bg-[#0e1612] overflow-hidden">
                  <canvas
                    role="img"
                    aria-label="Animația undei sonore"
                    ref={waveCanvasRef}
                    className="acoustics-wave-canvas w-full h-[260px] sm:h-[300px] block"
                  />
                </div>

                <div className="rounded-xl border border-dashed border-[#ced8ce] dark:border-[#2a3c32] bg-[#f8faf7] dark:bg-[#111b16] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-[#55675c] dark:text-[#96a89e]">
                    ECUAȚIA UNDEI ARMONICE:{' '}
                    <span className="font-mono text-sm text-[#142019] dark:text-white ml-1.5">
                      y(x, t) = {amp.toFixed(2)} · sin(2π · {freq}·t − {(2 * Math.PI / wavelength).toFixed(2)}·x)
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#eef5f0] dark:bg-emerald-950/30 border border-[#d4e4d9] dark:border-emerald-900/50 px-4 py-3 text-xs sm:text-sm text-[#1f3b2e] dark:text-[#cde3d5] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>Observație:</strong> În {currentMedium.name}, un sunet pur de{' '}
                    <strong className="font-mono">{freq} Hz</strong> are lungimea de undă{' '}
                    <strong className="font-mono">{wavelength.toFixed(2)} m</strong>.{' '}
                    {freq < 300
                      ? 'Frecvență joasă (sunet grav).'
                      : freq > 1000
                        ? 'Frecvență ridicată (sunet înalt / acut).'
                        : 'Frecvență medie, în zona de maximă claritate a vocii umane.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSubTabChange('armonice')}
                    className="inline-flex items-center gap-1 font-semibold text-[#0f3f31] dark:text-emerald-300 underline underline-offset-4 hover:opacity-80"
                  >
                    <span>Compară cu sunete compuse</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Control Deck */}
              <div className="acoustics-controls lg:col-span-4 space-y-4 rounded-xl border border-[#e2e8e1] dark:border-[#24332b] bg-[#fafbf9] dark:bg-[#111a16] p-4">
                <div>
                  <div className="text-xs font-semibold text-[#55675c] dark:text-[#96a89e] mb-2">
                    Cazuri rapide
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { label: 'La4 (440 Hz)', f: 440, m: 'aer' },
                      { label: 'Bas (110 Hz)', f: 110, m: 'aer' },
                      { label: 'Acut (1760 Hz)', f: 1760, m: 'aer' },
                      { label: 'Undă în apă', f: 600, m: 'apa' },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setFreq(preset.f);
                          setMediumId(preset.m);
                        }}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] text-xs font-medium text-[#22342a] dark:text-[#d7e5dc] hover:bg-[#eef5f0] dark:hover:bg-[#1f2e27] transition-colors text-left truncate"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#e2e8e1] dark:border-[#24332b] pt-4 space-y-4">
                  <TouchControl
                    label="frecvența"
                    symbol="ν"
                    unit="Hz"
                    value={freq}
                    min={80}
                    max={2000}
                    step={10}
                    onChange={setFreq}
                  />

                  <TouchControl
                    label="amplitudinea relativă"
                    symbol="A"
                    value={amp}
                    min={0.1}
                    max={1}
                    step={0.05}
                    decimals={2}
                    onChange={setAmp}
                  />

                  <div className="space-y-2">
                    <label className="block text-sm text-[#3e4e44] dark:text-[#b4c4ba]">
                      Mediul elastic de propagare
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ACOUSTIC_MEDIA.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMediumId(m.id)}
                          className={`min-h-[42px] px-3 py-1.5 rounded-lg border text-xs font-medium text-left transition-colors ${
                            mediumId === m.id
                              ? 'border-[#0f3f31] bg-[#0f3f31] text-white dark:border-emerald-500 dark:bg-emerald-700'
                              : 'border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] text-[#2c3c33] dark:text-[#cfe0d6]'
                          }`}
                        >
                          <div>{m.name}</div>
                          <div className="font-mono text-[11px]">{m.speed} m/s</div>
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[#5c6d63] dark:text-[#92a59a]">
                      {currentMedium.description}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Collapsible Explanations matching screenshot bottom accordions */}
          <div className="acoustics-theory grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenExplain((v) => !v)}
                className="w-full min-h-[48px] px-4 py-3 flex items-center gap-2 text-sm font-semibold text-[#1f3b2e] dark:text-emerald-300 hover:bg-[#f7faf7] dark:hover:bg-[#192620] text-left"
              >
                {openExplain ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                <span>Explicații și formule fundamentale</span>
              </button>
              {openExplain && (
                <div className="px-5 pb-4 pt-1 text-sm text-[#2c3c33] dark:text-[#d0ddd5] space-y-2 border-t border-[#eef2ed] dark:border-[#202d26]">
                  <p>
                    <strong>Sunetul</strong> este o undă mecanică longitudinală care se propagă printr-un mediu elastic (solid, lichid sau gazos) și produce senzații auditive în intervalul <span className="font-mono">16 Hz – 20 kHz</span>.
                  </p>
                  <p>
                    <strong>Relația fundamentală:</strong> <span className="font-mono">v = λ · ν</span>, unde <span className="font-mono">v</span> depinde exclusiv de proprietățile elastice și densitatea mediului.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onJumpToTab('intensitate', 'decibeli')}
                      className="text-xs font-semibold text-[#0f3f31] dark:text-emerald-400 underline underline-offset-4"
                    >
                      Calculează intensitatea I și nivelul în dB →
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToTab('practica', 'exemple')}
                      className="text-xs font-semibold text-[#0f3f31] dark:text-emerald-400 underline underline-offset-4"
                    >
                      Vezi exemple practice rezolvate →
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIntro((v) => !v)}
                className="w-full min-h-[48px] px-4 py-3 flex items-center gap-2 text-sm font-semibold text-[#1f3b2e] dark:text-emerald-300 hover:bg-[#f7faf7] dark:hover:bg-[#192620] text-left"
              >
                {openIntro ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                <span>Sunete muzicale vs. zgomote</span>
              </button>
              {openIntro && (
                <div className="px-5 pb-4 pt-1 text-sm text-[#2c3c33] dark:text-[#d0ddd5] space-y-2 border-t border-[#eef2ed] dark:border-[#202d26]">
                  <p>
                    Atunci când în sursa sonoră se formează <strong>unde staționare</strong>, oscilațiile emise sunt periodice și poartă numele de <strong>sunete muzicale</strong>. Dacă nu se formează unde staționare, oscilațiile sunt aperiodice și produc <strong>zgomote</strong>.
                  </p>
                  <p>
                    Un <strong>sunet fundamental (pur)</strong> are o singură frecvență, în timp ce un <strong>sunet compus</strong> rezultă din suprapunerea sunetului fundamental cu armonicele sale (multipli întregi ai frecvenței fundamentale).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ARMONICE, TIMBRU ȘI BĂTĂI */}
      {subTab === 'armonice' && (
        <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[#dce3db] dark:border-[#283930] p-1 bg-[#f6f8f5] dark:bg-[#101814]">
              <button
                type="button"
                onClick={() => setHarmonicMode('timbru')}
                className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  harmonicMode === 'timbru'
                    ? 'bg-white dark:bg-[#1c2b24] text-[#0f3f31] dark:text-emerald-300 shadow-xs'
                    : 'text-[#5b6c62] dark:text-[#96a89e]'
                }`}
              >
                Armonice și timbru
              </button>
              <button
                type="button"
                onClick={() => setHarmonicMode('batai')}
                className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  harmonicMode === 'batai'
                    ? 'bg-white dark:bg-[#1c2b24] text-[#0f3f31] dark:text-emerald-300 shadow-xs'
                    : 'text-[#5b6c62] dark:text-[#96a89e]'
                }`}
              >
                Interferență și bătăi
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleHarmonicAudio}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  isHarmonicAudioPlaying
                    ? 'bg-[#b8323c] text-white'
                    : 'bg-[#0f3f31] text-white hover:bg-[#155240]'
                }`}
              >
                {isHarmonicAudioPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>
                  {isHarmonicAudioPlaying
                    ? 'Oprește sunetul'
                    : harmonicMode === 'timbru'
                      ? 'Ascultă timbrul'
                      : 'Ascultă bătăile'}
                </span>
              </button>

              {harmonicMode === 'batai' && (
                <button
                  type="button"
                  onClick={() => {
                    onLogMeasurement({
                      experiment: 'Bătăi acustice',
                      summary: `Interferență ${beatFreq1} Hz + ${beatFreq2} Hz`,
                      parameters: {
                        Frecvență_1_Hz: beatFreq1,
                        Frecvență_2_Hz: beatFreq2,
                        Frecvență_bătăi_Hz: Math.abs(beatFreq2 - beatFreq1),
                        Perioadă_bătăi_s:
                          Math.abs(beatFreq2 - beatFreq1) > 0
                            ? Number((1 / Math.abs(beatFreq2 - beatFreq1)).toFixed(3))
                            : '∞',
                      },
                    });
                    showToast('Datele despre bătăi au fost salvate!');
                  }}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#dce3db] dark:border-[#283930] text-xs font-semibold text-[#0f3f31] dark:text-emerald-300 inline-flex items-center gap-1.5 hover:bg-[#eef5f0]"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Înregistrează</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                {harmonicMode === 'timbru' ? (
                  <>
                    <ReadoutCard label="fundamentală ν₁" value={`${baseFreq} Hz`} accent="emerald" />
                    <ReadoutCard label="armonică 2 (2ν₁)" value={`${baseFreq * 2} Hz`} accent="blue" />
                    <ReadoutCard label="armonică 3 (3ν₁)" value={`${baseFreq * 3} Hz`} accent="amber" />
                  </>
                ) : (
                  <>
                    <ReadoutCard label="sursa 1 (ν₁)" value={`${beatFreq1} Hz`} accent="emerald" />
                    <ReadoutCard label="sursa 2 (ν₂)" value={`${beatFreq2} Hz`} accent="blue" />
                    <ReadoutCard
                      label="bătăi |ν₂ − ν₁|"
                      value={`${Math.abs(beatFreq2 - beatFreq1)} Hz`}
                      accent="amber"
                    />
                  </>
                )}
              </div>

              <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-[#fafbf9] dark:bg-[#0e1612] overflow-hidden">
                <canvas role="img" aria-label="Graficul armonicelor sau al bătăilor" ref={harmonicCanvasRef} className="w-full h-[250px] block" />
              </div>

              <p className="text-xs sm:text-sm text-[#4a5d52] dark:text-[#a6b8ad] bg-[#f5f7f3] dark:bg-[#18241e] p-3.5 rounded-xl">
                {harmonicMode === 'timbru'
                  ? TIMBRE_PRESETS.find((p) => p.id === selectedPresetId)?.note ||
                    'Modifică intensitatea relativă a armonicelor pentru a observa cum se schimbă forma undei compuse și timbrul perceput.'
                  : `Două diapazoane cu frecvențe apropiate (${beatFreq1} Hz și ${beatFreq2} Hz) produc interferență constructivă și distructivă alternantă: percepem ${Math.abs(beatFreq2 - beatFreq1)} pulsații de tărie pe secundă.`}
              </p>
            </div>

            <div className="acoustics-harmonic-controls lg:col-span-5 rounded-xl border border-[#e2e8e1] dark:border-[#24332b] bg-[#fafbf9] dark:bg-[#111a16] p-4 space-y-4">
              {harmonicMode === 'timbru' ? (
                <>
                  <div>
                    <div className="text-xs font-semibold text-[#55675c] dark:text-[#96a89e] mb-2">
                      Instrument / profil spectral
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {TIMBRE_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setSelectedPresetId(preset.id);
                            setHarmonics([...preset.harmonics]);
                          }}
                          className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium text-left transition-colors ${
                            selectedPresetId === preset.id
                              ? 'border-[#0f3f31] bg-[#0f3f31] text-white dark:border-emerald-500 dark:bg-emerald-700'
                              : 'border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] text-[#22342a] dark:text-[#d7e5dc]'
                          }`}
                        >
                          {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <TouchControl
                    label="frecvența fundamentală"
                    symbol="ν₁"
                    unit="Hz"
                    value={baseFreq}
                    min={130}
                    max={660}
                    step={2}
                    onChange={setBaseFreq}
                  />

                  <div className="space-y-2.5 pt-2 border-t border-[#e2e8e1] dark:border-[#24332b]">
                    <div className="text-xs font-semibold text-[#55675c] dark:text-[#96a89e]">
                      Amplitudinea armonicelor (H₁ – H₅)
                    </div>
                    {harmonics.map((val, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <span className="font-mono text-xs w-12 text-[#3e4e44] dark:text-[#b4c4ba]">
                          H{idx + 1} ({idx + 1}ν)
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={val}
                          onChange={(e) => {
                            const next = [...harmonics] as [number, number, number, number, number];
                            next[idx] = parseFloat(e.target.value);
                            setHarmonics(next);
                            setSelectedPresetId('custom');
                          }}
                          className="praxis-range-stepper praxis-slider flex-1"
                        />
                        <span className="font-mono text-xs tabular-nums w-10 text-right">
                          {Math.round(val * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="text-sm font-semibold text-[#142019] dark:text-white">
                    Reglaj diapazoane (interferență)
                  </div>
                  <TouchControl
                    label="Frecvența sursei 1"
                    symbol="ν₁"
                    unit="Hz"
                    value={beatFreq1}
                    min={220}
                    max={600}
                    step={1}
                    onChange={setBeatFreq1}
                  />
                  <TouchControl
                    label="Frecvența sursei 2"
                    symbol="ν₂"
                    unit="Hz"
                    value={beatFreq2}
                    min={220}
                    max={600}
                    step={1}
                    onChange={setBeatFreq2}
                  />
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBeatFreq1(440);
                        setBeatFreq2(442);
                      }}
                      className="min-h-[40px] px-3 rounded-lg border border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] text-xs font-medium"
                    >
                      Bătăi lente (2 Hz)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBeatFreq1(440);
                        setBeatFreq2(448);
                      }}
                      className="min-h-[40px] px-3 rounded-lg border border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] text-xs font-medium"
                    >
                      Bătăi rapide (8 Hz)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SPECTRUL ACUSTIC ȘI URECHEA UMANĂ */}
      {subTab === 'spectru' && (
        <div className="space-y-4">
          {/* Spectrum explorer */}
          <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Waves className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400" />
                <h2 className="text-base sm:text-lg font-semibold text-[#142019] dark:text-white">
                  Spectrul undelor elastice (1 Hz – 100 kHz)
                </h2>
              </div>
              <span className={`text-sm font-semibold ${spectrumCategory.color}`}>
                {spectrumCategory.name} · {spectrumFreq >= 1000 ? `${(spectrumFreq / 1000).toFixed(2)} kHz` : `${spectrumFreq} Hz`}
              </span>
            </div>

            {/* Visual spectrum bar */}
            <div className="space-y-2">
              <div className="h-5 rounded-full overflow-hidden flex border border-[#dce3db] dark:border-[#283930] text-[10px] font-semibold">
                <div className="w-[24%] bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 flex items-center justify-center">
                  Infrasunete (&lt;16 Hz)
                </div>
                <div className="w-[56%] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-300 flex items-center justify-center border-x border-[#dce3db] dark:border-[#283930]">
                  Domeniul audibil (16 Hz – 20 kHz)
                </div>
                <div className="w-[20%] bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-300 flex items-center justify-center">
                  Ultrasunete (&gt;20 kHz)
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={5}
                step={0.02}
                value={spectrumFreqLog}
                onChange={(e) => setSpectrumFreqLog(parseFloat(e.target.value))}
                aria-label="Frecvență spectru logaritmic"
                className="praxis-range-stepper praxis-slider w-full"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#55675c] dark:text-[#96a89e]">
                <span>{spectrumCategory.detail}</span>
                <span className="font-mono">
                  λ în aer ≈ {(343 / spectrumFreq).toFixed(3)} m
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Valuri oceanice (8 Hz)', log: Math.log10(8) },
                { label: 'Orga gravă (20 Hz)', log: Math.log10(20) },
                { label: 'Voce umană (1000 Hz)', log: Math.log10(1000) },
                { label: 'Sensibilitate maximă (2500 Hz)', log: Math.log10(2500) },
                { label: 'Fluier câini (20 kHz)', log: Math.log10(20000) },
                { label: 'Ultrasunet medical (80 kHz)', log: Math.log10(80000) },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => setSpectrumFreqLog(b.log)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#dce3db] dark:border-[#283930] bg-[#f8faf7] dark:bg-[#17221d] text-xs font-medium hover:bg-[#eef5f0] dark:hover:bg-[#1f2e27]"
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

        </div>
      )}

      {subTab === 'urechea' && (
        <div>
          <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Ear className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400" />
                <h2 className="text-base sm:text-lg font-semibold text-[#142019] dark:text-white">
                  Diagramă interactivă: Urechea umană și mecanismul auzului
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onJumpToTab('intensitate', 'protectie')}
                className="text-xs font-semibold text-[#0f3f31] dark:text-emerald-300 underline underline-offset-4"
              >
                Vezi ghidul de protecție a auzului →
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-7 rounded-xl border border-[#e2e8e1] dark:border-[#24332b] bg-[#f8faf7] dark:bg-[#0e1612] p-3">
                <svg viewBox="0 0 640 300" className="w-full h-auto select-none">
                  {/* Sound waves entering */}
                  {[0, 1, 2].map((i) => (
                    <path
                      key={i}
                      d={`M ${30 + i * 18} 115 Q ${42 + i * 18} 150 ${30 + i * 18} 185`}
                      fill="none"
                      stroke={earDemoDb >= 85 ? '#dc2626' : '#0f3f31'}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      opacity={0.75}
                    >
                      <animateTransform
                        attributeName="transform"
                        type="translate"
                        values="0,0; 12,0; 0,0"
                        dur={`${Math.max(0.35, 1.4 - earDemoDb / 130)}s`}
                        repeatCount="indefinite"
                      />
                    </path>
                  ))}

                  {/* Outer ear & canal */}
                  <g
                    onClick={() => setSelectedEarPart('externa')}
                    className="cursor-pointer"
                  >
                    <path
                      d="M 110 70 C 70 70, 62 140, 82 195 C 95 230, 130 232, 135 190 C 138 175, 140 165, 255 162 L 255 136 C 140 134, 136 115, 132 95 C 128 76, 122 70, 110 70 Z"
                      fill={selectedEarPart === 'externa' ? '#bbf7d0' : '#e6ede8'}
                      stroke="#0f3f31"
                      strokeWidth={selectedEarPart === 'externa' ? '3' : '1.8'}
                    />
                    <text x="95" y="255" fontSize="12" fontWeight="600" fill="currentColor">
                      1. Ureche externă
                    </text>
                  </g>

                  {/* Eardrum (Timpan) */}
                  <g onClick={() => setSelectedEarPart('timpan')} className="cursor-pointer">
                    <ellipse
                      cx="260"
                      cy="149"
                      rx="6"
                      ry="24"
                      fill={selectedEarPart === 'timpan' ? '#fbbf24' : '#f59e0b'}
                      stroke="#78350f"
                      strokeWidth="2"
                    >
                      <animateTransform
                        attributeName="transform"
                        type="translate"
                        values="-2,0; 2,0; -2,0"
                        dur="0.22s"
                        repeatCount="indefinite"
                      />
                    </ellipse>
                    <text x="225" y="205" fontSize="12" fontWeight="600" fill="currentColor">
                      2. Timpan
                    </text>
                  </g>

                  {/* Ossicles (Ciocănel, nicovală, scăriță) */}
                  <g onClick={() => setSelectedEarPart('oscioare')} className="cursor-pointer">
                    <rect
                      x="266"
                      y="108"
                      width="105"
                      height="85"
                      rx="14"
                      fill={selectedEarPart === 'oscioare' ? '#dbeafe' : '#f1f5f9'}
                      stroke="#1d6396"
                      strokeWidth={selectedEarPart === 'oscioare' ? '2.5' : '1.2'}
                      opacity="0.8"
                    />
                    {/* Hammer, anvil, stirrup stylized chain */}
                    <path
                      d="M 268 148 L 298 130 L 330 146 L 362 146"
                      fill="none"
                      stroke="#1e3a8a"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <animateTransform
                        attributeName="transform"
                        type="translate"
                        values="-1.5,0; 1.5,0; -1.5,0"
                        dur="0.22s"
                        repeatCount="indefinite"
                      />
                    </path>
                    <text x="266" y="96" fontSize="12" fontWeight="600" fill="currentColor">
                      3. Oscioare (ureche medie)
                    </text>
                  </g>

                  {/* Cochlea */}
                  <g onClick={() => setSelectedEarPart('cohlee')} className="cursor-pointer">
                    <path
                      d="M 380 148 C 380 105, 445 100, 455 142 C 462 175, 420 198, 398 176 C 382 160, 398 134, 420 138 C 434 141, 434 162, 418 162"
                      fill={selectedEarPart === 'cohlee' ? '#fde68a' : '#e0f2fe'}
                      stroke="#0369a1"
                      strokeWidth={selectedEarPart === 'cohlee' ? '4' : '2.5'}
                      strokeLinecap="round"
                    />
                    <text x="385" y="218" fontSize="12" fontWeight="600" fill="currentColor">
                      4. Cohlee (ureche internă)
                    </text>
                  </g>

                  {/* Auditory nerve */}
                  <g onClick={() => setSelectedEarPart('nerv')} className="cursor-pointer">
                    <path
                      d="M 455 142 Q 520 138 595 122"
                      fill="none"
                      stroke={selectedEarPart === 'nerv' ? '#dc2626' : '#0f3f31'}
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <text x="488" y="108" fontSize="12" fontWeight="600" fill="currentColor">
                      5. Nerv auditiv
                    </text>
                  </g>
                </svg>
                <div className="text-[11px] text-[#5c6d63] dark:text-[#96a89e] text-center mt-1">
                  Apasă pe oricare componentă din diagramă pentru a explora rolul ei fiziologic.
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(EAR_PARTS) as EarPartId[]).map((id, i) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedEarPart(id)}
                      className={`min-h-[38px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors ${
                        selectedEarPart === id
                          ? 'border-[#0f3f31] bg-[#0f3f31] text-white dark:border-emerald-500 dark:bg-emerald-700'
                          : 'border-[#dce3db] dark:border-[#283930] bg-[#f8faf7] dark:bg-[#17221d]'
                      }`}
                    >
                      {i + 1}. {EAR_PARTS[id].title.split(' ')[0]}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-[#f8faf7] dark:bg-[#111a16] p-4 space-y-2">
                  <div className="text-xs font-semibold text-[#0f3f31] dark:text-emerald-400">
                    {EAR_PARTS[selectedEarPart].zone}
                  </div>
                  <h3 className="text-base font-bold text-[#142019] dark:text-white">
                    {EAR_PARTS[selectedEarPart].title}
                  </h3>
                  <p className="text-sm text-[#314238] dark:text-[#c7d6cd] leading-relaxed">
                    {EAR_PARTS[selectedEarPart].desc}
                  </p>
                  <div className="pt-2 border-t border-[#e2e8e1] dark:border-[#24332b] text-xs text-[#4a5d52] dark:text-[#9fb3a7]">
                    <strong>Protecție:</strong> {EAR_PARTS[selectedEarPart].tip}
                  </div>
                </div>

                <TouchControl
                  label="Nivel sonor simulat la timpan"
                  symbol="L"
                  unit="dB"
                  value={earDemoDb}
                  min={20}
                  max={135}
                  step={5}
                  onChange={setEarDemoDb}
                />
                <div
                  className={`text-xs font-medium px-3 py-2 rounded-lg ${
                    earDemoDb >= 130
                      ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                      : earDemoDb >= 85
                        ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                  }`}
                >
                  {earDemoDb >= 130
                    ? 'Atenție: Pragul senzației de durere (~130 dB) — risc imediat!'
                    : earDemoDb >= 85
                      ? 'Peste 85 dB: Zgomot periculos la expunere prelungită — necesită căști.'
                      : 'Nivel sub pragul ilustrativ din simulator.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: ECOU ȘI SONAR */}
      {subTab === 'ecou' && (
        <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#142019] dark:text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400" />
                Reflexie, ecou și măsurare prin sonar
              </h2>
              <p className="text-xs text-[#5c6d63] dark:text-[#96a89e] mt-0.5">
                Distanța până la obstacol: d = (v · Δt) / 2
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTriggerEcho}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0f3f31] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#155240]"
              >
                <Play className="w-4 h-4" />
                <span>Emite impuls sonor</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onLogMeasurement({
                    experiment: 'Ecou și sonar',
                    summary: `Reflexie la d = ${echoDistance} m în ${echoMedium.name}`,
                    parameters: {
                      Mediu: echoMedium.name,
                      Viteză_m_s: echoMedium.speed,
                      Distanță_m: echoDistance,
                      Timp_ecou_s: Number(echoTimeSec.toFixed(3)),
                    },
                  });
                  showToast('Măsurătoarea de ecou a fost salvată!');
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#dce3db] dark:border-[#283930] text-xs font-semibold text-[#0f3f31] dark:text-emerald-300 inline-flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Înregistrează</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                <ReadoutCard label="distanța d" value={`${echoDistance} m`} accent="emerald" />
                <ReadoutCard label="viteza v" value={`${echoMedium.speed} m/s`} accent="blue" />
                <ReadoutCard label="timp ecou Δt" value={`${echoTimeSec.toFixed(3)} s`} accent="amber" />
              </div>

              {/* Animated SVG Echo Stage */}
              <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-[#f8faf7] dark:bg-[#0e1612] p-4">
                <svg viewBox="0 0 600 200" className="w-full h-auto">
                  {/* Ground/Water background */}
                  <rect
                    x="0"
                    y="0"
                    width="600"
                    height="200"
                    rx="10"
                    fill={echoMediumId === 'apa' ? '#e0f2fe' : '#f1f5ef'}
                    opacity="0.45"
                  />

                  {/* Emitter */}
                  <g transform="translate(54, 100)">
                    <circle r="22" fill="#0f3f31" />
                    <text x="0" y="5" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                      {echoMediumId === 'apa' ? 'SONAR' : 'SURSĂ'}
                    </text>
                  </g>

                  {/* Reflector Wall / Seabed */}
                  <rect x="525" y="20" width="34" height="160" rx="6" fill="#475569" />
                  <text
                    x="542"
                    y="100"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="11"
                    fontWeight="600"
                    transform="rotate(-90 542 100)"
                  >
                    {echoMediumId === 'apa' ? 'FUNDUL MĂRII' : 'PERETE'}
                  </text>

                  {/* Distance line */}
                  <line x1="78" y1="168" x2="522" y2="168" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 4" />
                  <text x="300" y="186" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Mono" fill="#334155">
                    d = {echoDistance} m (drum dus-întors = {2 * echoDistance} m)
                  </text>

                  {/* Moving acoustic wavefront */}
                  {echoPulseActive && (
                    <>
                      {echoProgress <= 0.5 ? (
                        // Outgoing pulse
                        <path
                          d={`M ${80 + (echoProgress * 2) * 440} 60 Q ${96 + (echoProgress * 2) * 440} 100 ${80 + (echoProgress * 2) * 440} 140`}
                          fill="none"
                          stroke="#0f3f31"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                      ) : (
                        // Reflected echo pulse
                        <path
                          d={`M ${520 - ((echoProgress - 0.5) * 2) * 440} 60 Q ${504 - ((echoProgress - 0.5) * 2) * 440} 100 ${520 - ((echoProgress - 0.5) * 2) * 440} 140`}
                          fill="none"
                          stroke="#d97706"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                      )}
                    </>
                  )}
                </svg>
              </div>

              <div className="rounded-xl bg-[#f4f8f5] dark:bg-[#17231d] border border-[#dce3db] dark:border-[#24332b] p-3.5 text-xs sm:text-sm text-[#2c3c33] dark:text-[#d0ddd5] space-y-1">
                <div>
                  <strong>Ecou simplu vs. ecou multiplu:</strong> Pentru ca urechea umană să distingă ecoul de sunetul direct în aer, intervalul Δt trebuie să fie ≥ 0,1 s (distanța minimă față de perete ≈ 17 m). Între doi pereți paraleli apar reflexii succesive (<em>ecou multiplu</em>).
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-[#e2e8e1] dark:border-[#24332b] bg-[#fafbf9] dark:bg-[#111a16] p-4 space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#55675c] dark:text-[#96a89e]">
                  Aplicație / Mediu
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEchoMediumId('aer');
                      setEchoDistance(170);
                    }}
                    className={`min-h-[42px] px-3 rounded-lg border text-xs font-semibold ${
                      echoMediumId === 'aer'
                        ? 'border-[#0f3f31] bg-[#0f3f31] text-white'
                        : 'border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d]'
                    }`}
                  >
                    Ecou în aer (343 m/s)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEchoMediumId('apa');
                      setEchoDistance(1800);
                    }}
                    className={`min-h-[42px] px-3 rounded-lg border text-xs font-semibold ${
                      echoMediumId === 'apa'
                        ? 'border-[#0f3f31] bg-[#0f3f31] text-white'
                        : 'border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d]'
                    }`}
                  >
                    Sonar marin (1500 m/s)
                  </button>
                </div>
              </div>

              <TouchControl
                label="Distanța până la obstacol"
                symbol="d"
                unit="m"
                value={echoDistance}
                min={10}
                max={3000}
                step={10}
                onChange={setEchoDistance}
              />

              <div className="rounded-lg border border-dashed border-[#ced8ce] dark:border-[#2a3c32] p-3 font-mono text-xs space-y-1">
                <div>2 · d = {2 * echoDistance} m</div>
                <div>
                  Δt = (2 · {echoDistance}) / {echoMedium.speed} ={' '}
                  <strong>{echoTimeSec.toFixed(3)} s</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
