// Complex-number Modified Nodal Analysis (MNA) AC Circuit Solver & Utilities

export type ElementKind =
  | 'wire'
  | 'ac_source'
  | 'resistor'
  | 'inductor'
  | 'capacitor'
  | 'switch'
  | 'ammeter'
  | 'voltmeter'

export type ToolKind = 'select' | ElementKind | 'oscilloscope'

export type ScopeProbePort = 'ch1Positive' | 'ch1Negative' | 'ch2Positive' | 'ch2Negative'
export const OSCILLOSCOPE_ID = 'oscilloscope-device'

export interface OscilloscopeDevice {
  x: number
  y: number
  rotation: 0 | 90 | 180 | 270
  ch1Positive: string | null
  ch1Negative: string | null
  ch2Positive: string | null
  ch2Negative: string | null
}

export interface ScopeChannelReading {
  connected: boolean
  rms: number
  phase: number
}

export type PresetId = 'rlc-series' | 'rlc-parallel' | 'rc-series' | 'rl-series' | 'empty'

export interface CircuitElement {
  id: string
  kind: ElementKind
  label: string
  n1: string // "gx,gy"
  n2: string // "gx,gy"
  value: number // U[V] for source, R[Ω] for resistor, L[H] for inductor, C[F] for capacitor
  frequency?: number // Hz, for ac_source
  closed?: boolean // for switch
}

export interface Complex {
  re: number
  im: number
}

export interface ElementMeasurement {
  id: string
  voltageRms: number
  voltagePhase: number // rad
  currentRms: number
  currentPhase: number // rad
  reactance: number // Ω (signed: +XL, -XC, 0 for R)
  impedance: number // Ω
  activePower: number // W
  reactivePower: number // var
  apparentPower: number // VA
}

export interface CircuitSolution {
  hasSource: boolean
  isClosedLoop: boolean
  frequency: number
  omega: number
  sourceVoltage: number
  totalCurrent: number
  totalPhase: number // φ = φ_u - φ_i (rad); >0 inductive, <0 capacitive
  equivalentImpedance: number
  totalResistance: number
  totalXL: number
  totalXC: number
  activePower: number
  reactivePower: number
  apparentPower: number
  powerFactor: number
  resonanceFreq: number | null
  isResonant: boolean
  measurements: Record<string, ElementMeasurement>
  nodeVoltages: Record<string, Complex>
}

// Complex arithmetic helpers
const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im })
const cSub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im })
const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
})
const cDiv = (a: Complex, b: Complex): Complex => {
  const denom = b.re * b.re + b.im * b.im
  if (denom < 1e-24) return { re: 0, im: 0 }
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  }
}
const cAbs = (a: Complex): number => Math.hypot(a.re, a.im)
const cArg = (a: Complex): number => Math.atan2(a.im, a.re)

function solveComplexLinearSystem(A: Complex[][], b: Complex[]): Complex[] | null {
  const n = b.length
  if (n === 0) return []
  const M = A.map((row, i) => [...row.map(c => ({ ...c })), { ...b[i] }])

  for (let col = 0; col < n; col++) {
    let pivot = col
    let maxAbs = cAbs(M[col][col])
    for (let row = col + 1; row < n; row++) {
      const val = cAbs(M[row][col])
      if (val > maxAbs) {
        maxAbs = val
        pivot = row
      }
    }
    if (maxAbs < 1e-14) continue
    if (pivot !== col) {
      const tmp = M[col]
      M[col] = M[pivot]
      M[pivot] = tmp
    }
    const diag = M[col][col]
    for (let row = col + 1; row < n; row++) {
      const factor = cDiv(M[row][col], diag)
      if (cAbs(factor) === 0) continue
      for (let k = col; k <= n; k++) {
        M[row][k] = cSub(M[row][k], cMul(factor, M[col][k]))
      }
    }
  }

  const x: Complex[] = Array.from({ length: n }, () => ({ re: 0, im: 0 }))
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n]
    for (let j = i + 1; j < n; j++) {
      sum = cSub(sum, cMul(M[i][j], x[j]))
    }
    x[i] = cAbs(M[i][i]) > 1e-14 ? cDiv(sum, M[i][i]) : { re: 0, im: 0 }
  }
  return x
}

