import {
  CircuitAnomaly,
  CircuitTopology,
  ComputedMetrics,
  HarmonicBin,
  InstantaneousSample,
  NonlinearLoadMode,
  RegimeType,
  SimulationParams,
  SpectrumAnalysisResult,
  UnitSystem,
} from '../types/circuit';

const SQRT2 = Math.SQRT2;

export function computeCircuitMetrics(params: SimulationParams): ComputedMetrics {
  const {
    topology,
    voltageRms,
    frequencyHz,
    resistanceOhm,
    inductanceMh,
    capacitanceUf,
    isOpenCircuit,
  } = params;

  const U = Math.max(0, voltageRms);
  const freq = Math.max(0.1, frequencyHz);
  const omega = 2 * Math.PI * freq;
  const R = Math.max(0.1, resistanceOhm);
  const L = Math.max(1e-6, inductanceMh * 1e-3); // H
  const C = Math.max(1e-9, capacitanceUf * 1e-6); // F

  const xl = omega * L;
  const xc = 1 / (omega * C);
  const resonanceFreqHz = 1 / (2 * Math.PI * Math.sqrt(L * C));
  const thomsonPeriodMs = 2 * Math.PI * Math.sqrt(L * C) * 1000;
  const characteristicImpedance = Math.sqrt(L / C);
  const qualityFactor = topology === 'rlc-series'
    ? characteristicImpedance / R
    : topology === 'rlc-parallel'
      ? R / characteristicImpedance
      : null;

  if (isOpenCircuit) {
    return {
      omega,
      xl,
      xc,
      impedance: Infinity,
      currentRms: 0,
      currentPeak: 0,
      voltagePeak: U * SQRT2,
      phaseRad: 0,
      phaseDeg: 0,
      uR: 0,
      uL: 0,
      uC: 0,
      iR: 0,
      iL: 0,
      iC: 0,
      activePowerW: 0,
      reactivePowerVar: 0,
      apparentPowerVa: 0,
      powerFactor: 1,
      resonanceFreqHz,
      thomsonPeriodMs,
      qualityFactor,
      characteristicImpedance,
      regime: 'open',
    };
  }

  let impedance = R;
  let phaseRad = 0;
  let currentRms = 0;
  let uR = 0;
  let uL = 0;
  let uC = 0;
  let iR = 0;
  let iL = 0;
  let iC = 0;
  let regime: RegimeType = 'resistive';

  if (topology === 'r-only') {
    impedance = R;
    phaseRad = 0;
    currentRms = U / impedance;
    uR = U;
    iR = currentRms;
    regime = 'resistive';
  } else if (topology === 'c-only') {
    impedance = xc;
    phaseRad = -Math.PI / 2;
    currentRms = U / impedance;
    uC = U;
    iC = currentRms;
    regime = 'capacitive';
  } else if (topology === 'l-only') {
    impedance = xl;
    phaseRad = Math.PI / 2;
    currentRms = U / impedance;
    uL = U;
    iL = currentRms;
    regime = 'inductive';
  } else if (topology === 'rlc-series') {
    const netX = xl - xc;
    impedance = Math.sqrt(R * R + netX * netX);
    phaseRad = Math.atan2(netX, R);
    currentRms = U / impedance;
    uR = currentRms * R;
    uL = currentRms * xl;
    uC = currentRms * xc;
    iR = currentRms;
    iL = currentRms;
    iC = currentRms;

    if (Math.abs(phaseRad) < 0.015) {
      regime = 'resonance';
    } else if (netX > 0) {
      regime = 'inductive';
    } else {
      regime = 'capacitive';
    }
  } else {
    // rlc-parallel
    const g = 1 / R;
    const bL = 1 / xl;
    const bC = 1 / xc;
    const netB = bL - bC; // inductive susceptance minus capacitive susceptance
    const y = Math.sqrt(g * g + netB * netB);
    impedance = 1 / y;
    // φ = φ_u - φ_i: positive when inductive (I_L > I_C), negative when capacitive (I_C > I_L)
    phaseRad = Math.atan2(netB, g);
    currentRms = U * y;
    uR = U;
    uL = U;
    uC = U;
    iR = U / R;
    iL = U / xl;
    iC = U / xc;

    if (Math.abs(phaseRad) < 0.015) {
      regime = 'resonance';
    } else if (iL > iC) {
      regime = 'inductive';
    } else {
      regime = 'capacitive';
    }
  }

  const phaseDeg = (phaseRad * 180) / Math.PI;
  const voltagePeak = U * SQRT2;
  const currentPeak = currentRms * SQRT2;
  const powerFactor = Math.cos(phaseRad);
  const apparentPowerVa = U * currentRms;
  const activePowerW = apparentPowerVa * powerFactor;
  const reactivePowerVar = apparentPowerVa * Math.sin(phaseRad);

  return {
    omega,
    xl,
    xc,
    impedance,
    currentRms,
    currentPeak,
    voltagePeak,
    phaseRad,
    phaseDeg,
    uR,
    uL,
    uC,
    iR,
    iL,
    iC,
    activePowerW,
    reactivePowerVar,
    apparentPowerVa,
    powerFactor,
    resonanceFreqHz,
    thomsonPeriodMs,
    qualityFactor,
    characteristicImpedance,
    regime,
  };
}

