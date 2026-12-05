import {
  CircuitComponent,
  CircuitSolution,
  ComponentResult,
  GridPoint,
  KirchhoffNodeCheck,
} from '../types/circuit';

export function pointKey(p: GridPoint): string {
  return `${p.x},${p.y}`;
}

/**
 * Solves a linear system Ax = b using Gaussian elimination with partial pivoting.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];

  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    // Find pivot
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      const v = Math.abs(M[row][col]);
      if (v > maxVal) {
        maxVal = v;
        maxRow = row;
      }
    }

    if (maxVal < 1e-12) {
      return null;
    }

    if (maxRow !== col) {
      const tmp = M[col];
      M[col] = M[maxRow];
      M[maxRow] = tmp;
    }

    const pivot = M[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = M[row][col] / pivot;
      if (Math.abs(factor) < 1e-15) continue;
      for (let j = col; j <= n; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = sum / M[i][i];
  }

  return x;
}

const WIRE_RESISTANCE = 1e-4; // 0.1 mOhm for wires, closed switches, ideal ammeters
const VOLTMETER_RESISTANCE = 1e8; // 100 MOhm

/**
 * Computes exact DC node voltages and branch currents via Modified Nodal Analysis (MNA).
 * Handles multiple isolated islands, multiple voltage sources, switches, ammeters, and voltmeters.
 */
