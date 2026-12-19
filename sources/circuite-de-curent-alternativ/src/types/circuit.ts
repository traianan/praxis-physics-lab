export type Language = 'ro' | 'en';

export type MainTab = 'experiment' | 'theory' | 'problems' | 'quiz' | 'designer';

export type CircuitTopology =
  | 'rlc-series'
  | 'r-only'
  | 'c-only'
  | 'l-only'
  | 'rlc-parallel';

export type RegimeType = 'inductive' | 'capacitive' | 'resonance' | 'resistive' | 'open';

export type UnitSystem = 'standard' | 'scientific';

export interface SimulationParams {
  topology: CircuitTopology;
  voltageRms: number; // U (V)
  frequencyHz: number; // ν (Hz)
  resistanceOhm: number; // R (Ω)
  inductanceMh: number; // L (mH)
  capacitanceUf: number; // C (μF)
  isOpenCircuit: boolean;
}

export interface ComputedMetrics {
  omega: number; // ω (rad/s)
  xl: number; // X_L (Ω)
  xc: number; // X_C (Ω)
  impedance: number; // Z (Ω)
  currentRms: number; // I (A)
  currentPeak: number; // I_m (A)
  voltagePeak: number; // U_m (V)
  phaseRad: number; // φ = φ_u - φ_i (rad)
  phaseDeg: number; // φ (degrees)
  uR: number; // U_R (V)
  uL: number; // U_L (V)
  uC: number; // U_C (V)
  iR: number; // I_R (A)
  iL: number; // I_L (A)
  iC: number; // I_C (A)
  activePowerW: number; // P (W)
  reactivePowerVar: number; // P_r (VAR)
  apparentPowerVa: number; // P_a (VA)
  powerFactor: number; // cos φ
  resonanceFreqHz: number; // ν_0 (Hz)
  thomsonPeriodMs: number; // T_0 (ms)
  qualityFactor: number | null; // Q, only defined for RLC topologies
  characteristicImpedance: number; // Z_0 (Ω)
  regime: RegimeType;
}

export interface InstantaneousSample {
  timeMs: number;
  omegaT: number;
  u: number;
  i: number;
  uR: number;
  uL: number;
  uC: number;
  p: number;
}

export interface RecordedMeasurement {
  id: string;
  timestamp: string;
  topology: CircuitTopology;
  rOhm: number;
  lMh: number;
  cUf: number;
  freqHz: number;
  uV: number;
  xlOhm: number;
  xcOhm: number;
  zCalcOhm: number;
  iMa: number;
  zExpOhm: number;
  phaseDeg: number;
  powerW: number;
  cosPhi: number;
}

export interface SolvedExercise {
  id: string;
  code: string;
  titleRo: string;
  titleEn: string;
  statementRo: string;
  statementEn: string;
  stepsRo: string[];
  stepsEn: string[];
  resultsRo: string[];
  resultsEn: string[];
  preset: SimulationParams;
}

export interface QuizQuestion {
  id: string;
  type: 'choice' | 'numeric';
  topicRo: string;
  topicEn: string;
  questionRo: string;
  questionEn: string;
  optionsRo?: string[];
  optionsEn?: string[];
  correctIndex?: number;
  correctNumeric?: number;
  tolerance?: number;
  unit?: string;
  explanationRo: string;
  explanationEn: string;
}

export type AnomalySeverity = 'info' | 'warning' | 'critical';

export interface CircuitAnomaly {
  id: string;
  severity: AnomalySeverity;
  titleRo: string;
  titleEn: string;
  descriptionRo: string;
  descriptionEn: string;
  recommendationRo: string;
  recommendationEn: string;
  suggestedPatch?: Partial<SimulationParams>;
}

export type NonlinearLoadMode =
  | 'linear'
  | 'magnetic-core'
  | 'rectifier-diode'
  | 'phase-switch';

export interface HarmonicBin {
  order: number; // 0 = DC, 1 = fundamental, 2..11 = harmonics
  freqHz: number;
  amplitudePeakA: number;
  amplitudeRmsA: number;
  percentOfFund: number;
  isEven: boolean;
}

export interface SpectrumAnalysisResult {
  harmonics: HarmonicBin[]; // orders 0..11
  fundamentalRmsA: number;
  totalRmsA: number;
  thdPercent: number;
  distortionFactor: number;
  truePowerFactor: number;
  waveformPoints: Array<{ omegaT: number; iDistorted: number; iFundamental: number }>;
}