export function generateWaveformSamples(
  params: SimulationParams,
  metrics: ComputedMetrics,
  numCycles = 2,
  pointsCount = 120
): InstantaneousSample[] {
  const periodSec = 1 / Math.max(0.1, params.frequencyHz);
  const totalTimeSec = periodSec * numCycles;
  const samples: InstantaneousSample[] = [];

  for (let idx = 0; idx <= pointsCount; idx++) {
    const t = (idx / pointsCount) * totalTimeSec;
    const wt = metrics.omega * t;
    const u = metrics.voltagePeak * Math.sin(wt);
    const i = params.isOpenCircuit
      ? 0
      : metrics.currentPeak * Math.sin(wt - metrics.phaseRad);

    let uR = 0;
    let uL = 0;
    let uC = 0;

    if (!params.isOpenCircuit) {
      if (params.topology === 'rlc-parallel') {
        uR = params.resistanceOhm > 0 ? u : 0;
        uL = u;
        uC = u;
      } else if (params.topology === 'r-only') {
        uR = u;
      } else if (params.topology === 'c-only') {
        uC = u;
      } else if (params.topology === 'l-only') {
        uL = u;
      } else {
        uR = metrics.uR * SQRT2 * Math.sin(wt - metrics.phaseRad);
        uL = metrics.uL * SQRT2 * Math.sin(wt - metrics.phaseRad + Math.PI / 2);
        uC = metrics.uC * SQRT2 * Math.sin(wt - metrics.phaseRad - Math.PI / 2);
      }
    }

    samples.push({
      timeMs: t * 1000,
      omegaT: wt,
      u,
      i,
      uR,
      uL,
      uC,
      p: u * i,
    });
  }

  return samples;
}

export function computeResonanceCurve(
  params: SimulationParams,
  minFreq: number,
  maxFreq: number,
  steps = 80
): Array<{ freqHz: number; currentRms: number; impedance: number }> {
  const pts: Array<{ freqHz: number; currentRms: number; impedance: number }> = [];
  for (let k = 0; k <= steps; k++) {
    const f = minFreq + ((maxFreq - minFreq) * k) / steps;
    const m = computeCircuitMetrics({ ...params, frequencyHz: f, isOpenCircuit: false });
    pts.push({
      freqHz: f,
      currentRms: m.currentRms,
      impedance: m.impedance,
    });
  }
  return pts;
}

export function formatSci(val: number, sigFigs = 3): string {
  if (!Number.isFinite(val)) return '∞';
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e-2 && abs < 1e4) {
    return Number(val.toPrecision(sigFigs + 1)).toString();
  }
  const exp = Math.floor(Math.log10(abs));
  const mant = val / Math.pow(10, exp);
  const supMap: Record<string, string> = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  const expStr = String(exp)
    .split('')
    .map((ch) => supMap[ch] ?? ch)
    .join('');
  return `${mant.toFixed(Math.max(1, sigFigs - 1))}×10${expStr}`;
}

