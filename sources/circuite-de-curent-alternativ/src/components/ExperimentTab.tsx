import React, { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  BarChart3,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  FileJson,
  FileSpreadsheet,
  FlaskConical,
  Gauge,
  Info,
  LineChart,
  Minus,
  NotebookPen,
  Pause,
  Play,
  Plus,
  PlusCircle,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  StepForward,
  Trash2,
  Volume2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { ACTIVITY_OPTIONS } from '../data/lessonData';
import {
  ComputedMetrics,
  Language,
  RecordedMeasurement,
  SimulationParams,
  UnitSystem,
} from '../types/circuit';
import {
  computeResonanceCurve,
  detectCircuitAnomalies,
  formatCapacitance,
  formatCurrent,
  formatInductance,
  formatOhm,
  formatPeriod,
  formatPower,
  formatSci,
  generateWaveformSamples,
  getStabilizedCircuitParams,
  getTopologyLabel,
} from '../utils/physics';
import { captureLabLayoutToPng } from '../utils/exportImage';
import { soundEngine } from '../utils/sound';
import { CircuitStage } from './CircuitStage';
import { DualOscilloscope } from './DualOscilloscope';
import { FrequencyResponsePanel } from './FrequencyResponsePanel';
import { EXPERIMENT_TOUR_STEPS, GuidedTour } from './GuidedTour';
import { PhasorVectorPanel } from './PhasorVectorPanel';
import { PowerAnalysisPanel } from './PowerAnalysisPanel';
import { SpectrumAnalysisPanel } from './SpectrumAnalysisPanel';

interface ExperimentTabProps {
  params: SimulationParams;
  metrics: ComputedMetrics;
  clock: { read: () => number; subscribe: (listener: () => void) => () => void };
  isRunning: boolean;
  playbackSpeed: number;
  acAudioProbe: boolean;
  soundEnabled: boolean;
  lang: Language;
  boardMode: boolean;
  measurements: RecordedMeasurement[];
  experimentNotes: string;
  onChangeParams: (next: SimulationParams) => void;
  onToggleRun: () => void;
  onStep: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: number) => void;
  onToggleAcProbe: (val: boolean) => void;
  onRecordMeasurement: () => void;
  onClearMeasurements: () => void;
  onChangeExperimentNotes: (notes: string) => void;
}

interface ParamSliderProps {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  precision?: number;
  secondaryText?: string;
  onChange: (val: number) => void;
}