/** Distributes the already-solved branch currents across ideal wires/meters/switches.
 * Equal unit conductance is used only to choose a stable display flow where ideal
 * parallel paths make the physical current division indeterminate. It does not
 * affect the MNA solution. */
function calculateIdealConnectionCurrents(
  elements: CircuitElement[],
  branchCurrents: Map<string, Complex>
): Map<string, Complex> {
  const zero: Complex = { re: 0, im: 0 }
  const idealEdges = elements.filter(
    el => el.kind === 'wire' || el.kind === 'ammeter' || (el.kind === 'switch' && el.closed !== false)
  )
  const currents = new Map(idealEdges.map(edge => [edge.id, { ...zero }]))
  const edgesByNode = new Map<string, CircuitElement[]>()
  const externalCurrent = new Map<string, Complex>()
  const addCurrent = (node: string, value: Complex) => {
    const current = externalCurrent.get(node) ?? { ...zero }
    externalCurrent.set(node, cAdd(current, value))
  }

  for (const edge of idealEdges) {
    if (edge.n1 === edge.n2) continue
    edgesByNode.set(edge.n1, [...(edgesByNode.get(edge.n1) ?? []), edge])
    edgesByNode.set(edge.n2, [...(edgesByNode.get(edge.n2) ?? []), edge])
  }

  for (const el of elements) {
    if (
      el.kind === 'wire' ||
      el.kind === 'ammeter' ||
      (el.kind === 'switch' && el.closed !== false) ||
      el.kind === 'voltmeter' ||
      el.kind === 'switch'
    ) continue
    const current = branchCurrents.get(el.id) ?? zero
    addCurrent(el.n1, current)
    addCurrent(el.n2, { re: -current.re, im: -current.im })
  }

  const visited = new Set<string>()
  for (const start of edgesByNode.keys()) {
    if (visited.has(start)) continue
    const nodes: string[] = []
    const componentEdges = new Map<string, CircuitElement>()
    const queue = [start]
    visited.add(start)
    while (queue.length) {
      const node = queue.shift()!
      nodes.push(node)
      for (const edge of edgesByNode.get(node) ?? []) {
        componentEdges.set(edge.id, edge)
        const other = edge.n1 === node ? edge.n2 : edge.n1
        if (!visited.has(other)) {
          visited.add(other)
          queue.push(other)
        }
      }
    }

    const reference = nodes[0]
    const unknownNodes = nodes.slice(1)
    const indices = new Map(unknownNodes.map((node, index) => [node, index]))
    const matrix: Complex[][] = unknownNodes.map(() =>
      unknownNodes.map(() => ({ ...zero }))
    )
    const rhs = unknownNodes.map(node => {
      const injection = externalCurrent.get(node) ?? zero
      return { re: -injection.re, im: -injection.im }
    })

    for (const edge of componentEdges.values()) {
      const i1 = indices.get(edge.n1)
      const i2 = indices.get(edge.n2)
      if (i1 !== undefined) matrix[i1][i1].re += 1
      if (i2 !== undefined) matrix[i2][i2].re += 1
      if (i1 !== undefined && i2 !== undefined) {
        matrix[i1][i2].re -= 1
        matrix[i2][i1].re -= 1
      }
    }

    const solved = solveComplexLinearSystem(matrix, rhs) ?? unknownNodes.map(() => ({ ...zero }))
    const potentials = new Map<string, Complex>([[reference, zero]])
    unknownNodes.forEach((node, index) => potentials.set(node, solved[index]))
    for (const edge of componentEdges.values()) {
      const v1 = potentials.get(edge.n1) ?? zero
      const v2 = potentials.get(edge.n2) ?? zero
      currents.set(edge.id, cSub(v1, v2))
    }
  }

  return currents
}