export function solveCircuit(components: CircuitComponent[]): CircuitSolution {
  const results: Record<string, ComponentResult> = {};
  const nodeVoltages: Record<string, number> = {};

  if (components.length === 0) {
    return {
      nodeVoltages,
      components: results,
      kirchhoffNodes: [],
      shortCircuit: false,
      totalSourcePower: 0,
      totalLoadPower: 0,
      equivalentResistance: null,
      totalCurrent: 0,
    };
  }

  // Initialize default zero results
  for (const c of components) {
    results[c.id] = {
      id: c.id,
      voltage: 0,
      voltageAbs: 0,
      current: 0,
      currentAbs: 0,
      power: 0,
      isEnergized: false,
    };
  }

  // Collect all active conductive edges to find connected components (islands)
  const adj = new Map<string, Set<string>>();
  const allNodes = new Set<string>();

  const ensureNode = (k: string) => {
    allNodes.add(k);
    if (!adj.has(k)) adj.set(k, new Set());
  };

  for (const c of components) {
    const kFrom = pointKey(c.from);
    const kTo = pointKey(c.to);
    ensureNode(kFrom);
    ensureNode(kTo);

    const isOpenSwitch = c.type === 'switch' && !c.isClosed;
    if (!isOpenSwitch && kFrom !== kTo) {
      adj.get(kFrom)!.add(kTo);
      adj.get(kTo)!.add(kFrom);
    }
  }

  // Partition nodes into connected islands
  const visited = new Set<string>();
  const islands: Set<string>[] = [];

  for (const node of allNodes) {
    if (visited.has(node)) continue;
    const island = new Set<string>();
    const queue = [node];
    visited.add(node);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      island.add(curr);
      for (const nxt of adj.get(curr) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    islands.push(island);
  }

  let shortCircuit = false;
  let shortCircuitMessage: string | undefined;

  // Solve each connected island independently
  for (const island of islands) {
    const islandComps = components.filter(
      (c) =>
        island.has(pointKey(c.from)) &&
        island.has(pointKey(c.to)) &&
        !(c.type === 'switch' && !c.isClosed)
    );

    if (islandComps.length === 0) {
      for (const n of island) nodeVoltages[n] = 0;
      continue;
    }

    // Choose a reference ground node (prefer negative terminal of first source in island)
    const firstSource = islandComps.find((c) => c.type === 'source');
    const groundNode = firstSource
      ? pointKey(firstSource.from)
      : Array.from(island)[0];

    // Assign matrix indices to non-ground nodes
    const nodeIndex = new Map<string, number>();
    let numNodes = 0;
    for (const n of island) {
      if (n !== groundNode) {
        nodeIndex.set(n, numNodes++);
      }
    }

    // Voltage sources in MNA (we model each source with internal node if r > 0, or direct ideal source if r == 0)
    const sources = islandComps.filter((c) => c.type === 'source');

    // Internal nodes for sources with r > 0
    const sourceInternalIdx = new Map<string, number>();
    let extraNodes = 0;
    for (const src of sources) {
      const rInt = Math.max(0, src.resistance ?? 0);
      if (rInt > 1e-9) {
        sourceInternalIdx.set(src.id, numNodes + extraNodes++);
      }
    }

    const totalUnknownNodes = numNodes + extraNodes;
    const m = sources.length;
    const dim = totalUnknownNodes + m;

    if (dim === 0) {
      for (const n of island) nodeVoltages[n] = 0;
      continue;
    }

    const A: number[][] = Array.from({ length: dim }, () =>
      new Array(dim).fill(0)
    );
    const b: number[] = new Array(dim).fill(0);

    const addConductance = (i: number | undefined, j: number | undefined, g: number) => {
      if (i !== undefined) A[i][i] += g;
      if (j !== undefined) A[j][j] += g;
      if (i !== undefined && j !== undefined) {
        A[i][j] -= g;
        A[j][i] -= g;
      }
    };

    // Stamp passive elements
    for (const c of islandComps) {
      const kFrom = pointKey(c.from);
      const kTo = pointKey(c.to);
      if (kFrom === kTo && c.type !== 'source') continue;

      const i = nodeIndex.get(kFrom);
      const j = nodeIndex.get(kTo);

      if (c.type === 'resistor' || c.type === 'bulb') {
        const r = Math.max(1e-4, c.resistance ?? 10);
        addConductance(i, j, 1 / r);
      } else if (c.type === 'wire' || c.type === 'switch') {
        addConductance(i, j, 1 / WIRE_RESISTANCE);
      } else if (c.type === 'ammeter') {
        const rA = Math.max(WIRE_RESISTANCE, c.resistance ?? WIRE_RESISTANCE);
        addConductance(i, j, 1 / rA);
      } else if (c.type === 'voltmeter') {
        addConductance(i, j, 1 / VOLTMETER_RESISTANCE);
      }
    }

    // Stamp voltage sources
    sources.forEach((src, sIdx) => {
      const row = totalUnknownNodes + sIdx;
      const kFrom = pointKey(src.from); // '-'
      const kTo = pointKey(src.to); // '+'
      const iFrom = nodeIndex.get(kFrom);
      const iTo = nodeIndex.get(kTo);
      const emf = src.emf ?? 12;
      const rInt = Math.max(0, src.resistance ?? 0);

      if (rInt > 1e-9) {
        const iInt = sourceInternalIdx.get(src.id)!;
        // Ideal source from kFrom (-) to iInt (+)
        A[iInt][row] += 1;
        A[row][iInt] += 1;
        if (iFrom !== undefined) {
          A[iFrom][row] -= 1;
          A[row][iFrom] -= 1;
        }
        b[row] = emf;
        // Internal resistor between iInt and iTo
        addConductance(iInt, iTo, 1 / rInt);
      } else {
        // Ideal source directly between kFrom (-) and kTo (+)
        if (iTo !== undefined) {
          A[iTo][row] += 1;
          A[row][iTo] += 1;
        }
        if (iFrom !== undefined) {
          A[iFrom][row] -= 1;
          A[row][iFrom] -= 1;
        }
        b[row] = emf;
      }
    });

    // Tiny Gmin stabilization to ground to avoid singularities from floating voltmeter sub-nodes
    for (let k = 0; k < totalUnknownNodes; k++) {
      A[k][k] += 1e-11;
    }

    const sol = solveLinearSystem(A, b);

    if (!sol) {
      shortCircuit = true;
      shortCircuitMessage =
        'Scurtcircuit sau buclă ideală incompatibilă (două surse ideale în paralel fără rezistență)! Adaugă un rezistor sau o rezistență internă r > 0.';
      for (const n of island) nodeVoltages[n] = 0;
      continue;
    }

    nodeVoltages[groundNode] = 0;
    for (const [n, idx] of nodeIndex.entries()) {
      nodeVoltages[n] = sol[idx];
    }

    // Extract branch currents & voltages
    for (const c of islandComps) {
      const vFrom = nodeVoltages[pointKey(c.from)] ?? 0;
      const vTo = nodeVoltages[pointKey(c.to)] ?? 0;
      const voltage = vTo - vFrom; // V(to) - V(from)

      let current = 0;
      if (c.type === 'resistor' || c.type === 'bulb') {
        const r = Math.max(1e-4, c.resistance ?? 10);
        // Current from 'from' to 'to' is (V_from - V_to) / R
        current = (vFrom - vTo) / r;
      } else if (c.type === 'wire' || c.type === 'switch') {
        current = (vFrom - vTo) / WIRE_RESISTANCE;
      } else if (c.type === 'ammeter') {
        const rA = Math.max(WIRE_RESISTANCE, c.resistance ?? WIRE_RESISTANCE);
        current = (vFrom - vTo) / rA;
      } else if (c.type === 'voltmeter') {
        current = (vFrom - vTo) / VOLTMETER_RESISTANCE;
      } else if (c.type === 'source') {
        const sIdx = sources.findIndex((s) => s.id === c.id);
        // In MNA stamp: +1 at (+), -1 at (-), so sol[row] is current entering (+) and leaving (-).
        // Therefore current flowing internally from (-) to (+) (delivered out of '+') is -sol[row].
        current = -sol[totalUnknownNodes + sIdx];
      }

      if (!Number.isFinite(current) || Math.abs(current) > 500) {
        shortCircuit = true;
        shortCircuitMessage =
          'Scurtcircuit detectat! Curentul depășește limita de siguranță. Adaugă un rezistor în serie sau mărește rezistența internă r a sursei.';
      }

      const power =
        c.type === 'source'
          ? voltage * current
          : Math.abs(voltage * current);

      results[c.id] = {
        id: c.id,
        voltage,
        voltageAbs: Math.abs(voltage),
        current,
        currentAbs: Math.abs(current),
        power,
        isEnergized: Math.abs(current) > 1e-4 || Math.abs(voltage) > 1e-3,
      };
    }
  }

  // Open switches get exact open-circuit voltage across their nodes and 0 current
  for (const c of components) {
    if (c.type === 'switch' && !c.isClosed) {
      const vFrom = nodeVoltages[pointKey(c.from)] ?? 0;
      const vTo = nodeVoltages[pointKey(c.to)] ?? 0;
      results[c.id] = {
        id: c.id,
        voltage: vTo - vFrom,
        voltageAbs: Math.abs(vTo - vFrom),
        current: 0,
        currentAbs: 0,
        power: 0,
        isEnergized: false,
      };
    }
  }

  // Compute Kirchhoff Node Check (KCL) for every node with degree >= 2
  const nodeBalance = new Map<
    string,
    { x: number; y: number; degree: number; incoming: number; outgoing: number }
  >();

  for (const c of components) {
    if (c.type === 'switch' && !c.isClosed) continue;
    const res = results[c.id];
    const kFrom = pointKey(c.from);
    const kTo = pointKey(c.to);
    if (kFrom === kTo) continue;

    if (!nodeBalance.has(kFrom)) {
      nodeBalance.set(kFrom, {
        x: c.from.x,
        y: c.from.y,
        degree: 0,
        incoming: 0,
        outgoing: 0,
      });
    }
    if (!nodeBalance.has(kTo)) {
      nodeBalance.set(kTo, {
        x: c.to.x,
        y: c.to.y,
        degree: 0,
        incoming: 0,
        outgoing: 0,
      });
    }

    const bFrom = nodeBalance.get(kFrom)!;
    const bTo = nodeBalance.get(kTo)!;
    bFrom.degree += 1;
    bTo.degree += 1;

    // res.current flows from kFrom -> kTo
    if (res.current >= 0) {
      bFrom.outgoing += res.current;
      bTo.incoming += res.current;
    } else {
      bFrom.incoming += -res.current;
      bTo.outgoing += -res.current;
    }
  }

  const kirchhoffNodes: KirchhoffNodeCheck[] = [];
  for (const [key, data] of nodeBalance.entries()) {
    if (data.degree >= 3) {
      kirchhoffNodes.push({
        nodeKey: key,
        x: data.x,
        y: data.y,
        degree: data.degree,
        incoming: data.incoming,
        outgoing: data.outgoing,
        sumCurrents: data.incoming - data.outgoing,
      });
    }
  }

  // Compute circuit totals
  let totalSourcePower = 0;
  let totalLoadPower = 0;
  let totalCurrent = 0;
  let primarySourceVoltage = 0;

  const sourcesList = components.filter((c) => c.type === 'source');
  for (const s of sourcesList) {
    const r = results[s.id];
    if (r) {
      totalSourcePower += r.voltage * r.current;
      totalCurrent += r.currentAbs;
      primarySourceVoltage = Math.max(primarySourceVoltage, r.voltageAbs);
    }
  }

  for (const c of components) {
    if (c.type === 'resistor' || c.type === 'bulb') {
      totalLoadPower += results[c.id]?.power ?? 0;
    }
  }

  const equivalentResistance =
    sourcesList.length === 1 && totalCurrent > 1e-5
      ? (results[sourcesList[0].id]?.voltageAbs ?? 0) / totalCurrent
      : null;

  return {
    nodeVoltages,
    components: results,
    kirchhoffNodes,
    shortCircuit,
    shortCircuitMessage,
    totalSourcePower,
    totalLoadPower,
    equivalentResistance,
    totalCurrent,
  };
}

export function formatCurrent(amps: number): string {
  const abs = Math.abs(amps);
  if (abs > 0 && abs < 0.01) {
    return `${(amps * 1000).toFixed(2)} mA`;
  }
  return `${amps.toFixed(2)} A`;
}

export function formatVoltage(volts: number): string {
  return `${volts.toFixed(2)} V`;
}

export function formatPower(watts: number): string {
  const abs = Math.abs(watts);
  if (abs > 0 && abs < 0.05) {
    return `${(watts * 1000).toFixed(1)} mW`;
  }
  return `${watts.toFixed(2)} W`;
}
