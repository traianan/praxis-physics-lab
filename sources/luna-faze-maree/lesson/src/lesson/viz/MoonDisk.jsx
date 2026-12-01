import { useId, useMemo } from 'react';
import { DEG, norm360 } from '../astro.js';

// Mările lunare principale: [nume, latitudine, longitudine, semiaxă N–S, semiaxă E–V] (grade selenografice).
// Longitudinile estice (pozitive) apar în dreapta discului pentru un observator din emisfera nordică.
const MARIA = [
  ['Oceanus Procellarum', 22, -58, 20, 13],
  ['', 4, -50, 13, 10],
  ['', -6, -38, 8, 8],
  ['Mare Imbrium', 34, -17, 13, 18],
  ['Mare Frigoris', 56, -4, 5, 34],
  ['Mare Serenitatis', 28, 17.5, 10, 10],
  ['Mare Tranquillitatis', 8, 30, 10, 13],
  ['Mare Crisium', 17, 59, 8, 9],
  ['Mare Fecunditatis', -6, 51, 12, 8],
  ['Mare Nectaris', -15, 35, 5.5, 5],
  ['Mare Vaporum', 13, 4, 4.5, 6],
  ['Mare Nubium', -20, -16, 10, 11],
  ['Mare Cognitum', -10, -23, 5, 5],
  ['Mare Humorum', -24, -39, 6, 6],
  ['Mare Insularum', 8, -30, 6, 7],
];
// Cratere tinere și luminoase
const CRATERS = [
  ['Tycho', -43.3, -11.2, 2.8],
  ['Copernicus', 9.6, -20.1, 2.8],
  ['Kepler', 8.1, -38, 1.6],
  ['Aristarchus', 23.7, -47.4, 1.4],
  ['Plato', 51.6, -9.4, 3.3],
  ['Grimaldi', -5.2, -68.6, 5],
];

// Punct la distanța unghiulară r (grade) în direcția az de la (lat, lon)
function dest(lat, lon, r, az) {
  const p = lat * DEG;
  const d = r * DEG;
  const la = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(az));
  const lo = lon * DEG + Math.atan2(Math.sin(az) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(la));
  return [la, lo];
}

// Proiecție ortografică a sferei lunare văzute din punctul sub-terestru (l0, b0) – librația
export function project(la, lo, l0 = 0, b0 = 0) {
  const dl = lo - l0 * DEG;
  const B = b0 * DEG;
  let x = Math.cos(la) * Math.sin(dl);
  let y = Math.cos(B) * Math.sin(la) - Math.sin(B) * Math.cos(la) * Math.cos(dl);
  const c = Math.sin(B) * Math.sin(la) + Math.cos(B) * Math.cos(la) * Math.cos(dl);
  if (c < 0) { const k = Math.hypot(x, y) || 1; x /= k; y /= k; } // partea din spate se lipește de margine
  return [x, y, c];
}

function shape(lat, lon, a, b, l0, b0) {
  const pts = [];
  for (let k = 0; k < 36; k++) {
    const az = (k / 36) * 2 * Math.PI;
    const r = (a * b) / Math.hypot(b * Math.cos(az), a * Math.sin(az));
    pts.push(project(...dest(lat, lon, r, az), l0, b0));
  }
  return pts;
}

/**
 * Conturul părții luminate a discului (vedere din emisfera nordică, nordul în sus).
 * E = elongația Lunii față de Soare: 0 = Lună nouă, 90 = primul pătrar, 180 = plină.
 */
export function litPath(cx, cy, r, E) {
  const e = norm360(E);
  if (e < 0.6 || e > 359.4) return '';
  const rx = r * Math.abs(Math.cos(e * DEG));
  const top = `${cx},${cy - r}`;
  const bot = `${cx},${cy + r}`;
  if (e <= 180) return `M ${top} A ${r} ${r} 0 0 1 ${bot} A ${rx} ${r} 0 0 ${e < 90 ? 0 : 1} ${top} Z`;
  return `M ${top} A ${r} ${r} 0 0 0 ${bot} A ${rx} ${r} 0 0 ${e > 270 ? 1 : 0} ${top} Z`;
}

/**
 * Discul Lunii ca grup SVG: mările proiectate selenografic, faza și lumina cenușie.
 * Props: cx, cy, r, E (elongația), lib {lon, lat} (librația, grade), earthshine, labels, south (vedere din emisfera sudică).
 */