export function formatCurrent(amps: number, unitSystem: UnitSystem = 'standard'): string {
  if (!Number.isFinite(amps)) return '0 A';
  if (unitSystem === 'scientific') {
    if (amps === 0) return '0.000 A';
    if (Math.abs(amps) < 0.001) return `${formatSci(amps, 3)} A`;
    return `${amps.toFixed(4)} A`;
  }
  if (Math.abs(amps) < 1 && Math.abs(amps) > 0) {
    return `${(amps * 1000).toFixed(1)} mA`;
  }
  return `${amps.toFixed(2)} A`;
}

export function formatOhm(ohms: number, unitSystem: UnitSystem = 'standard'): string {
  if (!Number.isFinite(ohms)) return '∞ Ω';
  if (unitSystem === 'scientific') {
    return `${ohms.toFixed(2)} Ω`;
  }
  if (ohms >= 1000) {
    return `${(ohms / 1000).toFixed(2)} kΩ`;
  }
  return `${ohms.toFixed(1)} Ω`;
}

export function formatInductance(lMh: number, unitSystem: UnitSystem = 'standard'): string {
  if (unitSystem === 'scientific') {
    const lH = lMh * 1e-3;
    return `${Number(lH.toFixed(4))} H`;
  }
  return `${lMh} mH`;
}

export function formatCapacitance(cUf: number, unitSystem: UnitSystem = 'standard'): string {
  if (unitSystem === 'scientific') {
    const cF = cUf * 1e-6;
    return `${formatSci(cF, 3)} F`;
  }
  return `${cUf} μF`;
}

export function formatPower(watts: number, unitSystem: UnitSystem = 'standard'): string {
  if (unitSystem === 'scientific') {
    return `${watts.toFixed(3)} W`;
  }
  if (Math.abs(watts) < 1 && watts !== 0) {
    return `${(watts * 1000).toFixed(0)} mW`;
  }
  return `${watts.toFixed(1)} W`;
}

export function formatPeriod(ms: number, unitSystem: UnitSystem = 'standard'): string {
  if (unitSystem === 'scientific') {
    return `${(ms * 1e-3).toFixed(4)} s`;
  }
  return `${ms.toFixed(2)} ms`;
}

export function getTopologyLabel(topology: CircuitTopology, lang: 'ro' | 'en'): string {
  const labels: Record<CircuitTopology, { ro: string; en: string }> = {
    'rlc-series': { ro: 'Circuit RLC serie', en: 'Series RLC Circuit' },
    'r-only': { ro: 'Rezistor în curent alternativ', en: 'Resistor in AC' },
    'c-only': { ro: 'Condensator în curent alternativ', en: 'Capacitor in AC' },
    'l-only': { ro: 'Bobină în curent alternativ', en: 'Inductor in AC' },
    'rlc-parallel': { ro: 'Circuit RLC paralel', en: 'Parallel RLC Circuit' },
  };
  return labels[topology][lang];
}

export type ResistorNetworkMode = 'series' | 'parallel' | 'mixed';

export function computeEquivalentResistance(
  mode: ResistorNetworkMode,
  resistors: number[]
): { rEq: number; formulaText: string } {
  const valid = resistors.map((r) => Math.max(0.01, r));
  if (valid.length === 0) return { rEq: 0, formulaText: '0 Ω' };

  if (mode === 'series') {
    const sum = valid.reduce((acc, v) => acc + v, 0);
    return {
      rEq: sum,
      formulaText: valid.map((_, i) => `R${i + 1}`).join(' + ') + ` = ${sum.toFixed(2)} Ω`,
    };
  }

  if (mode === 'parallel') {
    const invSum = valid.reduce((acc, v) => acc + 1 / v, 0);
    const rEq = 1 / invSum;
    return {
      rEq,
      formulaText: `1 / (${valid.map((_, i) => `1/R${i + 1}`).join(' + ')}) = ${rEq.toFixed(2)} Ω`,
    };
  }

  // mixed: (R1 || R2) + R3 + ...
  if (valid.length === 1) {
    return { rEq: valid[0], formulaText: `R1 = ${valid[0].toFixed(2)} Ω` };
  }
  const rPar = (valid[0] * valid[1]) / (valid[0] + valid[1]);
  const tail = valid.slice(2).reduce((a, b) => a + b, 0);
  const rEq = rPar + tail;
  const tailExpr = valid.slice(2).map((_, i) => ` + R${i + 3}`).join('');
  return {
    rEq,
    formulaText: `(R1 ∥ R2)${tailExpr} = ${rPar.toFixed(2)}${tail > 0 ? ` + ${tail.toFixed(2)}` : ''} = ${rEq.toFixed(2)} Ω`,
  };
}

