const finite = (value, name) => {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be a finite number`);
  return value;
};

const positive = (value, name) => {
  finite(value, name);
  if (value <= 0) throw new RangeError(`${name} must be greater than zero`);
  return value;
};

const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
}[char]));

const group = (label, body, extra = "") =>
  `<g${label ? ` role="img" aria-label="${esc(label)}"` : ""}${extra}>${body}</g>`;

export function renderVector({ x1, y1, x2, y2, label = "", color = "currentColor", strokeWidth = 2 }) {
  [x1, y1, x2, y2, strokeWidth].forEach((v, i) => finite(v, ["x1", "y1", "x2", "y2", "strokeWidth"][i]));
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const head = Math.min(12, length * 0.35);
  const ux = length ? dx / length : 0;
  const uy = length ? dy / length : 0;
  const bx = x2 - ux * head;
  const by = y2 - uy * head;
  const px = -uy * head * 0.45;
  const py = ux * head * 0.45;
  const arrow = length ? `<path d="M ${x2} ${y2} L ${bx + px} ${by + py} L ${bx - px} ${by - py} Z" fill="${esc(color)}"/>` : "";
  const text = label ? `<text x="${(x1 + x2) / 2 + 6}" y="${(y1 + y2) / 2 - 6}" fill="${esc(color)}">${esc(label)}</text>` : "";
  return group(label ? `vector ${label}` : "vector", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${esc(color)}" stroke-width="${positive(strokeWidth, "strokeWidth")}"/>${arrow}${text}`);
}

export function renderAxes({ x, y, width, height, xRange = [0, 1], yRange = [0, 1], xLabel = "", yLabel = "", ticks = 4 }) {
  [x, y].forEach((v, i) => finite(v, ["x", "y"][i]));
  positive(width, "width"); positive(height, "height");
  if (!Array.isArray(xRange) || xRange.length !== 2 || !Array.isArray(yRange) || yRange.length !== 2) throw new TypeError("ranges must be [min, max]");
  xRange.concat(yRange).forEach((v) => finite(v, "range value"));
  if (xRange[0] >= xRange[1] || yRange[0] >= yRange[1]) throw new RangeError("range minimum must be less than maximum");
  if (!Number.isInteger(ticks) || ticks < 1 || ticks > 20) throw new RangeError("ticks must be an integer from 1 to 20");
  const xTicks = Array.from({ length: ticks + 1 }, (_, i) => {
    const tx = x + (width * i) / ticks;
    const value = xRange[0] + ((xRange[1] - xRange[0]) * i) / ticks;
    return `<line x1="${tx}" y1="${y + height}" x2="${tx}" y2="${y + height + 5}" stroke="currentColor"/><text x="${tx}" y="${y + height + 19}" text-anchor="middle">${Number(value.toPrecision(3))}</text>`;
  }).join("");
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => {
    const ty = y + height - (height * i) / ticks;
    const value = yRange[0] + ((yRange[1] - yRange[0]) * i) / ticks;
    return `<line x1="${x - 5}" y1="${ty}" x2="${x}" y2="${ty}" stroke="currentColor"/><text x="${x - 9}" y="${ty + 4}" text-anchor="end">${Number(value.toPrecision(3))}</text>`;
  }).join("");
  const labels = `${xLabel ? `<text x="${x + width / 2}" y="${y + height + 40}" text-anchor="middle">${esc(xLabel)}</text>` : ""}${yLabel ? `<text transform="translate(${x - 42} ${y + height / 2}) rotate(-90)" text-anchor="middle">${esc(yLabel)}</text>` : ""}`;
  return group("coordinate axes", `<path d="M ${x} ${y} V ${y + height} H ${x + width}" fill="none" stroke="currentColor"/>${xTicks}${yTicks}${labels}`);
}

