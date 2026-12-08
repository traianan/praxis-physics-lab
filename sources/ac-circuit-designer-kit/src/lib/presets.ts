import type { CircuitElement, PresetId } from './physics'

export interface PresetDefinition {
  id: PresetId
  name: string
  description: string
  elements: CircuitElement[]
}

export const PRESETS: PresetDefinition[] = [
  {
    id: 'rlc-series',
    name: 'RLC serie',
    description: 'Circuit RLC serie cu rezonanță de tensiune la f₀ ≈ 50,3 Hz',
    elements: [
      { id: 's1', kind: 'ac_source', label: 'Sursă AC', n1: '1,1', n2: '1,3', value: 12, frequency: 65 },
      { id: 'k1', kind: 'switch', label: 'K₁', n1: '1,1', n2: '2,1', value: 0, closed: true },
      { id: 'a1', kind: 'ammeter', label: 'A₁', n1: '2,1', n2: '3,1', value: 0 },
      { id: 'r1', kind: 'resistor', label: 'R₁', n1: '3,1', n2: '5,1', value: 50 },
      { id: 'l1', kind: 'inductor', label: 'L₁', n1: '5,1', n2: '7,1', value: 0.1 },
      { id: 'w1', kind: 'wire', label: 'Fir', n1: '7,1', n2: '7,3', value: 0 },
      { id: 'c1', kind: 'capacitor', label: 'C₁', n1: '7,3', n2: '4,3', value: 100e-6 },
      { id: 'w2', kind: 'wire', label: 'Fir', n1: '4,3', n2: '1,3', value: 0 },
      { id: 'w3', kind: 'wire', label: 'Fir', n1: '4,3', n2: '4,4', value: 0 },
      { id: 'w4', kind: 'wire', label: 'Fir', n1: '7,3', n2: '7,4', value: 0 },
      { id: 'v1', kind: 'voltmeter', label: 'V_C', n1: '4,4', n2: '7,4', value: 0 },
    ],
  },
  {
    id: 'rlc-parallel',
    name: 'RLC paralel',
    description: 'Circuit RLC paralel cu rezonanță de curent la f₀ ≈ 50,3 Hz',
    elements: [
      { id: 's1', kind: 'ac_source', label: 'Sursă AC', n1: '1,1', n2: '1,3', value: 12, frequency: 65 },
      { id: 'k1', kind: 'switch', label: 'K₁', n1: '1,1', n2: '2,1', value: 0, closed: true },
      { id: 'a1', kind: 'ammeter', label: 'A_tot', n1: '2,1', n2: '3,1', value: 0 },
      { id: 'w_top1', kind: 'wire', label: 'Fir', n1: '3,1', n2: '5,1', value: 0 },
      { id: 'w_top2', kind: 'wire', label: 'Fir', n1: '5,1', n2: '7,1', value: 0 },
      { id: 'w_bot0', kind: 'wire', label: 'Fir', n1: '1,3', n2: '3,3', value: 0 },
      { id: 'w_bot1', kind: 'wire', label: 'Fir', n1: '3,3', n2: '5,3', value: 0 },
      { id: 'w_bot2', kind: 'wire', label: 'Fir', n1: '5,3', n2: '7,3', value: 0 },
      { id: 'r1', kind: 'resistor', label: 'R₁', n1: '3,1', n2: '3,3', value: 60 },
      { id: 'l1', kind: 'inductor', label: 'L₁', n1: '5,1', n2: '5,3', value: 0.1 },
      { id: 'c1', kind: 'capacitor', label: 'C₁', n1: '7,1', n2: '7,3', value: 100e-6 },
      { id: 'w_v1', kind: 'wire', label: 'Fir', n1: '7,1', n2: '8,1', value: 0 },
      { id: 'w_v2', kind: 'wire', label: 'Fir', n1: '7,3', n2: '8,3', value: 0 },
      { id: 'v1', kind: 'voltmeter', label: 'V₁', n1: '8,1', n2: '8,3', value: 0 },
    ],
  },
  {
    id: 'rc-series',
    name: 'Circuit RC',
    description: 'Circuit RC serie — curentul precede tensiunea (defazaj capacitiv)',
    elements: [
      { id: 's1', kind: 'ac_source', label: 'Sursă AC', n1: '1,1', n2: '1,3', value: 12, frequency: 50 },
      { id: 'k1', kind: 'switch', label: 'K₁', n1: '1,1', n2: '2,1', value: 0, closed: true },
      { id: 'a1', kind: 'ammeter', label: 'A₁', n1: '2,1', n2: '3,1', value: 0 },
      { id: 'r1', kind: 'resistor', label: 'R₁', n1: '3,1', n2: '6,1', value: 80 },
      { id: 'w1', kind: 'wire', label: 'Fir', n1: '6,1', n2: '6,3', value: 0 },
      { id: 'c1', kind: 'capacitor', label: 'C₁', n1: '6,3', n2: '3,3', value: 47e-6 },
      { id: 'w2', kind: 'wire', label: 'Fir', n1: '3,3', n2: '1,3', value: 0 },
    ],
  },
  {
    id: 'rl-series',
    name: 'Circuit RL',
    description: 'Circuit RL serie — curentul întârzie față de tensiune (defazaj inductiv)',
    elements: [
      { id: 's1', kind: 'ac_source', label: 'Sursă AC', n1: '1,1', n2: '1,3', value: 12, frequency: 50 },
      { id: 'k1', kind: 'switch', label: 'K₁', n1: '1,1', n2: '2,1', value: 0, closed: true },
      { id: 'a1', kind: 'ammeter', label: 'A₁', n1: '2,1', n2: '3,1', value: 0 },
      { id: 'r1', kind: 'resistor', label: 'R₁', n1: '3,1', n2: '6,1', value: 50 },
      { id: 'w1', kind: 'wire', label: 'Fir', n1: '6,1', n2: '6,3', value: 0 },
      { id: 'l1', kind: 'inductor', label: 'L₁', n1: '6,3', n2: '3,3', value: 0.16 },
      { id: 'w2', kind: 'wire', label: 'Fir', n1: '3,3', n2: '1,3', value: 0 },
    ],
  },
  {
    id: 'empty',
    name: 'Tablă goală',
    description: 'Construiește propriul circuit AC folosind trusa de scule',
    elements: [],
  },
]