export function detectCircuitAnomalies(
  params: SimulationParams,
  metrics: ComputedMetrics,
  unitSystem: UnitSystem = 'standard'
): CircuitAnomaly[] {
  const anomalies: CircuitAnomaly[] = [];
  const isRlc = params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const lStr = formatInductance(params.inductanceMh, unitSystem);
  const cStr = formatCapacitance(params.capacitanceUf, unitSystem);
  const z0Str = formatOhm(metrics.characteristicImpedance, unitSystem);
  const ratioLC = params.inductanceMh / Math.max(0.01, params.capacitanceUf);

  // 1. Extreme L/C ratio & High Quality Factor (numerical stiffness / sharp resonance jump)
  if (isRlc && ((metrics.qualityFactor ?? 0) >= 18 || ratioLC >= 60)) {
    const qualityFactor = metrics.qualityFactor ?? 0;
    const isCritical = qualityFactor >= 45 || ratioLC >= 200;
    const isSmallCapLargeInd = params.capacitanceUf <= 10 && params.inductanceMh >= 300;
    anomalies.push({
      id: 'extreme-lc-stiff',
      severity: isCritical ? 'critical' : 'warning',
      titleRo: isSmallCapLargeInd
        ? `Instabilitate numerică: C mic (${cStr}) cu L mare (${lStr})`
        : `Factor de calitate extrem (Q = ${qualityFactor.toFixed(1)})`,
      titleEn: isSmallCapLargeInd
        ? `Numerical Stiffness: tiny C (${cStr}) with large L (${lStr})`
        : `Extreme Quality Factor (Q = ${qualityFactor.toFixed(1)})`,
      descriptionRo: `Raportul L/C ridicat (Z₀ = ${z0Str}) și R mic produc o bandă de rezonanță foarte îngustă (Q = ${qualityFactor.toFixed(1)}), salturi abrupte de fază lângă ν₀ și sensibilitate numerică ridicată pe grafice.`,
      descriptionEn: `High L/C ratio (Z₀ = ${z0Str}) with low damping yields an ultra-narrow resonance peak (Q = ${qualityFactor.toFixed(1)}), abrupt phase jumps near ν₀, and high numerical/plot sensitivity.`,
      recommendationRo: 'Mărește capacitatea C sau rezistența R ori redu inductanța L pentru o curbă stabilă.',
      recommendationEn: 'Increase C or R, or reduce L for a numerically stable resonance curve.',
      suggestedPatch: {
        inductanceMh: Math.min(params.inductanceMh, 120),
        capacitanceUf: Math.max(params.capacitanceUf, 80),
        resistanceOhm: Math.max(params.resistanceOhm, 30),
      },
    });
  }

  // 2. Series Resonance Overvoltage (U_L, U_C >> U)
  if (
    !params.isOpenCircuit &&
    params.topology === 'rlc-series' &&
    Math.max(metrics.uL, metrics.uC) > Math.max(450, params.voltageRms * 5)
  ) {
    const maxReactiveV = Math.max(metrics.uL, metrics.uC);
    const ratio = maxReactiveV / Math.max(1, params.voltageRms);
    anomalies.push({
      id: 'resonance-overvoltage',
      severity: maxReactiveV >= 1000 || ratio >= 15 ? 'critical' : 'warning',
      titleRo: `Supratensiune reactivă periculoasă (${maxReactiveV.toFixed(0)} V | ${ratio.toFixed(1)}×U)`,
      titleEn: `Dangerous Reactive Overvoltage (${maxReactiveV.toFixed(0)} V | ${ratio.toFixed(1)}×U)`,
      descriptionRo: `În serie, UL = ${metrics.uL.toFixed(0)} V și UC = ${metrics.uC.toFixed(0)} V depășesc de ${ratio.toFixed(1)} ori tensiunea sursei (${params.voltageRms} V), riscând străpungerea dielectricului și comprimarea fazorului UR.`,
      descriptionEn: `In series, UL = ${metrics.uL.toFixed(0)} V and UC = ${metrics.uC.toFixed(0)} V exceed source voltage (${params.voltageRms} V) by ${ratio.toFixed(1)}×, risking breakdown and compressing UR visually.`,
      recommendationRo: 'Crește rezistența R sau redu raportul L/C pentru a limita supratensiunea.',
      recommendationEn: 'Increase R or reduce the L/C ratio to limit reactive overvoltage.',
      suggestedPatch: {
        resistanceOhm: Math.max(params.resistanceOhm, 50),
        inductanceMh: Math.min(params.inductanceMh, 100),
        capacitanceUf: Math.max(params.capacitanceUf, 68),
      },
    });
  }

  // 3. Extreme Reactance Disparity (XL >> XC or XC >> XL)
  if (isRlc) {
    const xlSafe = Math.max(1e-6, metrics.xl);
    const xcSafe = Math.max(1e-6, metrics.xc);
    const disparity = Math.max(xlSafe / xcSafe, xcSafe / xlSafe);
    if (disparity >= 35) {
      const capDominates = xcSafe > xlSafe;
      anomalies.push({
        id: 'reactance-imbalance',
        severity: disparity >= 150 ? 'critical' : 'warning',
        titleRo: capDominates
          ? `Discrepanță extremă XC / XL = ${disparity.toFixed(0)}×`
          : `Discrepanță extremă XL / XC = ${disparity.toFixed(0)}×`,
        titleEn: capDominates
          ? `Extreme Reactance Ratio XC / XL = ${disparity.toFixed(0)}×`
          : `Extreme Reactance Ratio XL / XC = ${disparity.toFixed(0)}×`,
        descriptionRo: capDominates
          ? `Reactanța capacitivă (${formatOhm(metrics.xc, unitSystem)}) domină masiv (${formatOhm(metrics.xl, unitSystem)}), comprimând vectorul minor sub limita vizuală și blocând circuitul aproape capacitiv.`
          : `Reactanța inductivă (${formatOhm(metrics.xl, unitSystem)}) domină masiv (${formatOhm(metrics.xc, unitSystem)}), comprimând vectorul minor și accentuând dezechilibrul numeric.`,
        descriptionEn: capDominates
          ? `Capacitive reactance (${formatOhm(metrics.xc, unitSystem)}) dominates (${formatOhm(metrics.xl, unitSystem)}) by ${disparity.toFixed(0)}×, collapsing the minor phasor.`
          : `Inductive reactance (${formatOhm(metrics.xl, unitSystem)}) dominates (${formatOhm(metrics.xc, unitSystem)}) by ${disparity.toFixed(0)}×, collapsing the minor phasor.`,
        recommendationRo: 'Ajustează frecvența ν mai aproape de ν₀ sau echilibrează valorile L și C.',
        recommendationEn: 'Move frequency ν closer to ν₀ or balance L and C values.',
        suggestedPatch: {
          frequencyHz: Math.min(450, Math.max(20, Number(metrics.resonanceFreqHz.toFixed(1)))),
          inductanceMh: Math.min(Math.max(params.inductanceMh, 20), 150),
          capacitanceUf: Math.min(Math.max(params.capacitanceUf, 47), 220),
        },
      });
    }
  }

  // 4. Excessive Current / Thermal Overload
  if (!params.isOpenCircuit && (metrics.currentRms >= 15 || metrics.activePowerW >= 1500)) {
    const isCritical = metrics.currentRms >= 30 || metrics.activePowerW >= 3000;
    anomalies.push({
      id: 'thermal-overload',
      severity: isCritical ? 'critical' : 'warning',
      titleRo: `Supracurent / disipare termică (${formatCurrent(metrics.currentRms, unitSystem)}, ${formatPower(metrics.activePowerW, unitSystem)})`,
      titleEn: `Overcurrent / Thermal Overload (${formatCurrent(metrics.currentRms, unitSystem)}, ${formatPower(metrics.activePowerW, unitSystem)})`,
      descriptionRo: `Curentul efectiv (${formatCurrent(metrics.currentRms, unitSystem)}) depășește regimul normal de laborator (15 A), indicând risc de supraîncălzire pe rezistor sau sursă la R mic și U ridicat.`,
      descriptionEn: `RMS current (${formatCurrent(metrics.currentRms, unitSystem)}) exceeds standard benchtop limits (15 A), indicating severe thermal dissipation.`,
      recommendationRo: 'Micșorează tensiunea U sau crește impedanța circuitului (R, L).',
      recommendationEn: 'Lower source voltage U or increase circuit impedance.',
      suggestedPatch: {
        voltageRms: Math.min(params.voltageRms, 24),
        resistanceOhm: Math.max(params.resistanceOhm, 25),
      },
    });
  }

  // 5. Resonance Frequency Outside Sweepable Band (10 - 500 Hz)
  if (isRlc && (metrics.resonanceFreqHz < 10 || metrics.resonanceFreqHz > 500)) {
    const tooHigh = metrics.resonanceFreqHz > 500;
    anomalies.push({
      id: 'resonance-out-of-range',
      severity: 'info',
      titleRo: `Rezonanța ν₀ = ${metrics.resonanceFreqHz.toFixed(1)} Hz este în afara scalei (10–500 Hz)`,
      titleEn: `Resonance ν₀ = ${metrics.resonanceFreqHz.toFixed(1)} Hz outside sweep (10–500 Hz)`,
      descriptionRo: tooHigh
        ? `Produsul L·C este prea mic, mutând frecvența Thomson ν₀ peste 500 Hz; curba de rezonanță completă nu poate fi atinsă cu generatorul curent.`
        : `Produsul L·C este prea mare, mutând frecvența Thomson ν₀ sub 10 Hz; rezonanța se află sub limita minimă a generatorului.`,
      descriptionEn: tooHigh
        ? `L·C product is too small, placing Thomson frequency ν₀ above 500 Hz outside the generator band.`
        : `L·C product is too large, placing Thomson frequency ν₀ below 10 Hz outside the generator band.`,
      recommendationRo: tooHigh
        ? 'Crește inductanța L sau capacitatea C pentru a aduce ν₀ în intervalul 20–300 Hz.'
        : 'Redu inductanța L sau capacitatea C pentru a aduce ν₀ în intervalul 20–300 Hz.',
      recommendationEn: 'Adjust L and C so ν₀ falls inside 20–300 Hz.',
      suggestedPatch: {
        inductanceMh: 80,
        capacitanceUf: 100,
      },
    });
  }

  // 6. Sub-milliampere Current (near zero signal)
  if (!params.isOpenCircuit && metrics.currentRms > 0 && metrics.currentRms < 0.001) {
    anomalies.push({
      id: 'sub-resolution-current',
      severity: 'info',
      titleRo: `Curent extrem de slab (${formatCurrent(metrics.currentRms, unitSystem)})`,
      titleEn: `Sub-mA Micro-Current (${formatCurrent(metrics.currentRms, unitSystem)})`,
      descriptionRo: `Impedanța foarte mare (${formatOhm(metrics.impedance, unitSystem)}) față de U = ${params.voltageRms} V produce un curent sub 1 mA, greu de măsurat pe osciloscop fără amplificare.`,
      descriptionEn: `High impedance (${formatOhm(metrics.impedance, unitSystem)}) relative to U = ${params.voltageRms} V yields < 1 mA, difficult to resolve on standard scales.`,
      recommendationRo: 'Crește tensiunea U sau ajustează frecvența/capacitatea pentru a reduce impedanța.',
      recommendationEn: 'Increase voltage U or adjust C/frequency to lower impedance.',
      suggestedPatch: {
        voltageRms: Math.max(params.voltageRms, 12),
        capacitanceUf: Math.max(params.capacitanceUf, 47),
      },
    });
  }

  const rank: Record<CircuitAnomaly['severity'], number> = {
    critical: 0,
    warning: 1,
    info: 2,
  };
  return anomalies.sort((a, b) => rank[a.severity] - rank[b.severity]);
}