export function solveCircuitMNA(
  elements: CircuitElement[],
  overrideFreq?: number
): CircuitSolution {
  const sources = elements.filter(e => e.kind === 'ac_source')
  const primarySource = sources[0]
  const frequency = overrideFreq ?? primarySource?.frequency ?? 50
  const omega = 2 * Math.PI * Math.max(0.1, frequency)

  const emptyMeasurements: Record<string, ElementMeasurement> = {}
  for (const el of elements) {
    emptyMeasurements[el.id] = {
      id: el.id,
      voltageRms: 0,
      voltagePhase: 0,
      currentRms: 0,
      currentPhase: 0,
      reactance: 0,
      impedance: 0,
      activePower: 0,
      reactivePower: 0,
      apparentPower: 0,
    }
  }

  // Estimate resonance frequency from active L and C in circuit
  const inductors = elements.filter(e => e.kind === 'inductor' && e.value > 0)
  const capacitors = elements.filter(e => e.kind === 'capacitor' && e.value > 0)
  let resonanceFreq: number | null = null
  if (inductors.length > 0 && capacitors.length > 0) {
    // Use primary L and C (or total L, C) for f0 estimate
    const lEff = inductors.reduce((s, e) => s + e.value, 0)
    const cEff = capacitors.reduce((s, e) => s + e.value, 0) / (capacitors.length > 1 ? capacitors.length * capacitors.length : 1)
    if (lEff > 0 && cEff > 0) {
      resonanceFreq = 1 / (2 * Math.PI * Math.sqrt(inductors[0].value * capacitors[0].value))
      if (inductors.length === 1 && capacitors.length === 1) {
        resonanceFreq = 1 / (2 * Math.PI * Math.sqrt(inductors[0].value * capacitors[0].value))
      } else {
        resonanceFreq = 1 / (2 * Math.PI * Math.sqrt(lEff * cEff))
      }
    }
  }

  if (!primarySource) {
    return {
      hasSource: false,
      isClosedLoop: false,
      frequency,
      omega,
      sourceVoltage: 0,
      totalCurrent: 0,
      totalPhase: 0,
      equivalentImpedance: 0,
      totalResistance: 0,
      totalXL: 0,
      totalXC: 0,
      activePower: 0,
      reactivePower: 0,
      apparentPower: 0,
      powerFactor: 1,
      resonanceFreq,
      isResonant: false,
      measurements: emptyMeasurements,
      nodeVoltages: {},
    }
  }

  // Union-Find for ideal conductors: wire, closed switch, ammeter
  const parent = new Map<string, string>()
  const find = (x: string): string => {
    if (!parent.has(x)) parent.set(x, x)
    let p = parent.get(x)!
    if (p !== x) {
      p = find(p)
      parent.set(x, p)
    }
    return p
  }
  const union = (a: string, b: string) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent.set(ra, rb)
  }

  for (const el of elements) {
    find(el.n1)
    find(el.n2)
    if (
      el.kind === 'wire' ||
      el.kind === 'ammeter' ||
      (el.kind === 'switch' && el.closed !== false)
    ) {
      union(el.n1, el.n2)
    }
  }

  const groundRoot = find(primarySource.n2)
  const superNodes = Array.from(new Set(Array.from(parent.keys()).map(find))).filter(
    r => r !== groundRoot
  )
  const nodeIndex = new Map<string, number>()
  superNodes.forEach((r, idx) => nodeIndex.set(r, idx))

  const numNodes = superNodes.length
  const numSources = sources.length
  const size = numNodes + numSources

  const A: Complex[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({ re: 0, im: 0 }))
  )
  const b: Complex[] = Array.from({ length: size }, () => ({ re: 0, im: 0 }))

  // Tiny conductance to ground to prevent singular matrices on floating islands
  for (let i = 0; i < numNodes; i++) {
    A[i][i].re += 1e-9
  }

  const stampAdmittance = (n1: string, n2: string, y: Complex) => {
    const r1 = find(n1)
    const r2 = find(n2)
    if (r1 === r2) return
    const i1 = nodeIndex.get(r1)
    const i2 = nodeIndex.get(r2)
    if (i1 !== undefined) A[i1][i1] = cAdd(A[i1][i1], y)
    if (i2 !== undefined) A[i2][i2] = cAdd(A[i2][i2], y)
    if (i1 !== undefined && i2 !== undefined) {
      A[i1][i2] = cSub(A[i1][i2], y)
      A[i2][i1] = cSub(A[i2][i1], y)
    }
  }

  for (const el of elements) {
    if (el.kind === 'resistor') {
      const r = Math.max(0.01, el.value)
      stampAdmittance(el.n1, el.n2, { re: 1 / r, im: 0 })
    } else if (el.kind === 'inductor') {
      const xl = omega * Math.max(1e-6, el.value)
      const y = cDiv({ re: 1, im: 0 }, { re: 1e-4, im: xl })
      stampAdmittance(el.n1, el.n2, y)
    } else if (el.kind === 'capacitor') {
      const c = Math.max(1e-9, el.value)
      stampAdmittance(el.n1, el.n2, { re: 1e-9, im: omega * c })
    }
  }

  sources.forEach((src, sIdx) => {
    const row = numNodes + sIdx
    const r1 = find(src.n1)
    const r2 = find(src.n2)
    const i1 = nodeIndex.get(r1)
    const i2 = nodeIndex.get(r2)
    if (i1 !== undefined) {
      A[i1][row].re += 1
      A[row][i1].re += 1
    }
    if (i2 !== undefined) {
      A[i2][row].re -= 1
      A[row][i2].re -= 1
    }
    b[row] = { re: src.value, im: 0 }
  })

  const x = solveComplexLinearSystem(A, b)
  if (!x) {
    return {
      hasSource: true,
      isClosedLoop: false,
      frequency,
      omega,
      sourceVoltage: primarySource.value,
      totalCurrent: 0,
      totalPhase: 0,
      equivalentImpedance: 0,
      totalResistance: 0,
      totalXL: 0,
      totalXC: 0,
      activePower: 0,
      reactivePower: 0,
      apparentPower: 0,
      powerFactor: 1,
      resonanceFreq,
      isResonant: false,
      measurements: emptyMeasurements,
      nodeVoltages: {},
    }
  }

  const getNodeV = (n: string): Complex => {
    const r = find(n)
    if (r === groundRoot) return { re: 0, im: 0 }
    const idx = nodeIndex.get(r)
    return idx !== undefined ? x[idx] : { re: 0, im: 0 }
  }

  const nodeVoltages: Record<string, Complex> = {}
  for (const el of elements) {
    nodeVoltages[el.n1] = getNodeV(el.n1)
    nodeVoltages[el.n2] = getNodeV(el.n2)
  }

  // Primary source current: in MNA stamp, I_s flows from n2 -> n1 inside source, so -I_s leaves n1
  const rawIs = x[numNodes]
  const iOut: Complex = { re: -rawIs.re, im: -rawIs.im }
  const totalCurrent = cAbs(iOut)
  const isClosedLoop = totalCurrent > 1e-5
  const totalPhase = isClosedLoop ? -cArg(iOut) : 0 // φ = φ_u(0) - φ_i
  const sourceVoltage = primarySource.value
  const equivalentImpedance = isClosedLoop ? sourceVoltage / totalCurrent : 0

  let totalR = 0
  let totalXL = 0
  let totalXC = 0
  const branchCurrents = new Map<string, Complex>()

  // Compute branch current through ammeters via KCL on connected components or adjacent elements
  for (const el of elements) {
    const v1 = getNodeV(el.n1)
    const v2 = getNodeV(el.n2)
    const dv = cSub(v1, v2)
    const vRms = cAbs(dv)
    const vPhase = cArg(dv)

    let current: Complex = { re: 0, im: 0 }
    let reactance = 0
    let impedance = 0

    if (el.kind === 'resistor') {
      const r = Math.max(0.01, el.value)
      current = { re: dv.re / r, im: dv.im / r }
      impedance = r
      totalR += r
    } else if (el.kind === 'inductor') {
      const xl = omega * Math.max(1e-6, el.value)
      current = cDiv(dv, { re: 1e-4, im: xl })
      reactance = xl
      impedance = xl
      totalXL += xl
    } else if (el.kind === 'capacitor') {
      const c = Math.max(1e-9, el.value)
      const xc = 1 / (omega * c)
      current = cMul(dv, { re: 0, im: omega * c })
      reactance = -xc
      impedance = xc
      totalXC += xc
    } else if (el.kind === 'ac_source') {
      current = iOut
      impedance = equivalentImpedance
    }

    branchCurrents.set(el.id, current)

    const iRms = cAbs(current)
    const iPhase = cArg(current)
    const sApp = vRms * iRms
    const dPhi = vPhase - iPhase
    const pAct = sApp * Math.cos(dPhi)
    const qReact = sApp * Math.sin(dPhi)

    emptyMeasurements[el.id] = {
      id: el.id,
      voltageRms: vRms,
      voltagePhase: vPhase,
      currentRms: iRms,
      currentPhase: iPhase,
      reactance,
      impedance,
      activePower: pAct,
      reactivePower: qReact,
      apparentPower: sApp,
    }
  }

  // Estimate ammeter currents by finding non-short elements attached to ammeter's terminal side
  for (const el of elements) {
    if (el.kind === 'ammeter') {
      // Find elements directly sharing n1 or n2 (or same supernode excluding across the ammeter)
      // Simple & exact: temporarily split ammeter? Even simpler: check if ammeter is on source branch or a component branch
      const adj = elements.filter(
        other =>
          other.id !== el.id &&
          (other.kind === 'resistor' || other.kind === 'inductor' || other.kind === 'capacitor' || other.kind === 'ac_source') &&
          (other.n1 === el.n2 || other.n2 === el.n1 || other.n1 === el.n1 || other.n2 === el.n2)
      )
      if (adj.length === 1) {
        const m = emptyMeasurements[adj[0].id]
        emptyMeasurements[el.id].currentRms = m.currentRms
        emptyMeasurements[el.id].currentPhase = m.currentPhase
      } else {
        // Fallback to total current if on main bus
        emptyMeasurements[el.id].currentRms = totalCurrent
        emptyMeasurements[el.id].currentPhase = -totalPhase
      }
    }
  }

  // Ideal conductors share a potential in MNA, so their individual currents are
  // recovered from KCL for display. This makes open-ended wire branches carry 0 A.
  const idealCurrents = calculateIdealConnectionCurrents(elements, branchCurrents)
  for (const [id, current] of idealCurrents) {
    emptyMeasurements[id].currentRms = cAbs(current)
    emptyMeasurements[id].currentPhase = cArg(current)
  }

  const apparentPower = sourceVoltage * totalCurrent
  const activePower = apparentPower * Math.cos(totalPhase)
  const reactivePower = apparentPower * Math.sin(totalPhase)
  const powerFactor = apparentPower > 1e-6 ? Math.abs(Math.cos(totalPhase)) : 1

  const isResonant =
    isClosedLoop &&
    resonanceFreq !== null &&
    inductors.length > 0 &&
    capacitors.length > 0 &&
    (Math.abs(frequency - resonanceFreq) / resonanceFreq < 0.025 || Math.abs(totalPhase) < 0.035)

  return {
    hasSource: true,
    isClosedLoop,
    frequency,
    omega,
    sourceVoltage,
    totalCurrent,
    totalPhase,
    equivalentImpedance,
    totalResistance: totalR,
    totalXL,
    totalXC,
    activePower,
    reactivePower,
    apparentPower,
    powerFactor,
    resonanceFreq,
    isResonant,
    measurements: emptyMeasurements,
    nodeVoltages,
  }
}

export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0'
  return value.toFixed(decimals).replace('.', ',')
}

export function formatInductance(henry: number): string {
  if (henry >= 1) return `${formatNumber(henry, 2)} H`
  return `${formatNumber(henry * 1000, 0)} mH`
}

export function formatCapacitance(farad: number): string {
  if (farad >= 1e-3) return `${formatNumber(farad * 1000, 2)} mF`
  return `${formatNumber(farad * 1e6, 0)} µF`
}

export function formatImpedance(ohm: number): string {
  if (ohm >= 1000) return `${formatNumber(ohm / 1000, 2)} kΩ`
  return `${formatNumber(ohm, 1)} Ω`
}
