export type ComponentType =
  | 'source'
  | 'resistor'
  | 'bulb'
  | 'switch'
  | 'ammeter'
  | 'voltmeter'
  | 'wire';

export interface GridPoint {
  x: number;
  y: number;
}

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  label: string;
  /** Terminal A (for source: negative '-', for meters: COM '-') */
  from: GridPoint;
  /** Terminal B (for source: positive '+', for meters: '+') */
  to: GridPoint;
  /** Resistance in Ohms (for resistor, bulb, or internal r of source / ammeter) */
  resistance?: number;
  /** Electromotive force in Volts (for source) */
  emf?: number;
  /** Switch state: true = closed (conducting), false = open */
  isClosed?: boolean;
}

export interface ComponentResult {
  id: string;
  /** Voltage drop U = V(to) - V(from) in Volts */
  voltage: number;
  /** Magnitude of voltage |U| */
  voltageAbs: number;
  /** Current flowing from 'from' to 'to' in Amperes (for source: internal - to +, i.e. delivered current) */
  current: number;
  /** Magnitude of current |I| */
  currentAbs: number;
  /** Power in Watts (positive = dissipated for loads, delivered for source) */
  power: number;
  /** Active state (part of a closed powered loop) */
  isEnergized: boolean;
}

export interface KirchhoffNodeCheck {
  nodeKey: string;
  x: number;
  y: number;
  degree: number;
  sumCurrents: number;
  incoming: number;
  outgoing: number;
}

export interface CircuitSolution {
  nodeVoltages: Record<string, number>;
  components: Record<string, ComponentResult>;
  kirchhoffNodes: KirchhoffNodeCheck[];
  shortCircuit: boolean;
  shortCircuitMessage?: string;
  totalSourcePower: number;
  totalLoadPower: number;
  equivalentResistance: number | null;
  totalCurrent: number;
}

export interface TelemetrySample {
  t: number; // seconds elapsed
  totalCurrent: number;
  totalVoltage: number;
  totalPower: number;
  selectedCurrent: number;
  selectedVoltage: number;
  selectedPower: number;
}

export interface CircuitPreset {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  components: CircuitComponent[];
}

export type LessonTab =
  | 'teorie'
  | 'laborator'
  | 'grafice'
  | 'exercitii'
  | 'probleme'
  | 'evaluare';