export function getStabilizedCircuitParams(params: SimulationParams): SimulationParams {
  if (params.topology === 'rlc-parallel') {
    return {
      ...params,
      voltageRms: Math.min(params.voltageRms, 120),
      frequencyHz: 50,
      resistanceOhm: Math.max(params.resistanceOhm, 80),
      inductanceMh: 95.5,
      capacitanceUf: 106,
      isOpenCircuit: false,
    };
  }
  if (params.topology === 'r-only') {
    return {
      ...params,
      voltageRms: Math.min(params.voltageRms, 24),
      resistanceOhm: Math.max(params.resistanceOhm, 20),
      isOpenCircuit: false,
    };
  }
  if (params.topology === 'c-only') {
    return {
      ...params,
      voltageRms: Math.min(params.voltageRms, 24),
      frequencyHz: Math.max(params.frequencyHz, 40),
      capacitanceUf: Math.max(params.capacitanceUf, 47),
      isOpenCircuit: false,
    };
  }
  if (params.topology === 'l-only') {
    return {
      ...params,
      voltageRms: Math.min(params.voltageRms, 24),
      frequencyHz: Math.max(params.frequencyHz, 40),
      inductanceMh: Math.min(Math.max(params.inductanceMh, 35), 250),
      isOpenCircuit: false,
    };
  }
  // rlc-series safe, realistic benchtop configuration
  return {
    ...params,
    voltageRms: Math.min(params.voltageRms, 24),
    frequencyHz: 50,
    resistanceOhm: Math.max(params.resistanceOhm, 50),
    inductanceMh: 80,
    capacitanceUf: 100,
    isOpenCircuit: false,
  };
}