const ParamSliderControl: React.FC<ParamSliderProps> = ({
  label,
  unit,
  value,
  min,
  max,
  step,
  precision = 2,
  secondaryText,
  onChange,
}) => {
  const clamp = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(precision))));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 h-[32px]">
        <div className="min-w-0 flex-1 flex flex-col justify-center overflow-hidden">
          <label className="text-xs font-medium text-[#3C4E47] dark:text-[#C4D3CC] truncate block">
            {label} <span className="text-[#556860] dark:text-[#8CA098]">({unit})</span>
          </label>
          {secondaryText && (
            <div className="text-[10px] font-mono text-[#115E4B] dark:text-[#34D399] tabular-nums truncate">
              {secondaryText}
            </div>
          )}
        </div>
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => {
            const parsed = parseFloat(e.target.value);
            if (!Number.isNaN(parsed)) onChange(clamp(parsed));
          }}
          className="w-24 px-2 py-1 text-right font-mono text-xs font-semibold rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] text-[#14201C] dark:text-[#E8EFEA] focus:outline-2 focus:outline-[#115E4B] shrink-0"
          aria-label={`${label} (${unit})`}
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onChange(clamp(value - step));
          }}
          className="w-10 h-10 sm:w-8 sm:h-8 rounded-full border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] flex items-center justify-center text-[#23322D] dark:text-[#D5E1DC] shrink-0 cursor-pointer active:scale-95 transition-transform"
          aria-label={`Scade ${label}`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="praxis-slider w-full"
          aria-label={`${label} slider`}
        />

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onChange(clamp(value + step));
          }}
          className="w-10 h-10 sm:w-8 sm:h-8 rounded-full border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] flex items-center justify-center text-[#23322D] dark:text-[#D5E1DC] shrink-0 cursor-pointer active:scale-95 transition-transform"
          aria-label={`Crește ${label}`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const ExperimentTab: React.FC<ExperimentTabProps> = ({
  params,
  metrics,
  clock,
  isRunning,
  playbackSpeed,
  acAudioProbe,
  soundEnabled,
  lang,
  boardMode,
  measurements,
  experimentNotes,
  onChangeParams,
  onToggleRun,
  onStep,
  onReset,
  onChangeSpeed,
  onToggleAcProbe,
  onRecordMeasurement,
  onClearMeasurements,
  onChangeExperimentNotes,
}) => {
  const simTimeSec = useSyncExternalStore(clock.subscribe, clock.read);
  const [showCommandsHelp, setShowCommandsHelp] = useState(false);
  const [showDataPanel, setShowDataPanel] = useState(false);
  const [subView, setSubView] = useState<'circuit' | 'phasors' | 'frequency' | 'oscilloscope' | 'power' | 'spectrum'>('circuit');
  const [oscOverlayOpen, setOscOverlayOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [anomalyModalOpen, setAnomalyModalOpen] = useState(false);
  const [anomalyIndex, setAnomalyIndex] = useState(0);
  const [isCapturingLab, setIsCapturingLab] = useState(false);
  const labCaptureRef = useRef<HTMLDivElement | null>(null);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(() => {
    try {
      const saved = localStorage.getItem('praxis_ac_unit_system');
      return saved === 'scientific' ? 'scientific' : 'standard';
    } catch {
      return 'standard';
    }
  });
  const handleChangeUnitSystem = (next: UnitSystem) => {
    soundEngine.playClick();
    setUnitSystem(next);
    try {
      localStorage.setItem('praxis_ac_unit_system', next);
    } catch {
      // ignore storage errors
    }
  };
  const [tourOpen, setTourOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('praxis_ac_tour_completed') !== 'true';
    } catch {
      return false;
    }
  });
  const [tourStepIndex, setTourStepIndex] = useState<number>(0);

  const applyTourStepView = (idx: number) => {
    const step = EXPERIMENT_TOUR_STEPS[idx];
    if (!step) return;
    setOscOverlayOpen(false);
    if (step.id === 'oscilloscope') {
      setSubView('oscilloscope');
    } else if (step.id === 'phasors') {
      setSubView('phasors');
    } else if (step.id === 'frequency') {
      setSubView('frequency');
    } else {
      setSubView('circuit');
    }
    if (step.id === 'data') {
      setShowDataPanel(true);
    }
  };

  const handleOpenTour = () => {
    soundEngine.playClick();
    setTourStepIndex(0);
    applyTourStepView(0);
    setTourOpen(true);
  };

  const handleChangeTourStep = (nextIdx: number) => {
    setTourStepIndex(nextIdx);
    applyTourStepView(nextIdx);
  };

  const handleCloseTour = () => {
    try {
      localStorage.setItem('praxis_ac_tour_completed', 'true');
    } catch {
      // ignore storage errors
    }
    setTourOpen(false);
    setSubView('circuit');
  };

  const isSlowMode = playbackSpeed <= 0.55;
  const toggleSlowMode = () => {
    onChangeSpeed(isSlowMode ? 1 : 0.5);
  };
  const omegaTDeg = (((metrics.omega * simTimeSec * 180) / Math.PI) % 360 + 360) % 360;

  const currentActivity =
    ACTIVITY_OPTIONS.find((a) => a.topology === params.topology) || ACTIVITY_OPTIONS[0];

  const anomalies = useMemo(
    () => detectCircuitAnomalies(params, metrics, unitSystem),
    [params, metrics, unitSystem]
  );
  const safeAnomalyIndex = anomalies.length > 0 ? Math.min(anomalyIndex, anomalies.length - 1) : 0;
  const activeAnomaly = anomalies[safeAnomalyIndex] ?? null;
  const highestSeverity = anomalies[0]?.severity ?? null;

  const handleStabilizeCircuit = (patch?: Partial<SimulationParams>) => {
    soundEngine.playClick();
    if (patch) {
      onChangeParams({ ...params, ...patch, isOpenCircuit: false });
    } else {
      onChangeParams(getStabilizedCircuitParams(params));
    }
    setAnomalyIndex(0);
  };

  // Resonance curve data (around 10 Hz to max(400, resonance*2))
  const maxSweepFreq = Math.min(800, Math.max(300, Math.round(metrics.resonanceFreqHz * 2.1)));
  const minSweepFreq = 10;
  const resonanceCurve = useMemo(
    () => computeResonanceCurve(params, minSweepFreq, maxSweepFreq, 60),
    [params, maxSweepFreq]
  );

  const maxCurveI = Math.max(0.01, ...resonanceCurve.map((p) => p.currentRms));
  const resPath = resonanceCurve
    .map((pt, idx) => {
      const x = 14 + ((pt.freqHz - minSweepFreq) / (maxSweepFreq - minSweepFreq)) * 182;
      const y = 66 - (pt.currentRms / maxCurveI) * 52;
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const currentFreqX =
    14 +
    ((Math.min(maxSweepFreq, Math.max(minSweepFreq, params.frequencyHz)) - minSweepFreq) /
      (maxSweepFreq - minSweepFreq)) *
      182;
  const currentFreqY = 66 - (metrics.currentRms / maxCurveI) * 52;

  // Reactance vs frequency mini plot
  const maxReactY = Math.max(50, params.resistanceOhm * 1.6, metrics.xl, metrics.xc);
  const xlPath = resonanceCurve
    .map((pt, idx) => {
      const xlVal = 2 * Math.PI * pt.freqHz * (params.inductanceMh * 1e-3);
      const x = 14 + ((pt.freqHz - minSweepFreq) / (maxSweepFreq - minSweepFreq)) * 182;
      const y = 66 - Math.min(1, xlVal / maxReactY) * 52;
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const xcPath = resonanceCurve
    .map((pt, idx) => {
      const xcVal = 1 / (2 * Math.PI * pt.freqHz * (params.capacitanceUf * 1e-6));
      const x = 14 + ((pt.freqHz - minSweepFreq) / (maxSweepFreq - minSweepFreq)) * 182;
      const y = 66 - Math.min(1, xcVal / maxReactY) * 52;
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const rLineY = 66 - Math.min(1, params.resistanceOhm / maxReactY) * 52;

  // Export helpers
  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportWaveformsCsv = () => {
    soundEngine.playClick();
    const samples = generateWaveformSamples(params, metrics, 2, 100);
    const isSci = unitSystem === 'scientific';
    const header = isSci
      ? 't_s,omega_t_rad,u_V,i_A,uR_V,uL_V,uC_V,p_W\n'
      : 't_ms,omega_t_rad,u_V,i_A,uR_V,uL_V,uC_V,p_W\n';
    const rows = samples
      .map((s) => {
        const tVal = isSci ? (s.timeMs * 1e-3).toFixed(6) : s.timeMs.toFixed(3);
        return `${tVal},${s.omegaT.toFixed(4)},${s.u.toFixed(4)},${s.i.toFixed(
          5
        )},${s.uR.toFixed(4)},${s.uL.toFixed(4)},${s.uC.toFixed(4)},${s.p.toFixed(4)}`;
      })
      .join('\n');
    downloadBlob(
      header + rows,
      `simulare_ca_${params.topology}_${params.frequencyHz}Hz_${unitSystem}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const exportSimulationJson = () => {
    soundEngine.playClick();
    const samples = generateWaveformSamples(params, metrics, 2, 100);
    const payload = {
      exportedAt: new Date().toISOString(),
      lesson: 'Circuite de curent alternativ',
      unitSystem,
      parameters:
        unitSystem === 'scientific'
          ? {
              topology: params.topology,
              voltageRms_V: params.voltageRms,
              frequency_Hz: params.frequencyHz,
              omega_rad_s: metrics.omega,
              resistance_Ohm: params.resistanceOhm,
              inductance_H: params.inductanceMh * 1e-3,
              capacitance_F: params.capacitanceUf * 1e-6,
              isOpenCircuit: params.isOpenCircuit,
            }
          : params,
      computedMetrics: metrics,
      recordedMeasurements: measurements,
      experimentNotes,
      waveformSamples: samples,
    };
    downloadBlob(
      JSON.stringify(payload, null, 2),
      `circuit_ca_${params.topology}_${params.frequencyHz}Hz_${unitSystem}.json`,
      'application/json;charset=utf-8;'
    );
  };

  const exportLabTableCsv = () => {
    soundEngine.playClick();
    const isSci = unitSystem === 'scientific';
    const header = isSci
      ? 'Nr,Ora,Topologie,R_Ohm,L_H,C_F,Freq_Hz,U_V,XL_Ohm,XC_Ohm,Z_calc_Ohm,I_A,Z_exp_Ohm,Phi_deg,Phi_rad,P_W,cos_phi\n'
      : 'Nr,Ora,Topologie,R_Ohm,L_mH,C_uF,Freq_Hz,U_V,XL_Ohm,XC_Ohm,Z_calc_Ohm,I_mA,Z_exp_Ohm,Phi_deg,P_W,cos_phi\n';
    const rows = measurements
      .map((m, idx) => {
        if (isSci) {
          return `${idx + 1},${m.timestamp},${m.topology},${m.rOhm},${(m.lMh * 1e-3).toFixed(4)},${(
            m.cUf * 1e-6
          ).toExponential(3)},${m.freqHz},${m.uV},${m.xlOhm.toFixed(2)},${m.xcOhm.toFixed(
            2
          )},${m.zCalcOhm.toFixed(2)},${(m.iMa * 1e-3).toFixed(5)},${m.zExpOhm.toFixed(
            2
          )},${m.phaseDeg.toFixed(2)},${((m.phaseDeg * Math.PI) / 180).toFixed(4)},${m.powerW.toFixed(
            4
          )},${m.cosPhi.toFixed(3)}`;
        }
        return `${idx + 1},${m.timestamp},${m.topology},${m.rOhm},${m.lMh},${m.cUf},${m.freqHz},${m.uV},${m.xlOhm.toFixed(
          2
        )},${m.xcOhm.toFixed(2)},${m.zCalcOhm.toFixed(2)},${m.iMa.toFixed(2)},${m.zExpOhm.toFixed(
          2
        )},${m.phaseDeg.toFixed(2)},${m.powerW.toFixed(3)},${m.cosPhi.toFixed(3)}`;
      })
      .join('\n');
    const cleanNotes = experimentNotes.trim();
    const notesBlock = cleanNotes
      ? `\n\n"Observatii experiment","${cleanNotes.replace(/"/g, '""')}"`
      : '';
    downloadBlob(header + rows + notesBlock, 'tabel_laborator_rlc.csv', 'text/csv;charset=utf-8;');
  };

  const snapToResonance = () => {
    soundEngine.playClick();
    const fRes = Math.min(800, Math.max(10, Number(metrics.resonanceFreqHz.toFixed(1))));
    onChangeParams({ ...params, frequencyHz: fRes, isOpenCircuit: false });
  };

  const snapToInductive = () => {
    soundEngine.playClick();
    const fInd = Math.min(800, Math.max(15, Number((metrics.resonanceFreqHz * 1.45).toFixed(1))));
    onChangeParams({ ...params, frequencyHz: fInd, isOpenCircuit: false });
  };

  const snapToCapacitive = () => {
    soundEngine.playClick();
    const fCap = Math.min(800, Math.max(10, Number((metrics.resonanceFreqHz * 0.65).toFixed(1))));
    onChangeParams({ ...params, frequencyHz: fCap, isOpenCircuit: false });
  };

  const handleCaptureFullLab = async () => {
    if (isCapturingLab) return;
    soundEngine.playClick();
    setIsCapturingLab(true);
    try {
      if (!showDataPanel) {
        setShowDataPanel(true);
      }
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      const dateStr = new Date().toLocaleString(lang === 'ro' ? 'ro-RO' : 'en-US');
      await captureLabLayoutToPng(labCaptureRef.current, {
        filename: `raport_laborator_${params.topology}_${params.frequencyHz}Hz.png`,
        title:
          lang === 'ro'
            ? `Raport de laborator c.a. — ${getTopologyLabel(params.topology, 'ro')}`
            : `AC Lab Report — ${getTopologyLabel(params.topology, 'en')}`,
        subtitle: `${dateStr} · U=${params.voltageRms} V, ν=${params.frequencyHz} Hz, R=${formatOhm(params.resistanceOhm, unitSystem)}, L=${formatInductance(params.inductanceMh, unitSystem)}, C=${formatCapacitance(params.capacitanceUf, unitSystem)}`,
      });
    } finally {
      setIsCapturingLab(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Activity Selector Bar + Dual-Channel Oscilloscope Toggle */}
      <div
        data-tour="tour-activity"
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 text-sm rounded-2xl min-h-[44px]"
      >
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <label htmlFor="activity-select" className="font-semibold text-[#2E3E38] dark:text-[#D5E1DC] shrink-0">
            {lang === 'ro' ? 'Activitate' : 'Activity'}
          </label>
          <select
            id="activity-select"
            value={params.topology}
            onChange={(e) => {
              soundEngine.playClick();
              const found = ACTIVITY_OPTIONS.find((a) => a.topology === e.target.value);
              if (found) onChangeParams({ ...found.preset });
            }}
            className="px-3.5 py-2 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#141F1C] text-sm font-semibold text-[#14201C] dark:text-[#E8EFEA] shadow-2xs focus:outline-2 focus:outline-[#115E4B] cursor-pointer shrink-0"
          >
            {ACTIVITY_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.topology}>
                {lang === 'ro' ? opt.labelRo : opt.labelEn}
              </option>
            ))}
          </select>
          <span
            className="text-xs sm:text-sm text-[#5A6C65] dark:text-[#98ABA3] break-words max-w-[340px]"
            title={lang === 'ro' ? currentActivity.questionRo : currentActivity.questionEn}
          >
            {lang === 'ro' ? currentActivity.questionRo : currentActivity.questionEn}
          </span>
        </div>

        {/* Sub-tab & Overlay Switcher for Circuit, Vector Diagram, and 2-Channel Oscilloscope */}
        <div className="min-w-0 w-full flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap w-full p-1 bg-[#E9EEEB] dark:bg-[#1A2723] rounded-xl gap-1 overflow-visible">
            <button
              type="button"
              aria-pressed={subView === 'circuit'}
              onClick={() => {
                soundEngine.playClick();
                setSubView('circuit');
              }}
              className={`praxis-subview-button inline-flex flex-1 basis-[140px] min-w-0 items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold leading-tight text-center transition-colors cursor-pointer ${
                subView === 'circuit'
                  ? 'bg-white dark:bg-[#23352F] text-[#115E4B] dark:text-[#34D399] shadow-xs'
                  : 'text-[#42544D] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-white'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Schemă & Osciloscop' : 'Circuit & Scope'}</span>
            </button>
            <button
              type="button"
              aria-pressed={subView === 'phasors'}
              onClick={() => {
                soundEngine.playClick();
                setSubView('phasors');
              }}
              className={`praxis-subview-button inline-flex flex-1 basis-[140px] min-w-0 items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold leading-tight text-center transition-colors cursor-pointer ${
                subView === 'phasors'
                  ? 'bg-[#115E4B] text-white shadow-xs'
                  : 'text-[#42544D] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Diagramă fazorială' : 'Vector Diagram'}</span>
            </button>
            <button
              type="button"
              aria-pressed={subView === 'frequency'}
              onClick={() => {
                soundEngine.playClick();
                setSubView('frequency');
              }}
              className={`praxis-subview-button inline-flex flex-1 basis-[140px] min-w-0 items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold leading-tight text-center transition-colors cursor-pointer ${
                subView === 'frequency'
                  ? 'bg-[#115E4B] text-white shadow-xs'
                  : 'text-[#42544D] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-white'
              }`}
            >
              <LineChart className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Răspuns în frecvență' : 'Freq Response'}</span>
            </button>
            <button
              type="button"
              aria-pressed={subView === 'oscilloscope'}
              onClick={() => {
                soundEngine.playClick();
                setSubView('oscilloscope');
              }}
              className={`praxis-subview-button inline-flex flex-1 basis-[140px] min-w-0 items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold leading-tight text-center transition-colors cursor-pointer ${
                subView === 'oscilloscope'
                  ? 'bg-[#115E4B] text-white shadow-xs'
                  : 'text-[#42544D] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Osciloscop 2 canale' : '2-Ch Oscilloscope'}</span>
            </button>
            <button
              type="button"
              aria-pressed={subView === 'power'}
              onClick={() => {
                soundEngine.playClick();
                setSubView('power');
              }}
              className={`praxis-subview-button inline-flex flex-1 basis-[140px] min-w-0 items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold leading-tight text-center transition-colors cursor-pointer ${
                subView === 'power'
                  ? 'bg-[#115E4B] text-white shadow-xs'
                  : 'text-[#42544D] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Analiză putere' : 'Power Analysis'}</span>
            </button>
            <button
              type="button"
              aria-pressed={subView === 'spectrum'}
              onClick={() => {
                soundEngine.playClick();
                setSubView('spectrum');
              }}
              className={`praxis-subview-button inline-flex flex-1 basis-[140px] min-w-0 items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold leading-tight text-center transition-colors cursor-pointer ${
                subView === 'spectrum'
                  ? 'bg-[#115E4B] text-white shadow-xs'
                  : 'text-[#42544D] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Analiză spectră (FFT)' : 'Spectrum (FFT)'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setOscOverlayOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] text-xs font-semibold text-[#0E5443] dark:text-[#6EE7B7] cursor-pointer whitespace-nowrap"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{lang === 'ro' ? 'Overlay Osciloscop' : 'Scope Overlay'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenTour}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#141F1C] hover:bg-[#F3F6F4] dark:hover:bg-[#1E2E29] text-xs font-semibold text-[#115E4B] dark:text-[#34D399] cursor-pointer whitespace-nowrap transition-colors"
            title={lang === 'ro' ? 'Pornește tutorialul interactiv pas cu pas' : 'Start guided lab tour'}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'ro' ? 'Tur ghidat' : 'Guided Tour'}</span>
          </button>

          <button
            type="button"
            onClick={handleCaptureFullLab}
            disabled={isCapturingLab}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#115E4B] dark:border-[#34D399] bg-[#115E4B] hover:bg-[#0D4C3C] dark:bg-[#197A60] dark:hover:bg-[#146550] text-xs font-semibold text-white cursor-pointer whitespace-nowrap transition-colors disabled:opacity-60"
            title={
              lang === 'ro'
                ? 'Generează o imagine PNG a întregului laborator (osciloscop, fazori, parametri și tabel măsurători)'
                : 'Capture the entire experiment layout (oscilloscope, phasors, parameters, and table) as PNG'
            }
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isCapturingLab
                ? lang === 'ro'
                  ? 'Se generează PNG...'
                  : 'Capturing PNG...'
                : lang === 'ro'
                ? 'Captură întreg laboratorul'
                : 'Capture Full Lab'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setSettingsOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              unitSystem === 'scientific'
                ? 'border-[#115E4B] dark:border-[#34D399] bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7]'
                : 'border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#141F1C] hover:bg-[#F3F6F4] dark:hover:bg-[#1E2E29] text-[#23322D] dark:text-[#D5E1DC]'
            }`}
            title={
              lang === 'ro'
                ? 'Setări sistem de unități (Standard / Științific SI)'
                : 'Unit system settings (Standard / Scientific SI)'
            }
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{lang === 'ro' ? 'Setări' : 'Settings'}</span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10">
              {unitSystem === 'scientific' ? 'SI (H, F)' : 'Std (mH, μF)'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Lab Grid */}
      <div ref={labCaptureRef} className="grid grid-cols-1 xl:grid-cols-[1.65fr_1fr] gap-4 items-start">
        {/* LEFT COLUMN: Stage / Vector Diagram / Frequency Response / Dual-Channel Oscilloscope */}
        <div className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] p-4 sm:p-5 shadow-xs space-y-4">
          <div data-tour="tour-stage" className="rounded-xl">
            {subView === 'circuit' && (
              <CircuitStage
                params={params}
                metrics={metrics}
                simTimeSec={simTimeSec}
                lang={lang}
                boardMode={boardMode}
                unitSystem={unitSystem}
                playbackSpeed={playbackSpeed}
                onToggleSlowMode={toggleSlowMode}
              />
            )}
            {subView === 'phasors' && (
              <PhasorVectorPanel
                params={params}
                metrics={metrics}
                simTimeSec={simTimeSec}
                lang={lang}
                boardMode={boardMode}
                unitSystem={unitSystem}
                onSelectPreset={onChangeParams}
              />
            )}
            {subView === 'frequency' && (
              <FrequencyResponsePanel
                params={params}
                metrics={metrics}
                lang={lang}
                boardMode={boardMode}
                unitSystem={unitSystem}
                onChangeFrequency={(freqHz) =>
                  onChangeParams({ ...params, frequencyHz: freqHz, isOpenCircuit: false })
                }
              />
            )}
            {subView === 'oscilloscope' && (
              <DualOscilloscope
                params={params}
                metrics={metrics}
                simTimeSec={simTimeSec}
                isRunning={isRunning}
                lang={lang}
                unitSystem={unitSystem}
                playbackSpeed={playbackSpeed}
                onToggleRun={onToggleRun}
                onExpandOverlay={() => setOscOverlayOpen(true)}
              />
            )}
            {subView === 'power' && (
              <PowerAnalysisPanel
                params={params}
                metrics={metrics}
                simTimeSec={simTimeSec}
                lang={lang}
                boardMode={boardMode}
                unitSystem={unitSystem}
                onTuneResonance={snapToResonance}
              />
            )}
            {subView === 'spectrum' && (
              <SpectrumAnalysisPanel
                params={params}
                metrics={metrics}
                lang={lang}
                boardMode={boardMode}
                unitSystem={unitSystem}
              />
            )}
          </div>

          <div className="flex items-start">
            <p className="text-xs text-[#4C5E57] dark:text-[#98ABA3] leading-relaxed">
              {lang === 'ro'
                ? `Modifică frecvența, rezistența, inductanța sau capacitatea pentru a observa comportamentul în timp real. Valorile curente: R=${formatOhm(
                    params.resistanceOhm,
                    unitSystem
                  )}, L=${formatInductance(params.inductanceMh, unitSystem)}, C=${formatCapacitance(
                    params.capacitanceUf,
                    unitSystem
                  )}, U=${params.voltageRms} V.`
                : `Adjust frequency, resistance, inductance, or capacitance to observe real-time phase shift and waveforms (R=${formatOhm(
                    params.resistanceOhm,
                    unitSystem
                  )}, L=${formatInductance(params.inductanceMh, unitSystem)}, C=${formatCapacitance(
                    params.capacitanceUf,
                    unitSystem
                  )}).`}
            </p>
          </div>

          {/* Fixed-Height Circuit Stability & Numerical Diagnostic Strip */}
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl border px-3.5 py-2.5 min-h-[88px] flex flex-col justify-start gap-1.5 transition-colors ${
              anomalies.length === 0
                ? 'border-[#D5E6DF] dark:border-[#244037] bg-[#F5FAF7] dark:bg-[#12201C]'
                : highestSeverity === 'critical'
                ? 'border-rose-300 dark:border-rose-700/80 bg-rose-50/85 dark:bg-rose-950/30'
                : highestSeverity === 'warning'
                ? 'border-amber-300 dark:border-amber-700/80 bg-amber-50/85 dark:bg-amber-950/30'
                : 'border-sky-300 dark:border-sky-700/80 bg-sky-50/85 dark:bg-sky-950/30'
            }`}
          >
            {anomalies.length === 0 || !activeAnomaly ? (
              <>
                <div className="min-h-6 shrink-0 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-[#115E4B] dark:text-[#34D399] shrink-0" />
                    <span className="text-xs font-bold text-[#14201C] dark:text-[#E8EFEA] break-words">
                      {lang === 'ro'
                        ? 'Diagnostic circuit: configurație fizică și numerică stabilă'
                        : 'Circuit Diagnostic: physically & numerically stable'}
                    </span>
                  </div>
                  <span className="text-center whitespace-nowrap shrink-0 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#E4F2EC] dark:bg-[#173A2F] text-[#0E5443] dark:text-[#6EE7B7]">
                    {lang === 'ro' ? 'STABIL' : 'STABLE'} | Q={metrics.qualityFactor?.toFixed(1) ?? 'N/A'}
                  </span>
                </div>
                <div className="min-h-[34px] flex items-center">
                  <p className="text-[11px] leading-snug text-[#4C5E57] dark:text-[#98ABA3]">
                    {lang === 'ro'
                      ? `Parametrii L, C și R sunt echilibrați (Z₀ = ${formatOhm(
                          metrics.characteristicImpedance,
                          unitSystem
                        )}, ν₀ = ${metrics.resonanceFreqHz.toFixed(
                          1
                        )} Hz), fără supratensiuni reactive sau erori de scalare numerică.`
                      : `L, C, and R values are well-balanced (Z₀ = ${formatOhm(
                          metrics.characteristicImpedance,
                          unitSystem
                        )}, ν₀ = ${metrics.resonanceFreqHz.toFixed(
                          1
                        )} Hz) with no reactive overvoltage or numerical stiffness.`}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="min-h-6 shrink-0 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    {activeAnomaly.severity === 'critical' ? (
                      <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    ) : activeAnomaly.severity === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : (
                      <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    )}
                    <span
                      className={`text-xs font-bold break-words ${
                        activeAnomaly.severity === 'critical'
                          ? 'text-rose-900 dark:text-rose-200'
                          : activeAnomaly.severity === 'warning'
                          ? 'text-amber-900 dark:text-amber-200'
                          : 'text-sky-900 dark:text-sky-200'
                      }`}
                    >
                      {lang === 'ro' ? activeAnomaly.titleRo : activeAnomaly.titleEn}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {anomalies.length > 1 && (
                      <div className="inline-flex items-center rounded-md border border-black/10 dark:border-white/15 bg-white/80 dark:bg-[#141F1C]/80 h-6 px-1 gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setAnomalyIndex((safeAnomalyIndex - 1 + anomalies.length) % anomalies.length);
                          }}
                          className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 text-[#23322D] dark:text-[#E8EFEA] cursor-pointer"
                          aria-label={lang === 'ro' ? 'Avertisment anterior' : 'Previous warning'}
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <span className="font-mono text-[10px] font-semibold px-1 tabular-nums text-[#23322D] dark:text-[#E8EFEA]">
                          {safeAnomalyIndex + 1}/{anomalies.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setAnomalyIndex((safeAnomalyIndex + 1) % anomalies.length);
                          }}
                          className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 text-[#23322D] dark:text-[#E8EFEA] cursor-pointer"
                          aria-label={lang === 'ro' ? 'Avertisment următor' : 'Next warning'}
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAnomalyModalOpen(true);
                      }}
                      className="h-6 px-2 rounded-md border border-black/10 dark:border-white/15 bg-white/80 dark:bg-[#141F1C]/80 hover:bg-white dark:hover:bg-[#192622] text-[10px] font-semibold text-[#23322D] dark:text-[#E8EFEA] cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'ro' ? 'Detalii' : 'Details'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStabilizeCircuit(activeAnomaly.suggestedPatch)}
                      className={`h-6 w-[88px] text-center truncate px-2 rounded-md text-[10px] font-bold text-white cursor-pointer inline-flex items-center justify-center gap-1 transition-colors ${
                        activeAnomaly.severity === 'critical'
                          ? 'bg-rose-600 hover:bg-rose-700'
                          : activeAnomaly.severity === 'warning'
                          ? 'bg-amber-600 hover:bg-amber-700'
                          : 'bg-sky-600 hover:bg-sky-700'
                      }`}
                      title={
                        lang === 'ro'
                          ? activeAnomaly.recommendationRo
                          : activeAnomaly.recommendationEn
                      }
                    >
                      <Wrench className="w-3 h-3 shrink-0" />
                      <span className="truncate">{lang === 'ro' ? 'Stabilizează' : 'Stabilize'}</span>
                    </button>
                  </div>
                </div>

                <div className="min-h-[34px] flex items-center">
                  <p
                    className={`text-[11px] leading-snug ${
                      activeAnomaly.severity === 'critical'
                        ? 'text-rose-800 dark:text-rose-200/90'
                        : activeAnomaly.severity === 'warning'
                        ? 'text-amber-800 dark:text-amber-200/90'
                        : 'text-sky-800 dark:text-sky-200/90'
                    }`}
                  >
                    {lang === 'ro' ? activeAnomaly.descriptionRo : activeAnomaly.descriptionEn}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* 4 KPI Cards Row (matching Praxis 4-card readout strip) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3 min-h-[86px] min-w-0 flex flex-col justify-between gap-1">
              <div className="text-[11px] font-semibold text-[#115E4B] dark:text-[#34D399] flex items-center justify-between gap-1">
                <span className="shrink-0">Z</span>
                <span className="text-[#556860] dark:text-[#8CA098] font-normal break-words">
                  {lang === 'ro' ? 'Impedanță' : 'Impedance'}
                </span>
              </div>
              <div className="font-display font-bold text-lg text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words leading-tight">
                {formatOhm(metrics.impedance, unitSystem)}
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3 min-h-[86px] min-w-0 flex flex-col justify-between gap-1">
              <div className="text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24] flex items-center justify-between gap-1">
                <span className="shrink-0">I</span>
                <span className="text-[#556860] dark:text-[#8CA098] font-normal break-words">
                  {lang === 'ro' ? 'Efectiv' : 'RMS'}
                </span>
              </div>
              <div className="font-display font-bold text-lg text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words leading-tight">
                {formatCurrent(metrics.currentRms, unitSystem)}
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3 min-h-[86px] min-w-0 flex flex-col justify-between gap-1">
              <div className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] flex items-center justify-between gap-1">
                <span className="shrink-0">φ</span>
                <span className="text-[#556860] dark:text-[#8CA098] font-normal break-words">
                  {lang === 'ro' ? 'Defazaj' : 'Phase'}
                </span>
              </div>
              <div className="font-display font-bold text-lg text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words leading-tight">
                {metrics.phaseDeg >= 0 ? '+' : ''}
                {metrics.phaseDeg.toFixed(1)}°
                {unitSystem === 'scientific' && (
                  <span className="ml-1 text-[11px] font-mono font-normal text-[#5A6C65] dark:text-[#98ABA3]">
                    ({metrics.phaseRad >= 0 ? '+' : ''}
                    {metrics.phaseRad.toFixed(2)} rad)
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3 min-h-[86px] min-w-0 flex flex-col justify-between gap-1">
              <div className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#C084FC] flex items-center justify-between gap-1">
                <span className="shrink-0">P · cos φ</span>
                <span className="text-[#556860] dark:text-[#8CA098] font-normal break-words">
                  {lang === 'ro' ? 'Putere' : 'Power'}
                </span>
              </div>
              <div className="font-display font-bold text-lg text-[#14201C] dark:text-[#E8EFEA] tabular-nums break-words leading-tight">
                {formatPower(metrics.activePowerW, unitSystem)}{' '}
                <span className="text-xs font-mono font-normal text-[#5A6C65] dark:text-[#98ABA3]">
                  ({metrics.powerFactor.toFixed(2)})
                </span>
              </div>
            </div>
          </div>

          {/* 3 Mini Charts Strip (Matching Praxis screenshot bottom 3 graphs) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Mini Graph 1: Resonance Curve I(ν) */}
            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-2.5 min-h-[102px] flex flex-col justify-start gap-1">
              <div className="flex items-center justify-between gap-1 text-[11px] text-[#4C5E57] dark:text-[#C4D3CC]">
                <span className="font-semibold break-words">
                  {params.topology === 'rlc-parallel' ? 'I(ν) | Min la ν₀' : 'I(ν) | Rezonanță'}
                </span>
                <span className="font-mono tabular-nums text-[#115E4B] dark:text-[#34D399] whitespace-nowrap shrink-0">
                  ν₀={metrics.resonanceFreqHz.toFixed(0)}Hz
                </span>
              </div>
              <svg viewBox="0 0 210 78" className="w-full h-16 shrink-0">
                <line x1="14" y1="66" x2="196" y2="66" className="stroke-[#CBD5E1] dark:stroke-[#385249]" strokeWidth="1" />
                <line x1="14" y1="12" x2="14" y2="66" className="stroke-[#CBD5E1] dark:stroke-[#385249]" strokeWidth="1" />
                <path d={resPath} fill="none" className="stroke-[#115E4B] dark:stroke-[#34D399]" strokeWidth="2" />
                <circle
                  cx={currentFreqX}
                  cy={currentFreqY}
                  r="4"
                  fill="#F59E0B"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <text x="14" y="76" fontSize="8" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
                  {minSweepFreq}Hz
                </text>
                <text x="196" y="76" textAnchor="end" fontSize="8" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
                  {maxSweepFreq}Hz
                </text>
              </svg>
            </div>

            {/* Mini Graph 2: XL, XC, R vs Frequency */}
            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-2.5 min-h-[102px] flex flex-col justify-start gap-1">
              <div className="flex items-center justify-between gap-1 text-[11px] text-[#4C5E57] dark:text-[#C4D3CC]">
                <span className="font-semibold break-words">R, XL, XC (ν)</span>
                <span className="font-mono tabular-nums text-[#0369A1] dark:text-[#38BDF8] whitespace-nowrap shrink-0">
                  XL={metrics.xl.toFixed(0)}Ω
                </span>
              </div>
              <svg viewBox="0 0 210 78" className="w-full h-16 shrink-0">
                <line x1="14" y1="66" x2="196" y2="66" className="stroke-[#CBD5E1] dark:stroke-[#385249]" strokeWidth="1" />
                <line x1="14" y1="12" x2="14" y2="66" className="stroke-[#CBD5E1] dark:stroke-[#385249]" strokeWidth="1" />
                <line
                  x1="14"
                  y1={rLineY}
                  x2="196"
                  y2={rLineY}
                  stroke="#10B981"
                  strokeWidth="1.4"
                  strokeDasharray="3 2"
                />
                <path d={xlPath} fill="none" stroke="#38BDF8" strokeWidth="1.8" />
                <path d={xcPath} fill="none" stroke="#F59E0B" strokeWidth="1.8" />
                <line
                  x1={currentFreqX}
                  y1="14"
                  x2={currentFreqX}
                  y2="66"
                  className="stroke-[#475569] dark:stroke-[#98ABA3]"
                  strokeDasharray="2 2"
                  strokeWidth="1"
                />
                <text x="196" y="76" textAnchor="end" fontSize="8" className="font-mono fill-[#64748B] dark:fill-[#98ABA3]">
                  XC={metrics.xc.toFixed(0)}Ω
                </text>
              </svg>
            </div>

            {/* Mini Graph 3: Power Triangle */}
            <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-2.5 min-h-[102px] flex flex-col justify-start gap-1">
              <div className="flex items-center justify-between gap-1 text-[11px] text-[#4C5E57] dark:text-[#C4D3CC]">
                <span className="font-semibold break-words">
                  {lang === 'ro' ? 'Triunghiul puterilor' : 'Power Triangle'}
                </span>
                <span className="font-mono tabular-nums text-[#7C3AED] dark:text-[#C084FC] whitespace-nowrap shrink-0">
                  Pa={metrics.apparentPowerVa.toFixed(2)}VA
                </span>
              </div>
              <svg viewBox="0 0 210 78" className="w-full h-16 shrink-0">
                {(() => {
                  const baseLen = Math.max(25, Math.abs(Math.cos(metrics.phaseRad)) * 130);
                  const heightLen = Math.sin(metrics.phaseRad) * 46;
                  const y0 = heightLen >= 0 ? 60 : 18;
                  const y1 = y0 - heightLen;
                  return (
                    <>
                      <line x1="25" y1={y0} x2={25 + baseLen} y2={y0} stroke="#10B981" strokeWidth="2.2" />
                      <line
                        x1={25 + baseLen}
                        y1={y0}
                        x2={25 + baseLen}
                        y2={y1}
                        stroke="#F59E0B"
                        strokeWidth="2"
                      />
                      <line x1="25" y1={y0} x2={25 + baseLen} y2={y1} stroke="#A855F7" strokeWidth="2.2" />
                      <text x={25 + baseLen / 2} y={y0 + (heightLen >= 0 ? 11 : -5)} textAnchor="middle" fontSize="8" className="font-mono fill-[#0F766E] dark:fill-[#34D399]">
                        P={metrics.activePowerW.toFixed(2)}W
                      </text>
                      <text x={25 + baseLen + 5} y={(y0 + y1) / 2 + 3} fontSize="8" className="font-mono fill-[#B45309] dark:fill-[#FBBF24]">
                        Pr={metrics.reactivePowerVar.toFixed(1)}
                      </text>
                    </>
                  );
                })()}
              </svg>
            </div>
          </div>

          {/* Expandable Energy Balance, Lab Measurements & CSV/JSON Export */}
          <div data-tour="tour-data" className="border-t border-[#E8ECEA] dark:border-[#243630] pt-3 rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowDataPanel((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] hover:text-[#115E4B] dark:hover:text-[#34D399] cursor-pointer"
              >
                {showDataPanel ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
                <span>
                  {lang === 'ro'
                    ? 'Bilanț energetic, tabel de laborator și export date (CSV / JSON)'
                    : 'Energy balance, lab data table & CSV / JSON export'}
                </span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-capture-ignore="true"
                  onClick={handleCaptureFullLab}
                  disabled={isCapturingLab}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] text-xs font-semibold text-[#0E5443] dark:text-[#6EE7B7] cursor-pointer disabled:opacity-60"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{lang === 'ro' ? 'Captură întreg laboratorul (PNG)' : 'Capture Full Lab (PNG)'}</span>
                </button>
                <button
                  type="button"
                  onClick={exportWaveformsCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] text-xs font-semibold text-[#115E4B] dark:text-[#34D399] cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={exportSimulationJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] text-xs font-semibold text-[#115E4B] dark:text-[#34D399] cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>

            {showDataPanel && (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-[#FAFBF9] dark:bg-[#192622] p-3 rounded-xl border border-[#E4EAE7] dark:border-[#263832]">
                  <div className="min-w-0 flex flex-col justify-center gap-0.5">
                    <span className="text-[#5C6E67] dark:text-[#98ABA3] block leading-tight">
                      {lang === 'ro' ? 'Putere activă P' : 'Active Power P'}
                    </span>
                    <strong className="font-mono text-[#14201C] dark:text-[#E8EFEA] break-words leading-tight">
                      {metrics.activePowerW.toFixed(3)} W
                    </strong>
                  </div>
                  <div className="min-w-0 flex flex-col justify-center gap-0.5">
                    <span className="text-[#5C6E67] dark:text-[#98ABA3] block leading-tight">
                      {lang === 'ro' ? 'Putere reactivă Pr' : 'Reactive Power Pr'}
                    </span>
                    <strong className="font-mono text-[#14201C] dark:text-[#E8EFEA] break-words leading-tight">
                      {metrics.reactivePowerVar.toFixed(3)} VAR
                    </strong>
                  </div>
                  <div className="min-w-0 flex flex-col justify-center gap-0.5">
                    <span className="text-[#5C6E67] dark:text-[#98ABA3] block leading-tight">
                      {lang === 'ro' ? 'Putere aparentă Pa' : 'Apparent Power Pa'}
                    </span>
                    <strong className="font-mono text-[#14201C] dark:text-[#E8EFEA] break-words leading-tight">
                      {metrics.apparentPowerVa.toFixed(3)} VA
                    </strong>
                  </div>
                  <div className="min-w-0 flex flex-col justify-center gap-0.5">
                    <span className="text-[#5C6E67] dark:text-[#98ABA3] block leading-tight">
                      {lang === 'ro' ? 'Perioadă Thomson T₀' : 'Thomson Period T₀'}
                    </span>
                    <strong className="font-mono text-[#14201C] dark:text-[#E8EFEA] break-words leading-tight">
                      {formatPeriod(metrics.thomsonPeriodMs, unitSystem)}
                    </strong>
                  </div>
                </div>

                {/* Recorded Measurements Table */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA]">
                    {lang === 'ro'
                      ? `Măsurători înregistrate (${measurements.length})`
                      : `Recorded Measurements (${measurements.length})`}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onRecordMeasurement();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#115E4B] text-white text-xs font-semibold hover:bg-[#0D4C3C] cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ro' ? 'Înregistrează măsurătoare' : 'Record snapshot'}
                      </span>
                    </button>
                    {measurements.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={exportLabTableCsv}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] text-xs font-medium text-[#23322D] dark:text-[#D5E1DC] hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>CSV tabel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onClearMeasurements();
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#E5D4D4] dark:border-[#5C2B2B] text-xs font-medium text-[#B91C1C] dark:text-[#F87171] hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          aria-label="Șterge tabelul"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {measurements.length === 0 ? (
                  <p className="text-xs text-[#64756F] dark:text-[#8CA098] italic">
                    {lang === 'ro'
                      ? 'Apasă „Înregistrează măsurătoare” pentru a popula tabelul comparativ Zcalc vs Zexp (ca în lucrarea de laborator de la pag. 69).'
                      : 'Click "Record snapshot" to populate the comparative lab table.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#E2E8E5] dark:border-[#263832]">
                    <table className="w-full text-left text-xs font-mono tabular-nums">
                      <thead className="bg-[#F3F6F4] dark:bg-[#1A2723] text-[#3C4E47] dark:text-[#C4D3CC]">
                        <tr>
                          <th className="px-2.5 py-2">#</th>
                          <th className="px-2.5 py-2">Circuit</th>
                          <th className="px-2.5 py-2">ν (Hz)</th>
                          <th className="px-2.5 py-2">R (Ω)</th>
                          <th className="px-2.5 py-2">
                            {unitSystem === 'scientific' ? 'L (H)' : 'L (mH)'}
                          </th>
                          <th className="px-2.5 py-2">
                            {unitSystem === 'scientific' ? 'C (F)' : 'C (μF)'}
                          </th>
                          <th className="px-2.5 py-2">XL (Ω)</th>
                          <th className="px-2.5 py-2">XC (Ω)</th>
                          <th className="px-2.5 py-2">Zcalc (Ω)</th>
                          <th className="px-2.5 py-2">
                            {unitSystem === 'scientific' ? 'I (A)' : 'I (mA)'}
                          </th>
                          <th className="px-2.5 py-2">Zexp (Ω)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEFEA] dark:divide-[#243630] text-[#14201C] dark:text-[#D5E1DC]">
                        {measurements.map((m, idx) => (
                          <tr key={m.id} className="hover:bg-[#FAFBF9] dark:hover:bg-[#192622]">
                            <td className="px-2.5 py-1.5">{idx + 1}</td>
                            <td className="px-2.5 py-1.5 font-sans">
                              {getTopologyLabel(m.topology, lang).replace('Circuit ', '')}
                            </td>
                            <td className="px-2.5 py-1.5">{m.freqHz}</td>
                            <td className="px-2.5 py-1.5">{m.rOhm}</td>
                            <td className="px-2.5 py-1.5">
                              {unitSystem === 'scientific'
                                ? Number((m.lMh * 1e-3).toFixed(4))
                                : m.lMh}
                            </td>
                            <td className="px-2.5 py-1.5">
                              {unitSystem === 'scientific'
                                ? formatSci(m.cUf * 1e-6, 3)
                                : m.cUf}
                            </td>
                            <td className="px-2.5 py-1.5">{m.xlOhm.toFixed(1)}</td>
                            <td className="px-2.5 py-1.5">{m.xcOhm.toFixed(1)}</td>
                            <td className="px-2.5 py-1.5 font-semibold text-[#115E4B] dark:text-[#34D399]">
                              {Number.isFinite(m.zCalcOhm) ? m.zCalcOhm.toFixed(1) : '∞'}
                            </td>
                            <td className="px-2.5 py-1.5">
                              {unitSystem === 'scientific'
                                ? (m.iMa * 1e-3).toFixed(4)
                                : m.iMa.toFixed(1)}
                            </td>
                            <td className="px-2.5 py-1.5">
                              {Number.isFinite(m.zExpOhm) ? m.zExpOhm.toFixed(1) : '∞'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Sparkline Istoric Curent (I_ma / I_A) pentru ultimele 10 înregistrări */}
                {measurements.length > 0 && (() => {
                  const historyPoints = measurements.slice(0, 10).reverse();
                  const isSci = unitSystem === 'scientific';
                  const values = historyPoints.map((m) => (isSci ? m.iMa * 1e-3 : m.iMa));
                  const unitLbl = isSci ? 'A' : 'mA';
                  const fmtVal = (v: number) => (isSci ? v.toFixed(4) : v.toFixed(1));
                  const minI = Math.min(...values);
                  const maxI = Math.max(...values);
                  const spanI = Math.max(isSci ? 0.0001 : 0.01, maxI - minI);
                  const lastVal = values[values.length - 1];

                  const spW = 460;
                  const spH = 74;
                  const padX = 16;
                  const padY = 12;
                  const innerW = spW - padX * 2;
                  const innerH = spH - padY * 2;

                  const coords = historyPoints.map((m, idx) => {
                    const val = isSci ? m.iMa * 1e-3 : m.iMa;
                    const x =
                      historyPoints.length === 1
                        ? spW / 2
                        : padX + (idx / (historyPoints.length - 1)) * innerW;
                    const normY = historyPoints.length === 1 ? 0.5 : (val - minI) / spanI;
                    const y = padY + innerH - normY * innerH;
                    return { x, y, m, val };
                  });

                  const lineD = coords
                    .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                    .join(' ');
                  const areaD =
                    coords.length > 1
                      ? `${lineD} L${coords[coords.length - 1].x.toFixed(1)},${(padY + innerH).toFixed(
                          1
                        )} L${coords[0].x.toFixed(1)},${(padY + innerH).toFixed(1)} Z`
                      : '';

                  return (
                    <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#23322D] dark:text-[#E8EFEA]">
                          {lang === 'ro'
                            ? `Istoric variație curent I (ultimele ${historyPoints.length} / 10 înregistrări)`
                            : `Current History Sparkline (last ${historyPoints.length} / 10 records)`}
                        </span>
                        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#4C5E57] dark:text-[#98ABA3]">
                          <span>
                            Min: <strong className="text-[#14201C] dark:text-[#E8EFEA]">{fmtVal(minI)} {unitLbl}</strong>
                          </span>
                          <span>
                            Max: <strong className="text-[#115E4B] dark:text-[#34D399]">{fmtVal(maxI)} {unitLbl}</strong>
                          </span>
                          <span>
                            {lang === 'ro' ? 'Ultima:' : 'Latest:'}{' '}
                            <strong className="text-[#B45309] dark:text-[#FBBF24]">{fmtVal(lastVal)} {unitLbl}</strong>
                          </span>
                        </div>
                      </div>

                      <svg
                        viewBox={`0 0 ${spW} ${spH}`}
                        className="w-full h-16 bg-white dark:bg-[#0F1815] rounded-lg border border-[#E8ECEA] dark:border-[#263832]"
                        role="img"
                        aria-label="Sparkline variație curent în ultimele 10 înregistrări"
                      >
                        <line
                          x1={padX}
                          y1={padY + innerH}
                          x2={spW - padX}
                          y2={padY + innerH}
                          className="stroke-[#ECEFEA] dark:stroke-[#1E2E29]"
                          strokeWidth="1"
                        />
                        {areaD && <path d={areaD} fill="#F59E0B" fillOpacity="0.14" />}
                        {coords.length > 1 && (
                          <path
                            d={lineD}
                            fill="none"
                            stroke="#F59E0B"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                        {coords.map((p, idx) => (
                          <g key={p.m.id}>
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r={idx === coords.length - 1 ? 4.5 : 3.2}
                              fill={idx === coords.length - 1 ? '#10B981' : '#F59E0B'}
                              stroke="#FFFFFF"
                              strokeWidth="1.5"
                            >
                              <title>
                                #{idx + 1} · {fmtVal(p.val)} {unitLbl} @ {p.m.freqHz} Hz ({p.m.timestamp})
                              </title>
                            </circle>
                          </g>
                        ))}
                      </svg>
                    </div>
                  );
                })()}

                {/* Editable User Observations / Lab Notes (saved locally with dataset) */}
                <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="experiment-observations"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA]"
                    >
                      <NotebookPen className="w-3.5 h-3.5 text-[#115E4B] dark:text-[#34D399]" />
                      <span>
                        {lang === 'ro'
                          ? 'Observații proprii despre experiment'
                          : 'Personal Experiment Observations'}
                      </span>
                    </label>
                    <div className="flex items-center gap-2 text-[11px] text-[#5C6E67] dark:text-[#98ABA3]">
                      <span>
                        {lang === 'ro'
                          ? 'Salvat local și inclus în export CSV/JSON'
                          : 'Saved locally & included in CSV/JSON export'}
                      </span>
                      {experimentNotes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onChangeExperimentNotes('');
                          }}
                          className="text-[#B91C1C] dark:text-[#F87171] hover:underline font-medium cursor-pointer"
                        >
                          {lang === 'ro' ? 'Golește' : 'Clear'}
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    id="experiment-observations"
                    rows={3}
                    value={experimentNotes}
                    onChange={(e) => onChangeExperimentNotes(e.target.value)}
                    placeholder={
                      lang === 'ro'
                        ? 'Notează aici observațiile tale (ex. la ν = ν₀ defazajul φ devine 0°, iar curentul atinge maximul...)'
                        : 'Write your observations here (e.g., at ν = ν₀ phase shift φ reaches 0° and current peaks...)'
                    }
                    className="w-full rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#101917] px-3 py-2 text-xs sm:text-sm text-[#14201C] dark:text-[#E8EFEA] placeholder:text-[#8A9B94] dark:placeholder:text-[#556860] leading-relaxed focus:outline-2 focus:outline-[#115E4B] dark:focus:outline-[#34D399] resize-y"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Comenzile experimentului (Matches Screenshot Controls Card) */}
        <aside
          data-tour="tour-params"
          className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-display font-bold text-[#14201C] dark:text-[#E8EFEA]">
            <FlaskConical className="w-4 h-4 text-[#115E4B] dark:text-[#34D399]" />
            <span>{lang === 'ro' ? 'Comenzile experimentului' : 'Experiment Controls'}</span>
          </div>

          {/* 3 Action Buttons: Pornire / Pas / Reset */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onToggleRun();
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer min-h-[42px] ${
                isRunning
                  ? 'bg-[#B45309] text-white hover:bg-[#92400E]'
                  : 'bg-[#115E4B] text-white hover:bg-[#0E4D3D]'
              }`}
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>
                {isRunning
                  ? lang === 'ro'
                    ? 'Pauză'
                    : 'Pause'
                  : lang === 'ro'
                  ? 'Pornire'
                  : 'Start'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onStep();
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] text-xs font-semibold text-[#23322D] dark:text-[#D5E1DC] cursor-pointer min-h-[42px]"
            >
              <StepForward className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Pas' : 'Step'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onReset();
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] text-xs font-semibold text-[#23322D] dark:text-[#D5E1DC] cursor-pointer min-h-[42px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Reset' : 'Reset'}</span>
            </button>
          </div>

          <div className="text-xs text-[#5A6C65] dark:text-[#98ABA3] min-h-5 flex items-center break-words">
            {isRunning
              ? lang === 'ro'
                ? 'În rulare · semnal sinusoidal în timp real'
                : 'Running · real-time AC waveform'
              : lang === 'ro'
              ? 'În pauză · instantaneu înghețat'
              : 'Paused · frozen snapshot'}
          </div>

          {/* Dedicated Slow Simulation Mode (0.5x) & Phase Analysis Slider */}
          <div
            className={`rounded-xl border p-3 space-y-2.5 transition-colors ${
              isSlowMode
                ? 'border-amber-300 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-950/25'
                : 'border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="slow-sim-speed-slider"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] min-w-0"
              >
                <Gauge
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSlowMode
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-[#115E4B] dark:text-[#34D399]'
                  }`}
                />
                <span className="break-words">
                  {lang === 'ro' ? 'Simulare lentă · Analiză faze' : 'Slow Sim · Phase Analysis'}
                </span>
              </label>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  toggleSlowMode();
                }}
                aria-pressed={isSlowMode}
                className={`max-w-full text-center whitespace-normal break-words px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                  isSlowMode
                    ? 'border-amber-500 bg-amber-500 text-white shadow-2xs'
                    : 'border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438]'
                }`}
                title={
                  lang === 'ro'
                    ? 'Activează sau dezactivează modul de simulare lentă (0.5x)'
                    : 'Toggle 0.5x slow simulation mode'
                }
              >
                {isSlowMode
                  ? lang === 'ro'
                    ? `0.5× ACTIV (${Number(playbackSpeed.toFixed(2))}×)`
                    : `0.5× ON (${Number(playbackSpeed.toFixed(2))}×)`
                  : lang === 'ro'
                  ? 'Activează 0.5×'
                  : 'Enable 0.5×'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeSpeed(Math.max(0.1, Number((playbackSpeed - 0.05).toFixed(2))));
                }}
                className="w-8 h-8 rounded-full border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#141F1C] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] flex items-center justify-center text-[#23322D] dark:text-[#D5E1DC] shrink-0 cursor-pointer active:scale-95 transition-transform"
                aria-label={lang === 'ro' ? 'Micșorează viteza simulării' : 'Decrease simulation speed'}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <input
                id="slow-sim-speed-slider"
                type="range"
                min={0.1}
                max={2.0}
                step={0.05}
                value={playbackSpeed}
                onChange={(e) => onChangeSpeed(parseFloat(e.target.value))}
                className="praxis-slider w-full"
                aria-label={
                  lang === 'ro'
                    ? 'Slider viteză simulare lentă pentru analiza fazelor'
                    : 'Slow simulation speed slider for phase analysis'
                }
              />

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeSpeed(Math.min(2.0, Number((playbackSpeed + 0.05).toFixed(2))));
                }}
                className="w-8 h-8 rounded-full border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#141F1C] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] flex items-center justify-center text-[#23322D] dark:text-[#D5E1DC] shrink-0 cursor-pointer active:scale-95 transition-transform"
                aria-label={lang === 'ro' ? 'Mărește viteza simulării' : 'Increase simulation speed'}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Speed Snaps */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { val: 0.25, label: '0.25×' },
                { val: 0.5, label: lang === 'ro' ? '0.5× Lent' : '0.5× Slow' },
                { val: 1, label: '1.0×' },
                { val: 2, label: '2.0×' },
              ].map((preset) => {
                const active = Math.abs(playbackSpeed - preset.val) < 0.025;
                return (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeSpeed(preset.val);
                    }}
                    className={`py-1 px-1.5 rounded-lg border text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                      active
                        ? preset.val <= 0.5
                          ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : 'border-[#115E4B] dark:border-[#34D399] bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7]'
                        : 'border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#141F1C] text-[#4C5E57] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Real-time Phase Inspection Strip */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[#E6ECE8] dark:border-[#263832] text-[11px] font-mono tabular-nums text-[#4C5E57] dark:text-[#98ABA3] min-h-6">
              <span className="shrink-0">
                ωt = <strong className="text-[#14201C] dark:text-[#E8EFEA]">{omegaTDeg.toFixed(0)}°</strong>
              </span>
              <span className="shrink-0">
                φ ={' '}
                <strong className="text-[#0369A1] dark:text-[#38BDF8]">
                  {metrics.phaseDeg >= 0 ? '+' : ''}
                  {metrics.phaseDeg.toFixed(1)}°
                </strong>
              </span>
              <span className="font-sans text-[10px] max-w-full text-right break-words shrink-0">
                {params.isOpenCircuit
                  ? lang === 'ro'
                    ? 'Circuit deschis'
                    : 'Open'
                  : Math.abs(metrics.phaseDeg) < 1
                  ? lang === 'ro'
                    ? 'u, i în fază'
                    : 'In phase'
                  : metrics.phaseDeg > 0
                  ? lang === 'ro'
                    ? 'u înaintea lui i'
                    : 'u leads i'
                  : lang === 'ro'
                  ? 'i înaintea lui u'
                  : 'i leads u'}
              </span>
            </div>
          </div>

          {/* 3 Quick Regime Presets (matching Apropie / Departeaza / Opreste button group) */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={snapToInductive}
              className="py-2 px-2 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] hover:bg-[#EFF5F2] dark:hover:bg-[#22332D] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] cursor-pointer transition-colors"
            >
              {lang === 'ro' ? 'Inductiv' : 'Inductive'}
            </button>
            <button
              type="button"
              onClick={snapToResonance}
              className="py-2 px-2 rounded-lg border border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] hover:bg-[#D8ECE3] dark:hover:bg-[#1D4438] text-[11px] font-semibold text-[#0E5443] dark:text-[#6EE7B7] cursor-pointer transition-colors"
            >
              {lang === 'ro' ? 'Rezonanță ν₀' : 'Resonance ν₀'}
            </button>
            <button
              type="button"
              onClick={snapToCapacitive}
              className="py-2 px-2 rounded-lg border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] hover:bg-[#EFF5F2] dark:hover:bg-[#22332D] text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24] cursor-pointer transition-colors"
            >
              {lang === 'ro' ? 'Capacitiv' : 'Capacitive'}
            </button>
          </div>

          {/* Toggles: Open Circuit + Audio Probe */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#23322D] dark:text-[#D5E1DC] cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={params.isOpenCircuit}
                onChange={(e) => {
                  soundEngine.playClick();
                  onChangeParams({ ...params, isOpenCircuit: e.target.checked });
                }}
                className="w-4 h-4 accent-[#115E4B]"
              />
              <span>{lang === 'ro' ? 'Circuit deschis' : 'Open circuit'}</span>
            </label>

            <label
              className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer min-h-[36px] ${
                soundEnabled ? 'text-[#115E4B] dark:text-[#34D399]' : 'text-[#8C9B95] dark:text-[#60736B]'
              }`}
              title={
                soundEnabled
                  ? 'Redă un ton proporțional cu frecvența și amplitudinea curentului'
                  : 'Activează sunetul din bara de sus'
              }
            >
              <input
                type="checkbox"
                checked={acAudioProbe}
                disabled={!soundEnabled}
                onChange={(e) => onToggleAcProbe(e.target.checked)}
                className="w-4 h-4 accent-[#115E4B]"
              />
              <Volume2 className="w-3.5 h-3.5" />
              <span>{lang === 'ro' ? 'Sondă audio c.a.' : 'Audio probe'}</span>
            </label>
          </div>

          {/* Collapsible Helper Info */}
          <div className="border-t border-[#ECEFEA] dark:border-[#243630] pt-2.5">
            <button
              type="button"
              onClick={() => setShowCommandsHelp((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3C4E47] dark:text-[#C4D3CC] hover:text-[#115E4B] dark:hover:text-[#34D399] cursor-pointer"
            >
              {showCommandsHelp ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <span>{lang === 'ro' ? 'Ce fac comenzile?' : 'What do controls do?'}</span>
            </button>
            {showCommandsHelp && (
              <p className="mt-1.5 text-xs text-[#5A6C65] dark:text-[#98ABA3] leading-relaxed">
                {lang === 'ro'
                  ? '„Rezonanță ν₀” reglează automat frecvența la 1/(2π√LC), anulând defazajul φ. „Sonda audio c.a.” permite auzirea intensității maxime la rezonanță.'
                  : 'Resonance ν₀ tunes frequency to 1/(2π√LC). The AC audio probe lets you hear current amplitude peak at resonance.'}
              </p>
            )}
          </div>

          {/* Physical Parameters Sliders */}
          <div className="border-t border-[#ECEFEA] dark:border-[#243630] pt-3 space-y-3.5">
            <div className="flex items-center justify-between gap-2 h-6">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs font-semibold text-[#5A6C65] dark:text-[#98ABA3] truncate">
                  {lang === 'ro' ? 'Parametri fizici' : 'Physical Parameters'}
                </span>
                {anomalies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setAnomalyModalOpen(true);
                    }}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer shrink-0 ${
                      highestSeverity === 'critical'
                        ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700'
                        : highestSeverity === 'warning'
                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                        : 'bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-700'
                    }`}
                    title={
                      lang === 'ro'
                        ? `${anomalies.length} avertisment(e) de configurare detectate`
                        : `${anomalies.length} configuration warning(s) detected`
                    }
                  >
                    <AlertTriangle className="w-2.5 h-2.5" />
                    <span>{anomalies.length}</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  handleChangeUnitSystem(
                    unitSystem === 'standard' ? 'scientific' : 'standard'
                  )
                }
                className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] text-[#115E4B] dark:text-[#34D399] hover:bg-[#E8F3EE] dark:hover:bg-[#15362C] cursor-pointer transition-colors shrink-0"
                title={
                  lang === 'ro'
                    ? 'Comută între unități standard și științifice (SI)'
                    : 'Switch between standard and scientific (SI) units'
                }
              >
                {unitSystem === 'scientific' ? 'SI: H, F, A, s' : 'Std: mH, μF'}
              </button>
            </div>

            <ParamSliderControl
              label={lang === 'ro' ? 'Tensiune efectivă U' : 'RMS Voltage U'}
              unit="V"
              value={params.voltageRms}
              min={1}
              max={240}
              step={unitSystem === 'scientific' ? 0.5 : 1}
              precision={unitSystem === 'scientific' ? 1 : 0}
              secondaryText={
                unitSystem === 'scientific'
                  ? `Um = ${metrics.voltagePeak.toFixed(2)} V`
                  : undefined
              }
              onChange={(val) => onChangeParams({ ...params, voltageRms: val })}
            />

            <ParamSliderControl
              label={lang === 'ro' ? 'Frecvență ν' : 'Frequency ν'}
              unit="Hz"
              value={params.frequencyHz}
              min={10}
              max={500}
              step={unitSystem === 'scientific' ? 0.5 : 1}
              precision={1}
              secondaryText={
                unitSystem === 'scientific'
                  ? `ω = ${metrics.omega.toFixed(2)} rad/s`
                  : undefined
              }
              onChange={(val) => onChangeParams({ ...params, frequencyHz: val })}
            />

            {(params.topology === 'r-only' ||
              params.topology === 'rlc-series' ||
              params.topology === 'rlc-parallel') && (
              <ParamSliderControl
                label={lang === 'ro' ? 'Rezistență R' : 'Resistance R'}
                unit="Ω"
                value={params.resistanceOhm}
                min={2}
                max={600}
                step={unitSystem === 'scientific' ? 0.5 : 2}
                precision={1}
                secondaryText={
                  unitSystem === 'scientific'
                    ? `G = 1/R = ${(1 / Math.max(0.1, params.resistanceOhm)).toFixed(4)} S`
                    : undefined
                }
                onChange={(val) => onChangeParams({ ...params, resistanceOhm: val })}
              />
            )}

            {(params.topology === 'l-only' ||
              params.topology === 'rlc-series' ||
              params.topology === 'rlc-parallel') && (
              <ParamSliderControl
                label={lang === 'ro' ? 'Inductanță L' : 'Inductance L'}
                unit={unitSystem === 'scientific' ? 'H' : 'mH'}
                value={
                  unitSystem === 'scientific'
                    ? Number((params.inductanceMh * 1e-3).toFixed(4))
                    : params.inductanceMh
                }
                min={unitSystem === 'scientific' ? 0.001 : 1}
                max={unitSystem === 'scientific' ? 1.5 : 1500}
                step={unitSystem === 'scientific' ? 0.005 : 5}
                precision={unitSystem === 'scientific' ? 4 : 1}
                secondaryText={
                  unitSystem === 'scientific'
                    ? `XL = ωL = ${metrics.xl.toFixed(2)} Ω`
                    : undefined
                }
                onChange={(val) =>
                  onChangeParams({
                    ...params,
                    inductanceMh:
                      unitSystem === 'scientific'
                        ? Number((val * 1000).toFixed(2))
                        : val,
                  })
                }
              />
            )}

            {(params.topology === 'c-only' ||
              params.topology === 'rlc-series' ||
              params.topology === 'rlc-parallel') && (
              <ParamSliderControl
                label={lang === 'ro' ? 'Capacitate C' : 'Capacitance C'}
                unit={unitSystem === 'scientific' ? 'F' : 'μF'}
                value={
                  unitSystem === 'scientific'
                    ? Number((params.capacitanceUf * 1e-6).toFixed(6))
                    : params.capacitanceUf
                }
                min={unitSystem === 'scientific' ? 0.000001 : 1}
                max={unitSystem === 'scientific' ? 0.0005 : 500}
                step={unitSystem === 'scientific' ? 0.000001 : 1}
                precision={unitSystem === 'scientific' ? 6 : 1}
                secondaryText={
                  unitSystem === 'scientific'
                    ? `${formatSci(params.capacitanceUf * 1e-6, 3)} F | XC = ${metrics.xc.toFixed(2)} Ω`
                    : undefined
                }
                onChange={(val) =>
                  onChangeParams({
                    ...params,
                    capacitanceUf:
                      unitSystem === 'scientific'
                        ? Number((val * 1e6).toFixed(2))
                        : val,
                  })
                }
              />
            )}
          </div>
        </aside>
      </div>

      {/* Dual-Channel Oscilloscope Overlay Modal */}
      {oscOverlayOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          onClick={() => setOscOverlayOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-6xl flex justify-center">
            <DualOscilloscope
              params={params}
              metrics={metrics}
              simTimeSec={simTimeSec}
              isRunning={isRunning}
              lang={lang}
              unitSystem={unitSystem}
              playbackSpeed={playbackSpeed}
              isOverlay
              onToggleRun={onToggleRun}
              onCloseOverlay={() => setOscOverlayOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Unit System & Lab Data Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EAEEEC] dark:border-[#24342F]">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#115E4B] dark:text-[#34D399]" />
                <h2 className="font-display font-bold text-lg text-[#14201C] dark:text-[#E8EFEA]">
                  {lang === 'ro'
                    ? 'Setări unități și date simulator'
                    : 'Unit System & Simulator Settings'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28] text-[#5A6C65] dark:text-[#98ABA3] cursor-pointer"
                aria-label={lang === 'ro' ? 'Închide' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#5A6C65] dark:text-[#98ABA3]">
                {lang === 'ro'
                  ? 'Alege sistemul de unități pentru parametrii circuitului și grafice:'
                  : 'Choose unit system for circuit parameters and data readouts:'}
              </div>

              <button
                type="button"
                onClick={() => handleChangeUnitSystem('standard')}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  unitSystem === 'standard'
                    ? 'border-[#115E4B] dark:border-[#34D399] bg-[#E8F3EE] dark:bg-[#15362C]'
                    : 'border-[#DCE3DF] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] hover:border-[#9FB3AA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-[#14201C] dark:text-[#E8EFEA]">
                    {lang === 'ro'
                      ? 'Unități standard (laborator / manual)'
                      : 'Standard Lab Units'}
                  </span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white dark:bg-[#141F1C] border border-[#DCE3DF] dark:border-[#263832] text-[#115E4B] dark:text-[#34D399]">
                    mH, μF, mA, ms
                  </span>
                </div>
                <p className="text-xs text-[#4C5E57] dark:text-[#98ABA3] mt-1 leading-relaxed">
                  {lang === 'ro'
                    ? 'Submultipli uzuali din lucrările practice: inductanță în mH, capacitate în μF, curenți mici în mA, perioadă în ms.'
                    : 'Common benchtop submultiples: inductance in mH, capacitance in μF, small currents in mA, period in ms.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleChangeUnitSystem('scientific')}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  unitSystem === 'scientific'
                    ? 'border-[#115E4B] dark:border-[#34D399] bg-[#E8F3EE] dark:bg-[#15362C]'
                    : 'border-[#DCE3DF] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] hover:border-[#9FB3AA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-[#14201C] dark:text-[#E8EFEA]">
                    {lang === 'ro'
                      ? 'Unități derivate / științifice (SI pur)'
                      : 'Scientific / Derived SI Units'}
                  </span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white dark:bg-[#141F1C] border border-[#DCE3DF] dark:border-[#263832] text-[#115E4B] dark:text-[#34D399]">
                    H, F, A, s, rad
                  </span>
                </div>
                <p className="text-xs text-[#4C5E57] dark:text-[#98ABA3] mt-1 leading-relaxed">
                  {lang === 'ro'
                    ? 'Unități SI fundamentale și derivate directe (H, F, Ω, A, V, W, s, rad/s) pentru calcule complexe fără factori de conversie.'
                    : 'Direct SI units (H, F, Ω, A, V, W, s, rad/s) ready for analytical and complex calculations.'}
                </p>
              </button>

              {/* Live Parameter Preview */}
              <div className="rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#101917] p-3 space-y-1.5">
                <div className="text-[11px] font-semibold text-[#5A6C65] dark:text-[#98ABA3]">
                  {lang === 'ro'
                    ? 'Previzualizare parametri curenți:'
                    : 'Current Parameters Preview:'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono text-[#14201C] dark:text-[#E8EFEA] tabular-nums">
                  <div>U = {params.voltageRms} V</div>
                  <div>
                    ν = {params.frequencyHz} Hz
                    {unitSystem === 'scientific' ? ` (${metrics.omega.toFixed(1)} rad/s)` : ''}
                  </div>
                  <div>R = {formatOhm(params.resistanceOhm, unitSystem)}</div>
                  <div>L = {formatInductance(params.inductanceMh, unitSystem)}</div>
                  <div>C = {formatCapacitance(params.capacitanceUf, unitSystem)}</div>
                  <div>I = {formatCurrent(metrics.currentRms, unitSystem)}</div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#115E4B] dark:bg-[#197A60] hover:bg-[#0D4C3C] dark:hover:bg-[#146550] text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'ro' ? 'Aplică și închide' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Circuit Diagnostics Full Details Modal */}
      {anomalyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setAnomalyModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] max-w-xl w-full p-5 sm:p-6 shadow-xl space-y-4 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EAEEEC] dark:border-[#24342F]">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <h2 className="font-display font-bold text-lg text-[#14201C] dark:text-[#E8EFEA]">
                  {lang === 'ro'
                    ? `Diagnostic configurație circuit (${anomalies.length})`
                    : `Circuit Configuration Diagnostics (${anomalies.length})`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAnomalyModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28] text-[#5A6C65] dark:text-[#98ABA3] cursor-pointer"
                aria-label={lang === 'ro' ? 'Închide' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {anomalies.length === 0 ? (
              <div className="p-4 rounded-xl border border-[#D5E6DF] dark:border-[#244037] bg-[#F5FAF7] dark:bg-[#12201C] flex items-center gap-3 text-xs text-[#23322D] dark:text-[#D5E1DC]">
                <ShieldCheck className="w-5 h-5 text-[#115E4B] dark:text-[#34D399] shrink-0" />
                <span>
                  {lang === 'ro'
                    ? 'Configurația curentă este complet stabilă și realistă pentru analiza în curent alternativ.'
                    : 'Current configuration is completely stable and realistic for AC analysis.'}
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {anomalies.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 space-y-2 ${
                      item.severity === 'critical'
                        ? 'border-rose-300 dark:border-rose-700/80 bg-rose-50/75 dark:bg-rose-950/25'
                        : item.severity === 'warning'
                        ? 'border-amber-300 dark:border-amber-700/80 bg-amber-50/75 dark:bg-amber-950/25'
                        : 'border-sky-300 dark:border-sky-700/80 bg-sky-50/75 dark:bg-sky-950/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {item.severity === 'critical' ? (
                          <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        ) : item.severity === 'warning' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        ) : (
                          <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        )}
                        <span className="text-xs font-bold text-[#14201C] dark:text-[#E8EFEA]">
                          {lang === 'ro' ? item.titleRo : item.titleEn}
                        </span>
                      </div>
                      {item.suggestedPatch && (
                        <button
                          type="button"
                          onClick={() => {
                            handleStabilizeCircuit(item.suggestedPatch);
                            setAnomalyModalOpen(false);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#115E4B] hover:bg-[#0D4C3C] text-white text-[11px] font-semibold cursor-pointer shrink-0"
                        >
                          {lang === 'ro' ? 'Corectează' : 'Fix'}
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#3C4E47] dark:text-[#C4D3CC] leading-relaxed">
                      {lang === 'ro' ? item.descriptionRo : item.descriptionEn}
                    </p>
                    <div className="text-[11px] font-medium text-[#115E4B] dark:text-[#34D399] pt-0.5">
                      {lang === 'ro' ? 'Recomandare: ' : 'Recommendation: '}
                      {lang === 'ro' ? item.recommendationRo : item.recommendationEn}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-[#EAEEEC] dark:border-[#24342F]">
              {anomalies.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    handleStabilizeCircuit();
                    setAnomalyModalOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ro'
                      ? 'Stabilizează complet circuitul'
                      : 'Stabilize Entire Circuit'}
                  </span>
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setAnomalyModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#115E4B] dark:bg-[#197A60] hover:bg-[#0D4C3C] dark:hover:bg-[#146550] text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'ro' ? 'Închide' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step-by-step Guided Tour Overlay */}
      <GuidedTour
        isOpen={tourOpen}
        stepIndex={tourStepIndex}
        steps={EXPERIMENT_TOUR_STEPS}
        lang={lang}
        onChangeStep={handleChangeTourStep}
        onClose={handleCloseTour}
      />
    </div>
  );
};
