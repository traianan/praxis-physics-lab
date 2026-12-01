import { useMemo } from 'react';
import { DEG, ORBIT, orbitState, doyForSunLon, fmtDate, SEASON_POINTS, solveKepler } from '../astro.js';
import { Stars } from '../ui.jsx';

const SEASON_DOYS = SEASON_POINTS.map((p) => ({ ...p, doy: doyForSunLon(p.lon) }));
const POLE_DIR = 90 - ORBIT.lonPeri; // direcția proiecției axei polilor în cadrul periheliu = +x

// Orbita eliptică a Pământului (vedere de deasupra Polului Nord ecliptic)
export default function Orbit({ doy, eDraw = ORBIT.e, showSectors = false, showSeasons = true, width = 760 }) {
  const W = 760;
  const H = 484;
  const cx = W / 2;
  const cy = H / 2 + 2;
  const A = 188;
  const B = A * Math.sqrt(1 - eDraw * eDraw);
  const c = A * eDraw;
  const F = { x: cx + c, y: cy }; // Soarele în focarul din dreapta (periheliul la dreapta)

  const posAt = (d) => {
    const st = orbitState(d, eDraw);
    const r = (A * (1 - eDraw * eDraw)) / (1 + eDraw * Math.cos(st.nu));
    return { x: F.x + r * Math.cos(st.nu), y: F.y - r * Math.sin(st.nu), nu: st.nu };
  };

  const E = posAt(doy);
  const sunAng = Math.atan2(-(F.y - E.y), F.x - E.x); // spre Soare (unghi matematic)

  const sectors = useMemo(() => {
    if (!showSectors) return [];
    const res = [];
    for (let k = 0; k < 12; k++) {
      const d0 = ORBIT.periDoy + k * (ORBIT.Tanom / 12);
      const pts = [];
      for (let j = 0; j <= 20; j++) {
        const M = (2 * Math.PI * (k + j / 20)) / 12;
        const Ek = solveKepler(M, eDraw);
        const x = cx + A * Math.cos(Ek);
        const y = cy - B * Math.sin(Ek);
        pts.push(`${x},${y}`);
      }
      res.push({ d: `M ${F.x},${F.y} L ${pts.join(' L ')} Z`, k, d0 });
    }
    return res;
  }, [showSectors, eDraw, A, B, cx, cy, F.x, F.y]);

  const rE = 17;
  // proiecția Polului Nord pe planul orbitei: R·sin 23,44° ≈ 0,4 R, mereu spre aceeași direcție din spațiu
  const nPole = { x: E.x + rE * 0.398 * Math.cos(POLE_DIR * DEG), y: E.y - rE * 0.398 * Math.sin(POLE_DIR * DEG) };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space" style={{ maxWidth: width, margin: "0 auto" }}>
      <defs>
        <radialGradient id="or-sun">
          <stop offset="0%" stopColor="#fffbe6" />
          <stop offset="40%" stopColor="#ffd34d" />
          <stop offset="100%" stopColor="#ff8c1a" />
        </radialGradient>
        <radialGradient id="or-glow">
          <stop offset="0%" stopColor="rgba(255,190,60,0.6)" />
          <stop offset="100%" stopColor="rgba(255,140,0,0)" />
        </radialGradient>
        <radialGradient id="or-earth" cx="35%" cy="40%" r="80%">
          <stop offset="0%" stopColor="#6cc0ff" />
          <stop offset="60%" stopColor="#2266a8" />
          <stop offset="100%" stopColor="#0c2d55" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={170} seed={21} />

      {sectors.map((s) => (
        <path key={s.k} d={s.d} fill={s.k % 2 ? 'rgba(255,209,102,0.14)' : 'rgba(110,180,255,0.14)'} stroke="rgba(255,255,255,0.12)" />
      ))}

      <ellipse cx={cx} cy={cy} rx={A} ry={B} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
      <line x1={cx - A} y1={cy} x2={cx + A} y2={cy} stroke="rgba(255,255,255,0.15)" strokeDasharray="3 5" />
      {eDraw > 0.05 && <circle cx={cx - c} cy={cy} r="3" fill="rgba(255,255,255,0.4)" />}

      {/* periheliu / afeliu */}
      <circle cx={cx + A} cy={cy} r="4" fill="#ff8a5c" />
      <text x={cx + A - 6} y={cy + 22} textAnchor="end" fill="#ffb48f" fontSize="12" fontWeight="600">Periheliu ~3 ian.</text>
      <text x={cx + A - 6} y={cy + 37} textAnchor="end" fill="#ffb48f" fontSize="11">147,1 mil. km</text>
      <circle cx={cx - A} cy={cy} r="4" fill="#9fd3ff" />
      <text x={cx - A + 6} y={cy + 22} fill="#9fd3ff" fontSize="12" fontWeight="600">Afeliu ~4 iul.</text>
      <text x={cx - A + 6} y={cy + 37} fill="#9fd3ff" fontSize="11">152,1 mil. km</text>

      {showSeasons && SEASON_DOYS.map((p) => {
        const q = posAt(p.doy);
        const dx = q.x - cx;
        const dy = q.y - cy;
        const l = Math.hypot(dx, dy);
        return (
          <g key={p.lon}>
            <line x1={F.x} y1={F.y} x2={q.x} y2={q.y} stroke="rgba(255,209,102,0.25)" strokeDasharray="2 4" />
            <circle cx={q.x} cy={q.y} r="4" fill="#ffd166" />
            <text x={q.x + (dx / l) * 18} y={q.y + (dy / l) * 18 + 4} textAnchor={dx > 30 ? 'start' : dx < -30 ? 'end' : 'middle'} fill="#ffe3a3" fontSize="11.5" fontWeight="600">
              {p.short} · {fmtDate(p.doy)}
            </text>
          </g>
        );
      })}

      <circle cx={F.x} cy={F.y} r="70" fill="url(#or-glow)" />
      <circle cx={F.x} cy={F.y} r="26" fill="url(#or-sun)" />

      {/* raza vectoare */}
      <line x1={F.x} y1={F.y} x2={E.x} y2={E.y} stroke="rgba(255,209,102,0.7)" strokeWidth="1.2" />

      {/* Pământul */}
      <circle cx={E.x} cy={E.y} r={rE + 6} fill="rgba(110,180,255,0.2)" />
      <circle cx={E.x} cy={E.y} r={rE} fill="url(#or-earth)" />
      <path
        d={`M ${E.x + rE * Math.cos(sunAng + Math.PI / 2)} ${E.y - rE * Math.sin(sunAng + Math.PI / 2)} A ${rE} ${rE} 0 0 0 ${E.x + rE * Math.cos(sunAng - Math.PI / 2)} ${E.y - rE * Math.sin(sunAng - Math.PI / 2)} Z`}
        fill="rgba(2,6,22,0.65)"
      />
      <line x1={E.x - (nPole.x - E.x) * 3.2} y1={E.y - (nPole.y - E.y) * 3.2} x2={E.x + (nPole.x - E.x) * 3.2} y2={E.y + (nPole.y - E.y) * 3.2} stroke="#fff" strokeWidth="1.5" />
      <circle cx={nPole.x} cy={nPole.y} r="3" fill="#fff" />
      <text x={E.x + 24} y={E.y - 18} fill="#fff" fontSize="13" fontWeight="700">{fmtDate(doy, true)}</text>

      {/* sensul mișcării */}
      <text x="16" y="24" fill="#cfe3f5" fontSize="12">Vedere de deasupra Polului Nord · sens de mișcare: antiorar (direct)</text>
      <text x="16" y={H - 14} fill="rgba(255,255,255,0.55)" fontSize="11">
        {eDraw > ORBIT.e + 0.001
          ? `Excentricitate exagerată (e = ${eDraw.toFixed(2)}) ca să se vadă legea a II-a a lui Kepler. Reală: e = 0,0167.`
          : 'Excentricitate reală e = 0,0167: orbita pare un cerc, dar Soarele nu este în centru.'}
      </text>
    </svg>
  );
}