/**
 * In-place iterative Radix-2 Cooley-Tukey FFT on real-valued time samples.
 * Returns magnitude array for bins 0..N/2.
 */
function computeRadix2FftMagnitudes(samples: number[]): number[] {
  const n = samples.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = samples[i];

  // Bit-reversal permutation
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      const tmpRe = re[i];
      re[i] = re[j];
      re[j] = tmpRe;
    }
  }

  // Butterfly stages
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wlenRe = Math.cos(ang);
    const wlenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      const half = len >> 1;
      for (let k = 0; k < half; k++) {
        const idx1 = i + k;
        const idx2 = idx1 + half;
        const uRe = re[idx1];
        const uIm = im[idx1];
        const vRe = re[idx2] * wRe - im[idx2] * wIm;
        const vIm = re[idx2] * wIm + im[idx2] * wRe;

        re[idx1] = uRe + vRe;
        im[idx1] = uIm + vIm;
        re[idx2] = uRe - vRe;
        im[idx2] = uIm - vIm;

        const nextWRe = wRe * wlenRe - wIm * wlenIm;
        wIm = wRe * wlenIm + wIm * wlenRe;
        wRe = nextWRe;
      }
    }
  }

  const mags: number[] = [];
  const halfN = n >> 1;
  for (let k = 0; k <= halfN; k++) {
    const mag = Math.hypot(re[k], im[k]);
    mags.push(k === 0 || k === halfN ? mag / n : (2 * mag) / n);
  }
  return mags;
}