export function renderPolylineGraph({ points, xRange, yRange, plot, label = "graph", color = "currentColor", strokeWidth = 2 }) {
  if (!Array.isArray(points) || points.length < 2) throw new RangeError("points must contain at least two {x, y} values");
  if (!Array.isArray(xRange) || xRange.length !== 2 || !Array.isArray(yRange) || yRange.length !== 2 || xRange[0] >= xRange[1] || yRange[0] >= yRange[1]) throw new RangeError("valid xRange and yRange are required");
  const [xmin, xmax] = xRange.map((v) => finite(v, "range value"));
  const [ymin, ymax] = yRange.map((v) => finite(v, "range value"));
  const { x, y, width, height } = plot;
  [x, y].forEach((v, i) => finite(v, ["plot.x", "plot.y"][i])); positive(width, "plot.width"); positive(height, "plot.height"); positive(strokeWidth, "strokeWidth");
  const coords = points.map((point) => {
    const px = finite(point.x, "point.x"); const py = finite(point.y, "point.y");
    if (px < xmin || px > xmax || py < ymin || py > ymax) throw new RangeError("point lies outside the declared plot range");
    return `${x + ((px - xmin) / (xmax - xmin)) * width},${y + height - ((py - ymin) / (ymax - ymin)) * height}`;
  }).join(" ");
  return group(label, `<polyline points="${coords}" fill="none" stroke="${esc(color)}" stroke-width="${strokeWidth}" stroke-linejoin="round" stroke-linecap="round"/>`);
}

export function renderPendulum({ pivotX, pivotY, length, angleRad, bobRadius = 12, label = "", color = "currentColor" }) {
  [pivotX, pivotY, angleRad].forEach((v, i) => finite(v, ["pivotX", "pivotY", "angleRad"][i])); positive(length, "length"); positive(bobRadius, "bobRadius");
  const bobX = pivotX + length * Math.sin(angleRad);
  const bobY = pivotY + length * Math.cos(angleRad);
  return group(label ? `pendulum ${label}` : "pendulum", `<line x1="${pivotX}" y1="${pivotY}" x2="${bobX}" y2="${bobY}" stroke="${esc(color)}" stroke-width="2"/><circle cx="${pivotX}" cy="${pivotY}" r="3" fill="${esc(color)}"/><circle cx="${bobX}" cy="${bobY}" r="${bobRadius}" fill="${esc(color)}"/><text x="${bobX + bobRadius + 5}" y="${bobY + 4}">${esc(label)}</text>`);
}

export function renderSpring({ x1, y1, x2, y2, coils = 12, amplitude = 8, stroke = "currentColor", strokeWidth = 2 }) {
  [x1, y1, x2, y2].forEach((v, i) => finite(v, ["x1", "y1", "x2", "y2"][i]));
  positive(amplitude, "amplitude"); positive(strokeWidth, "strokeWidth");
  if (!Number.isInteger(coils) || coils < 1 || coils > 100) throw new RangeError("coils must be an integer from 1 to 100");
  const dx = x2 - x1; const dy = y2 - y1; const length = Math.hypot(dx, dy);
  if (!length) throw new RangeError("spring endpoints must differ");
  const nx = -dy / length; const ny = dx / length;
  const points = [`${x1},${y1}`];
  for (let i = 0; i <= coils * 2; i++) {
    const t = 0.08 + (0.84 * i) / (coils * 2);
    const offset = (i % 2 ? 1 : -1) * amplitude;
    points.push(`${x1 + dx * t + nx * offset},${y1 + dy * t + ny * offset}`);
  }
  points.push(`${x2},${y2}`);
  return group("spring", `<polyline points="${points.join(" ")}" fill="none" stroke="${esc(stroke)}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`);
}

export function renderCircuit({ x, y, width, height, batteryLabel = "ε", resistorLabel = "R", color = "currentColor" }) {
  [x, y].forEach((v, i) => finite(v, ["x", "y"][i])); positive(width, "width"); positive(height, "height");
  if (width < 100 || height < 70) throw new RangeError("circuit width must be at least 100 and height at least 70");
  const left = x + width * 0.2; const right = x + width * 0.8; const top = y + height * 0.2; const bottom = y + height * 0.8; const mid = (left + right) / 2;
  const body = `<path d="M ${left} ${top} H ${mid - 24} M ${mid + 24} ${top} H ${right} V ${bottom} H ${left} V ${top}" fill="none" stroke="${esc(color)}" stroke-width="2"/><path d="M ${mid - 18} ${top - 12} V ${top + 12} M ${mid + 18} ${top - 22} V ${top + 22}" stroke="${esc(color)}" stroke-width="2"/><text x="${mid}" y="${top - 18}" text-anchor="middle">${esc(batteryLabel)}</text><rect x="${right - 15}" y="${(top + bottom) / 2 - 22}" width="30" height="44" fill="white" stroke="${esc(color)}" stroke-width="2"/><text x="${right + 21}" y="${(top + bottom) / 2 + 4}">${esc(resistorLabel)}</text>`;
  return group("simple battery and resistor circuit schematic", body);
}
