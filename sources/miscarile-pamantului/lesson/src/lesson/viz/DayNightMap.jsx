import { useEffect, useRef } from 'react';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { land, borders, romania, graticule, nightLayers } from './geo.js';
import { EARTH } from '../astro.js';

// Hartă echirectangulară cu zona de zi/noapte, crepuscul și (opțional) fusurile orare.
export default function DayNightMap({ width = 760, sub, cities = [], showZones = false, latLine = null }) {
  const ref = useRef(null);
  const height = width / 2;

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = width * dpr;
    cv.height = height * dpr;
    cv.style.width = `${width}px`;
    cv.style.height = `${height}px`;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const proj = geoEquirectangular().scale(width / (2 * Math.PI)).translate([width / 2, height / 2]).precision(0.5);
    const path = geoPath(proj, ctx);

    const sea = ctx.createLinearGradient(0, 0, 0, height);
    sea.addColorStop(0, '#2a6fa8');
    sea.addColorStop(0.5, '#1f5f97');
    sea.addColorStop(1, '#2a6fa8');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, width, height);

    // Fusuri orare teoretice (15° fiecare), centrate pe meridiane multiple de 15°
    if (showZones) {
      for (let i = -12; i <= 12; i++) {
        const x0 = proj([i * 15 - 7.5, 0])[0];
        const x1 = proj([i * 15 + 7.5, 0])[0];
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(x0, 0, x1 - x0, height);
      }
    }

    ctx.beginPath();
    path(graticule);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    ctx.beginPath();
    path(land);
    ctx.fillStyle = '#86a86f';
    ctx.fill();
    ctx.beginPath();
    path(borders);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 0.4;
    ctx.stroke();
    if (romania) {
      ctx.beginPath();
      path(romania);
      ctx.fillStyle = '#e07a45';
      ctx.fill();
    }

    // Paralele speciale: Ecuator, tropice, cercuri polare
    const specials = [
      [0, 'Ecuator', 'rgba(255,209,102,0.9)'],
      [EARTH.tilt, 'Tropicul Racului', 'rgba(255,209,102,0.55)'],
      [-EARTH.tilt, 'Tropicul Capricornului', 'rgba(255,209,102,0.55)'],
      [90 - EARTH.tilt, 'Cercul polar de nord', 'rgba(170,220,255,0.7)'],
      [-(90 - EARTH.tilt), 'Cercul polar de sud', 'rgba(170,220,255,0.7)'],
    ];
    ctx.font = '500 10px "Fira Sans", sans-serif';
    specials.forEach(([lat, name, col]) => {
      const y = proj([0, lat])[1];
      ctx.strokeStyle = col;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = col;
      ctx.fillText(name, 6, y - 3);
    });

    if (latLine !== null) {
      const y = proj([0, latLine])[1];
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Noapte + crepuscul
    const layers = nightLayers(sub);
    const alphas = [0.4, 0.14, 0.12, 0.12];
    layers.forEach((g, i) => {
      ctx.beginPath();
      path(g);
      ctx.fillStyle = `rgba(4,10,35,${alphas[i]})`;
      ctx.fill();
    });

    // Linia de schimbare a datei (aprox. meridianul de 180°)
    if (showZones) {
      const x = proj([179.99, 0])[0];
      ctx.strokeStyle = '#ff8a65';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 1, 0);
      ctx.lineTo(x - 1, height);
      ctx.stroke();
      const x0 = proj([0, 0])[0];
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0, height);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '600 10px "Fira Sans", sans-serif';
      ctx.fillText('Greenwich 0°', x0 + 4, height - 6);
    }

    // Soarele la zenit (punctul subsolar)
    const [sx, sy] = proj([sub.lon, sub.lat]);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 26);
    sg.addColorStop(0, 'rgba(255,240,170,1)');
    sg.addColorStop(0.3, 'rgba(255,200,60,0.9)');
    sg.addColorStop(1, 'rgba(255,170,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();

    cities.forEach((c) => {
      const [x, y] = proj([c.lon, c.lat]);
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = '#0b1a2a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = '600 11px "Fira Sans", sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(5,15,30,0.75)';
      const label = c.label || c.name;
      ctx.strokeText(label, x + 6, y - 5);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, x + 6, y - 5);
    });
  }, [width, height, sub, cities, showZones, latLine]);

  return <canvas ref={ref} className="mp-map-canvas" />;
}