export function computeCurrentSpectrumFft(
  params: SimulationParams,
  metrics: ComputedMetrics,
  nonlinearMode: NonlinearLoadMode,
  distortionLevel: number // 0..1
): SpectrumAnalysisResult {
  const N = 256;
  const numCycles = 8; // bin k = 8 * harmonicOrder (exact integer bins, zero spectral leakage)
  const alpha = Math.max(0, Math.min(1, distortionLevel));
  const iPeak = params.isOpenCircuit ? 0 : metrics.currentPeak;
  const phi = metrics.phaseRad;

  const fftSamples = new Array<number>(N);
  const waveformPoints: Array<{ omegaT: number; iDistorted: number; iFundamental: number }> = [];

  for (let n = 0; n < N; n++) {
    const wt = (2 * Math.PI * numCycles * n) / N;
    const theta = wt - phi;
    const baseSin = Math.sin(theta);

    let iVal = iPeak * baseSin;
    if (!params.isOpenCircuit && iPeak > 0 && alpha > 0 && nonlinearMode !== 'linear') {
      if (nonlinearMode === 'magnetic-core') {
        // Hysteresis / magnetic core saturation produces strong symmetric odd harmonics (3ν, 5ν, 7ν...)
        const satCurve = baseSin / (1 - 0.62 * alpha * baseSin * baseSin);
        // Normalize average fundamental slightly while keeping sharp saturation peaks
        iVal = iPeak * (satCurve / (1 + 0.45 * alpha));
      } else if (nonlinearMode === 'rectifier-diode') {
        // Asymmetric diode conduction adds DC offset and even harmonics (2ν, 4ν, 6ν...)
        const halfWave = Math.max(0, baseSin - 0.08 * alpha);
        const mixed = (1 - alpha) * baseSin + alpha * 1.45 * halfWave;
        iVal = iPeak * mixed;
      } else if (nonlinearMode === 'phase-switch') {
        // Triac / dimmer phase-fired switching adds crisp odd harmonics (3ν, 5ν, 7ν, 9ν, 11ν)
        const wrapped = ((theta % Math.PI) + Math.PI) % Math.PI;
        const fireAngle = alpha * 0.62 * Math.PI;
        const gate = wrapped >= fireAngle ? 1 : 0;
        iVal = iPeak * baseSin * gate;
      }
    }

    fftSamples[n] = iVal;
  }

  // Generate smooth 2-cycle preview points for time-domain waveform comparison
  const previewCount = 128;
  const mags = computeRadix2FftMagnitudes(fftSamples);
  const fundBin = numCycles;
  const fundPeak = mags[fundBin] ?? 0;
  const fundRms = fundPeak / SQRT2;

  for (let p = 0; p <= previewCount; p++) {
    const wt = (4 * Math.PI * p) / previewCount;
    const theta = wt - phi;
    const baseSin = Math.sin(theta);
    let iDist = iPeak * baseSin;
    if (!params.isOpenCircuit && iPeak > 0 && alpha > 0 && nonlinearMode !== 'linear') {
      if (nonlinearMode === 'magnetic-core') {
        const satCurve = baseSin / (1 - 0.62 * alpha * baseSin * baseSin);
        iDist = iPeak * (satCurve / (1 + 0.45 * alpha));
      } else if (nonlinearMode === 'rectifier-diode') {
        const halfWave = Math.max(0, baseSin - 0.08 * alpha);
        iDist = iPeak * ((1 - alpha) * baseSin + alpha * 1.45 * halfWave);
      } else if (nonlinearMode === 'phase-switch') {
        const wrapped = ((theta % Math.PI) + Math.PI) % Math.PI;
        const fireAngle = alpha * 0.62 * Math.PI;
        iDist = iPeak * baseSin * (wrapped >= fireAngle ? 1 : 0);
      }
    }
    waveformPoints.push({
      omegaT: wt,
      iDistorted: iDist,
      iFundamental: fundPeak * Math.sin(theta),
    });
  }

  const maxOrder = 11;
  const harmonics: HarmonicBin[] = [];
  let harmonicSquareSumRms = 0;
  let totalSquareSumRms = 0;

  for (let h = 0; h <= maxOrder; h++) {
    const binIdx = h * numCycles;
    const ampPeak = mags[binIdx] ?? 0;
    const ampRms = h === 0 ? ampPeak : ampPeak / SQRT2;
    const pct = fundPeak > 1e-9 ? (ampPeak / fundPeak) * 100 : 0;

    totalSquareSumRms += ampRms * ampRms;
    if (h >= 2) {
      harmonicSquareSumRms += ampRms * ampRms;
    }

    harmonics.push({
      order: h,
      freqHz: h * params.frequencyHz,
      amplitudePeakA: ampPeak,
      amplitudeRmsA: ampRms,
      percentOfFund: pct,
      isEven: h > 0 && h % 2 === 0,
    });
  }

  const thdRatio = fundRms > 1e-9 ? Math.sqrt(harmonicSquareSumRms) / fundRms : 0;
  const thdPercent = thdRatio * 100;
  const distortionFactor = 1 / Math.sqrt(1 + thdRatio * thdRatio);
  const truePowerFactor = params.isOpenCircuit
    ? 0
    : Math.max(0, metrics.powerFactor) * distortionFactor;

  return {
    harmonics,
    fundamentalRmsA: fundRms,
    totalRmsA: Math.sqrt(totalSquareSumRms),
    thdPercent,
    distortionFactor,
    truePowerFactor,
    waveformPoints,
  };
}
