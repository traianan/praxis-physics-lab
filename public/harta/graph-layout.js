export function localLayout(nodes, depths, selected) {
  const shells = new Map();
  for (const node of nodes) {
    const depth = depths?.get(node.id) ?? 1;
    if (!shells.has(depth)) shells.set(depth, []);
    shells.get(depth).push(node.id);
  }
  const points = new Map();
  for (const [depth, ids] of shells) {
    const radius = depth * 155 + Math.max(0, ids.length - 7) * 9;
    ids.forEach((id, i) => {
      const angle = i * 2 * Math.PI / ids.length - Math.PI / 2;
      points.set(id, id === selected ? { x: 720, y: 445 } :
        { x: 720 + radius * Math.cos(angle) * 1.36, y: 445 + radius * Math.sin(angle) });
    });
  }
  return points;
}

export function hierarchyLayout(nodes, edges) {
  const ids = new Set(nodes.map(node => node.id));
  const pending = new Map(nodes.map(node => [node.id, 0]));
  const successors = new Map(nodes.map(node => [node.id, []]));
  const ranks = new Map(nodes.map(node => [node.id, node.type === 'chapter' ? 0 : node.type === 'lesson' ? 1 : 2]));
  for (const edge of edges) {
    if (!ids.has(edge.source) || !ids.has(edge.target)) continue;
    const membership = edge.type === 'chapter';
    const prerequisite = edge.relation === 'requires' && edge.validation === 'validated';
    if (!membership && !prerequisite) continue;
    successors.get(edge.target).push(edge.source);
    pending.set(edge.source, pending.get(edge.source) + 1);
  }
  const stack = nodes.filter(node => !pending.get(node.id)).map(node => node.id);
  for (let cursor = 0; cursor < stack.length; cursor++) {
    for (const next of successors.get(stack[cursor])) {
      ranks.set(next, Math.max(ranks.get(next), ranks.get(stack[cursor]) + 1));
      pending.set(next, pending.get(next) - 1);
      if (!pending.get(next)) stack.push(next);
    }
  }
  const rows = new Map();
  for (const node of nodes) {
    const level = ranks.get(node.id);
    if (!rows.has(level)) rows.set(level, []);
    rows.get(level).push(node.id);
  }
  const points = new Map();
  for (const [rank, row] of rows) {
    row.forEach((id, i) => points.set(id, {x: 720 + (i - (row.length - 1) / 2) * 55, y: 80 + rank * 145}));
  }
  return points;
}