export function MoonFace({ cx, cy, r, E = 180, lib = { lon: 0, lat: 0 }, earthshine = true, labels = false, south = false, phase = true }) {
  const uid = useId().replace(/:/g, '');
  const l0 = lib.lon;
  const b0 = lib.lat;
  const maria = useMemo(
    () => MARIA.map(([n, la, lo, a, b]) => ({ n, pts: shape(la, lo, a, b, l0, b0), c: project(la * DEG, lo * DEG, l0, b0) })),
    [l0, b0],
  );
  const craters = useMemo(
    () => CRATERS.map(([n, la, lo, rr]) => ({ n, pts: shape(la, lo, rr, rr, l0, b0), c: project(la * DEG, lo * DEG, l0, b0) })),
    [l0, b0],
  );
  const tycho = project(-43.3 * DEG, -11.2 * DEG, l0, b0);
  const P = ([x, y]) => `${cx + x * r},${cy - y * r}`;
  const lit = phase ? litPath(cx, cy, r, E) : null;
  const full = !phase || Math.abs(norm360(E) - 180) < 0.6;

  return (
    <g transform={south ? `rotate(180 ${cx} ${cy})` : undefined}>
      <defs>
        <clipPath id={`${uid}c`}><circle cx={cx} cy={cy} r={r} /></clipPath>
        <radialGradient id={`${uid}l`} cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(40,30,20,0.32)" />
        </radialGradient>
        <radialGradient id={`${uid}g`} cx="50%" cy="50%" r="50%">
          <stop offset="78%" stopColor="rgba(255,250,230,0.22)" />
          <stop offset="100%" stopColor="rgba(255,250,230,0)" />
        </radialGradient>
        {!full && (
          <mask id={`${uid}m`}>
            <circle cx={cx} cy={cy} r={r + 1} fill="#fff" />
            {lit && <path d={lit} fill="#000" />}
          </mask>
        )}
      </defs>
      {full && <circle cx={cx} cy={cy} r={r * 1.28} fill={`url(#${uid}g)`} />}
      <g clipPath={`url(#${uid}c)`}>
        <circle cx={cx} cy={cy} r={r} fill="#d9d4c8" />
        {maria.map((m, i) => <polygon key={i} points={m.pts.map(P).join(' ')} fill="#8f8b84" opacity="0.82" />)}
        {/* razele craterului Tycho */}
        {tycho[2] > 0.1 && Array.from({ length: 14 }, (_, k) => {
          const a = (k / 14) * 2 * Math.PI + 0.3;
          const L = r * (0.25 + 0.35 * ((k * 7) % 5) / 5);
          return <line key={k} x1={cx + tycho[0] * r} y1={cy - tycho[1] * r} x2={cx + tycho[0] * r + Math.cos(a) * L} y2={cy - tycho[1] * r + Math.sin(a) * L} stroke="rgba(255,255,250,0.22)" strokeWidth={r * 0.012} />;
        })}
        {craters.map((c, i) => <polygon key={i} points={c.pts.map(P).join(' ')} fill={c.n === 'Grimaldi' || c.n === 'Plato' ? '#7d7a74' : '#f4f1ea'} opacity={c.c[2] > 0 ? 0.9 : 0} />)}
        <circle cx={cx} cy={cy} r={r} fill={`url(#${uid}l)`} />
        {!full && (
          <circle cx={cx} cy={cy} r={r + 1} fill={earthshine ? 'rgba(8,14,28,0.86)' : 'rgba(6,9,16,0.985)'} mask={`url(#${uid}m)`} />
        )}
      </g>
      {labels && maria.filter((m) => m.n && m.c[2] > 0.25).map((m) => (
        <text
          key={m.n}
          x={cx + m.c[0] * r}
          y={cy - m.c[1] * r + 3}
          textAnchor="middle"
          fontSize={Math.max(8, r * 0.052)}
          fill="#fff"
          stroke="rgba(0,0,0,0.55)"
          strokeWidth="2.4"
          paintOrder="stroke"
          transform={south ? `rotate(180 ${cx + m.c[0] * r} ${cy - m.c[1] * r})` : undefined}
        >
          {m.n.replace('Mare ', 'M. ').replace('Oceanus ', 'Oc. ')}
        </text>
      ))}
    </g>
  );
}

// Disc lunar autonom (SVG pătrat)
export default function MoonDisk({ size = 220, bg = '#07111c', ...rest }) {
  const r = size * 0.4;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mp-svg" style={{ maxWidth: size, margin: '0 auto' }}>
      <rect width={size} height={size} rx="14" fill={bg} />
      <MoonFace cx={size / 2} cy={size / 2} r={r} {...rest} />
    </svg>
  );
}
