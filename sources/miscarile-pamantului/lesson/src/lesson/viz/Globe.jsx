import { useEffect, useRef } from 'react';
import { geoOrthographic, geoPath, geoDistance } from 'd3-geo';
import { land, borders, romania, graticule, sphere, nightLayers } from './geo.js';
import { DEG } from '../astro.js';

// Glob ortografic desenat pe canvas, cu terminator zi/noapte și crepuscul.
export default function Globe({
  size = 420,
  centerLon = 0,
  viewLat = 8,
  tilt = 0,
  sub,
  showNight = true,
  showGraticule = true,
  showAxis = true,
  showArrows = false,
  markers = [],
  highlightLat = null,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pad = size * 0.12;
    const W = size + pad * 2;
    cv.width = W * dpr;
    cv.height = W * dpr;
    cv.style.width = `${W}px`;
    cv.style.height = `${W}px`;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);

    const R = size / 2;
    const cx = W / 2;
    const cy = W / 2;
    const proj = geoOrthographic().scale(R).translate([cx, cy]).rotate([-centerLon, -viewLat, tilt]).precision(0.4);
    const path = geoPath(proj, ctx);
    const center = [centerLon, viewLat];

    // Direcția spre Soare pe ecran (pentru iluminare)
    const sp = proj([sub.lon, sub.lat]);
    let lx = sp[0] - cx;
    let ly = sp[1] - cy;
    const sunVisible = geoDistance([sub.lon, sub.lat], center) < Math.PI / 2;
    if (!sunVisible) { lx = -lx; ly = -ly; }
    const ll = Math.hypot(lx, ly) || 1;
    const hx = cx + (lx / ll) * R * 0.45;
    const hy = cy + (ly / ll) * R * 0.45;

    // Atmosferă
    const glow = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.16);
    glow.addColorStop(0, 'rgba(120,190,255,0.55)');
    glow.addColorStop(0.35, 'rgba(80,150,255,0.18)');
    glow.addColorStop(1, 'rgba(60,120,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.16, 0, Math.PI * 2);
    ctx.fill();

    // Ocean
    const ocean = ctx.createRadialGradient(hx, hy, R * 0.05, cx, cy, R);
    ocean.addColorStop(0, '#3b8fd0');
    ocean.addColorStop(0.55, '#1d5f9e');
    ocean.addColorStop(1, '#0d3463');
    ctx.beginPath();
    path(sphere);
    ctx.fillStyle = ocean;
    ctx.fill();

    if (showGraticule) {
      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = 'rgba(255,255,255,0.13)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }

    // Uscat
    ctx.beginPath();
    path(land);
    const landGrad = ctx.createLinearGradient(cx, cy - R, cx, cy + R);
    landGrad.addColorStop(0, '#d9e3d0');
    landGrad.addColorStop(0.18, '#7aa267');
    landGrad.addColorStop(0.5, '#a5935c');
    landGrad.addColorStop(0.82, '#6f9a5c');
    landGrad.addColorStop(1, '#e3ebe0');
    ctx.fillStyle = landGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,50,30,0.5)';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    ctx.beginPath();
    path(borders);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.4;
    ctx.stroke();

    if (romania) {
      ctx.beginPath();
      path(romania);
      ctx.fillStyle = '#e07a45';
      ctx.fill();
    }

    // Paralela evidențiată
    if (highlightLat !== null) {
      const line = { type: 'LineString', coordinates: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, highlightLat]) };
      ctx.beginPath();
      path(line);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Ecuatorul
    ctx.beginPath();
    path({ type: 'LineString', coordinates: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 0]) });
    ctx.strokeStyle = 'rgba(255,209,102,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Noapte + crepuscul
    if (showNight) {
      const layers = nightLayers(sub);
      const alphas = [0.32, 0.16, 0.12, 0.12];
      layers.forEach((g, i) => {
        ctx.beginPath();
        path(g);
        ctx.fillStyle = `rgba(3,8,28,${alphas[i]})`;
        ctx.fill();
      });
    }

    // Umbrire margine (volum)
    const limb = ctx.createRadialGradient(cx - R * 0.15, cy - R * 0.2, R * 0.55, cx, cy, R);
    limb.addColorStop(0, 'rgba(0,0,0,0)');
    limb.addColorStop(1, 'rgba(0,0,20,0.45)');
    ctx.beginPath();
    path(sphere);
    ctx.fillStyle = limb;
    ctx.fill();

    // Reflexie speculară spre Soare
    if (showNight && sunVisible) {
      const spec = ctx.createRadialGradient(sp[0], sp[1], 0, sp[0], sp[1], R * 0.5);
      spec.addColorStop(0, 'rgba(255,250,220,0.35)');
      spec.addColorStop(1, 'rgba(255,250,220,0)');
      ctx.beginPath();
      path(sphere);
      ctx.fillStyle = spec;
      ctx.fill();
    }

    // Axa polilor
    if (showAxis) {
      const np = proj([0, 90]);
      let dx = np[0] - cx;
      let dy = np[1] - cy;
      const dl = Math.hypot(dx, dy) || 1;
      dx /= dl; dy /= dl;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(cx - dx * R * 1.22, cy - dy * R * 1.22);
      ctx.lineTo(cx - dx * R, cy - dy * R);
      ctx.moveTo(cx + dx * R, cy + dy * R);
      ctx.lineTo(cx + dx * R * 1.25, cy + dy * R * 1.25);
      ctx.stroke();
      ctx.setLineDash([]);
      // săgeata sensului de rotație (de la vest la est) în jurul polului N
      const ax = cx + dx * R * 1.15;
      const ay = cy + dy * R * 1.15;
      const px = -dy;
      const py = dx;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ax, ay, R * 0.16, R * 0.05, Math.atan2(py, px), 0.25 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '600 13px "Fira Sans", sans-serif';
      ctx.fillText('N', cx + dx * R * 1.3 - 5, cy + dy * R * 1.3 + 4);
      ctx.fillText('S', cx - dx * R * 1.3 - 4, cy - dy * R * 1.3 + 4);
    }

    // Vectori viteză liniară pe meridianul central
    if (showArrows) {
      [-60, -30, 0, 30, 60].forEach((lat) => {
        const p = proj([centerLon, lat]);
        const q = proj([centerLon + 4, lat]);
        let ex = q[0] - p[0];
        let ey = q[1] - p[1];
        const el = Math.hypot(ex, ey) || 1;
        ex /= el; ey /= el;
        const len = R * 0.32 * Math.cos(lat * DEG);
        drawArrow(ctx, p[0], p[1], p[0] + ex * len, p[1] + ey * len, '#ffd166');
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = '500 11px "Fira Sans", sans-serif';
        ctx.fillText(`${Math.round(465.1 * Math.cos(lat * DEG))} m/s`, p[0] + ex * len + 6, p[1] + ey * len + 4);
      });
    }

    // Marcaje orașe
    markers.forEach((m) => {
      if (geoDistance([m.lon, m.lat], center) > Math.PI / 2 - 0.02) return;
      const p = proj([m.lon, m.lat]);
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
      ctx.fillStyle = m.color || '#fff';
      ctx.fill();
      ctx.strokeStyle = '#0b1a2a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = '600 12px "Fira Sans", sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(5,15,30,0.8)';
      ctx.strokeText(m.name, p[0] + 8, p[1] - 6);
      ctx.fillStyle = '#fff';
      ctx.fillText(m.name, p[0] + 8, p[1] - 6);
    });
  }, [size, centerLon, viewLat, tilt, sub, showNight, showGraticule, showAxis, showArrows, markers, highlightLat]);

  return <canvas ref={ref} className="mp-globe-canvas" />;
}

function drawArrow(ctx, x1, y1, x2, y2, color) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 8 * Math.cos(a - 0.45), y2 - 8 * Math.sin(a - 0.45));
  ctx.lineTo(x2 - 8 * Math.cos(a + 0.45), y2 - 8 * Math.sin(a + 0.45));
  ctx.closePath();
  ctx.fill();
}
