import { CanvasSpace } from "pts";
import { createTimeline } from "animejs";
import { renderAxes, renderPolylineGraph, renderVector } from "./animation-primitives.js";

const visual = document.querySelector("#toolkit-visual");
const mount = document.querySelector("#toolkit-geometry");
const graph = document.querySelector("#toolkit-graph");
const slider = document.querySelector("#toolkit-n");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const state = { n: 6 };
let active = false;
let space;
let timeline;
let lastGraphN = -1;
let lastVectorN = -1;
let vectorLayer;

const value = () => Math.max(3, Math.min(120, Math.round(state.n)));
const perimeters = (n) => ({ lower: n * Math.sin(Math.PI / n), upper: n * Math.tan(Math.PI / n) });

function renderGraph(n) {
  const en = document.documentElement.lang === "en";
  const width = 440, height = 300;
  const plot = { x: 62, y: 28, width: 350, height: 220 };
  const xRange = [3, 120], yRange = [2.4, 5.4];
  const samples = Array.from({ length: 60 }, (_, i) => 3 + i * (117 / 59));
  const lower = samples.map((x) => ({ x, y: perimeters(x).lower }));
  const upper = samples.map((x) => ({ x, y: perimeters(x).upper }));
  const markerX = plot.x + ((n - 3) / 117) * plot.width;
  const piY = plot.y + plot.height - ((Math.PI - yRange[0]) / (yRange[1] - yRange[0])) * plot.height;
  graph.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${en ? "Perimeters converge to pi" : "Convergența perimetrelor către pi"}">
    <g fill="none" stroke="currentColor" opacity=".55">${renderAxes({ ...plot, xRange, yRange, xLabel: en ? "number of sides n" : "număr de laturi n", yLabel: en ? "perimeter / diameter" : "perimetru / diametru", ticks: 5 })}</g>
    ${renderPolylineGraph({ points: lower, xRange, yRange, plot, label: en ? "lower bound" : "limita inferioară", color: "#0284c7", strokeWidth: 3 })}
    ${renderPolylineGraph({ points: upper, xRange, yRange, plot, label: en ? "upper bound" : "limita superioară", color: "#d97706", strokeWidth: 3 })}
    <line x1="${plot.x}" y1="${piY}" x2="${plot.x + plot.width}" y2="${piY}" stroke="#15803d" stroke-dasharray="6 5" stroke-width="2"/><text x="${plot.x + plot.width - 4}" y="${piY - 7}" text-anchor="end" fill="#15803d">π</text>
    <line x1="${markerX}" y1="${plot.y}" x2="${markerX}" y2="${plot.y + plot.height}" stroke="#7c3aed" stroke-dasharray="3 4"/>
    <g transform="translate(0 0)"><line x1="72" y1="276" x2="95" y2="276" stroke="#0284c7" stroke-width="3"/><text x="100" y="280">${en ? "inscribed" : "înscris"}</text><line x1="180" y1="276" x2="203" y2="276" stroke="#d97706" stroke-width="3"/><text x="208" y="280">${en ? "circumscribed" : "circumscris"}</text><line x1="310" y1="276" x2="333" y2="276" stroke="#15803d" stroke-dasharray="5 4"/><text x="338" y="280">π</text></g>
  </svg>`;
}

function draw() {
  const n = value();
  const ctx = space?.ctx;
  if (!ctx || !active) return;
  const w = space.size.x, h = space.size.y;
  const radius = Math.min(w, h) * .34;
  const cx = w * .5, cy = h * .53;
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.strokeStyle = "#15803d"; ctx.lineWidth = 2; ctx.stroke();
  const polygon = (r) => Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  const path = (points, color, fill) => {
    ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
    ctx.fillStyle = fill; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
  };
  path(polygon(radius), "#0284c7", "rgba(2,132,199,.12)");
  path(polygon(radius / Math.cos(Math.PI / n)), "#d97706", "rgba(217,119,6,.08)");
  const angle = -Math.PI / 2 + Math.PI / n;
}

function update(n) {
  state.n = Math.max(3, Math.min(120, Math.round(n)));
  slider.value = String(state.n);
  document.querySelector("#toolkit-n-value").textContent = state.n;
  const p = perimeters(state.n);
  const locale = document.documentElement.lang === "en" ? "en-US" : "ro-RO";
  document.querySelector("#toolkit-lower").textContent = p.lower.toLocaleString(locale, { maximumFractionDigits: 6 });
  document.querySelector("#toolkit-upper").textContent = p.upper.toLocaleString(locale, { maximumFractionDigits: 6 });
  if (lastGraphN !== state.n) { renderGraph(state.n); lastGraphN = state.n; }
  if (space && lastVectorN !== state.n) {
    if (!vectorLayer) { vectorLayer = document.createElementNS("http://www.w3.org/2000/svg", "svg"); vectorLayer.classList.add("toolkit-vector"); mount.append(vectorLayer); }
    const radius = Math.min(space.size.x, space.size.y) * .34, cx = space.size.x * .5, cy = space.size.y * .53, angle = -Math.PI / 2 + Math.PI / state.n;
    vectorLayer.setAttribute("viewBox", `0 0 ${space.size.x} ${space.size.y}`);
    vectorLayer.setAttribute("aria-label", document.documentElement.lang === "en" ? "Radius vector" : "Vectorul rază");
    vectorLayer.innerHTML = renderVector({ x1: cx, y1: cy, x2: cx + radius * Math.cos(angle), y2: cy + radius * Math.sin(angle), color: "#7c3aed", label: "r" });
    lastVectorN = state.n;
  }
  draw();
}

function ensureSpace() {
  if (space) return;
  space = new CanvasSpace(mount).setup({ bgcolor: "transparent", resize: true, retina: true });
  space.add({ animate: draw });
  space.play();
  new ResizeObserver(() => { lastVectorN = -1; if (active) update(state.n); }).observe(mount);
}

window.addEventListener("praxis:pi-scene", ({ detail }) => {
  active = detail.scene === "toolkit";
  visual.hidden = !active;
  document.querySelector("#lab-canvas").hidden = active;
  if (active) { ensureSpace(); update(slider.value); }
  else timeline?.pause();
});
slider.addEventListener("input", () => { timeline?.pause(); update(slider.value); });
document.querySelector("#toolkit-play").addEventListener("click", () => {
  if (reducedMotion.matches) { update(120); return; }
  timeline?.pause();
  const progression = { n: value() };
  timeline = createTimeline({ autoplay: false, onUpdate: () => update(progression.n) });
  timeline.add(progression, { n: 120, duration: 7000, ease: "linear" });
  timeline.play();
});
document.querySelector("#toolkit-pause").addEventListener("click", () => timeline?.pause());
document.querySelector("#toolkit-reset").addEventListener("click", () => { timeline?.pause(); update(6); });
update(6);
