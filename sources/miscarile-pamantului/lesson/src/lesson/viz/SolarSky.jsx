import { useMemo } from 'react';
import { overlapArea, clamp } from '../astro.js';

// Eclipsa de Soare văzută de pe Pământ (privind spre sud, emisfera nordică: vestul e în dreapta).
// k = raza aparentă a Lunii / raza aparentă a Soarelui; b = distanța minimă dintre centre (în raze solare)
export const REL_SPEED = 0.025; // raze solare pe minut (viteza Lunii față de Soare, local)
const W = 760;
const H = 420;
const SX = 380;
const SY = 178;
const RS = 72;

export function eclipseState(k, b, t) {
  const x = -REL_SPEED * t; // t < 0: Luna e la vest (dreapta) de Soare
  const d = Math.hypot(x, b);
  const obs = overlapArea(1, k, d) / Math.PI;
  const mag = clamp((1 + k - d) / 2, 0, 2);
  const gap = d + 1 - k; // cât din limbul solar mai iese de sub Lună (raze solare); ≤ 0 = totalitate
  let phase;
  if (d >= 1 + k) phase = t < 0 ? 'înainte de primul contact' : 'eclipsa s-a încheiat';
  else if (k >= 1 && d <= k - 1) phase = 'TOTALITATE';
  else if (k < 1 && d <= 1 - k) phase = 'fază inelară („inelul de foc”)';
  else phase = 'fază parțială';
  return { x, d, obs, mag, gap, phase };
}

export function contacts(k, b) {
  const c = {};
  if (b < 1 + k) {
    const t1 = Math.sqrt((1 + k) ** 2 - b * b) / REL_SPEED;
    c.C1 = -t1;
    c.C4 = t1;
  }
  if (b < Math.abs(k - 1)) {
    const t2 = Math.sqrt((k - 1) ** 2 - b * b) / REL_SPEED;
    c.C2 = -t2;
    c.C3 = t2;
  }
  return c;
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, f) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * f)).join(',')})`;
};

// Protuberanțe (unghi, înălțime, lățime) și jeturile coroanei – fixe, generate determinist
const PROMS = [[20, 0.07, 9], [95, 0.05, 6], [160, 0.09, 12], [215, 0.04, 7], [300, 0.06, 10], [338, 0.05, 6]];
const STREAMERS = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * 360 + Math.sin(i * 7.3) * 8;
  const eq = Math.abs(Math.cos(((a - 12) * Math.PI) / 180)); // mai lungi spre ecuatorul solar
  return { a, len: 1.6 + eq * 1.9 + (Math.sin(i * 3.1) + 1) * 0.35, w: 0.12 + eq * 0.16 };
});
const BEADS = Array.from({ length: 31 }, (_, i) => ({ a: -30 + i * 2, v: (Math.sin(i * 12.9898) * 43758.5453) % 1 }));

export default function SolarSky({ k, b, t, filter = false }) {
  const s = eclipseState(k, b, t);
  const mx = SX + s.x * RS;
  const my = SY - b * RS;
  const rm = k * RS;
  const total = k >= 1 && s.gap <= 0;

  // luminozitatea cerului: aproape neschimbată până la ~90 %, apoi scade rapid
  const light = total ? 0 : Math.pow(clamp((1 - s.obs) / 0.2, 0, 1), 0.65);
  const dark = 1 - light;
  const corona = k >= 1 ? clamp(1 - s.gap / 0.035, 0, 1) : 0;
  const diamond = k >= 1 && s.gap > 0 && s.gap < 0.035 ? 1 - s.gap / 0.035 : 0;

  // direcția (din centrul Lunii spre centrul Soarelui) – acolo rămâne ultima „seceră”
  const ux = s.d > 1e-6 ? (SX - mx) / (s.d * RS) : 1;
  const uy = s.d > 1e-6 ? (SY - my) / (s.d * RS) : 0;
  const base = Math.atan2(uy, ux);
  const limb = { x: SX + ux * RS, y: SY + uy * RS };

  const beads = useMemo(() => {
    if (!(k >= 1 && s.gap > -0.004 && s.gap < 0.014)) return [];
    return BEADS.map((bd) => {
      const a = base + (bd.a * Math.PI) / 180;
      const px = SX + Math.cos(a) * RS;
      const py = SY + Math.sin(a) * RS;
      const valley = 0.004 + Math.abs(bd.v) * 0.012; // văile de pe marginea Lunii lasă lumina să treacă
      const dist = Math.hypot(px - mx, py - my) / RS;
      return dist > k - valley ? { x: px, y: py, r: 1.2 + Math.abs(bd.v) * 2.2 } : null;
    }).filter(Boolean);
  }, [k, s.gap, base, mx, my]);

  const skyTop = filter ? '#000000' : mix('#2f7fd0', '#050a1c', dark);
  const skyBot = filter ? '#000000' : mix('#bfe3ff', total ? '#e0743a' : '#5a4560', dark);
  const skyMid = filter ? '#000000' : mix('#6fb2ea', total ? '#1a1a3a' : '#0c1430', dark);
  const ground = mix('#2f4a35', '#05070a', Math.max(dark, 0.25));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-sky">
      <defs>
        <linearGradient id="ss-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="70%" stopColor={skyMid} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
        <radialGradient id="ss-sun">
          <stop offset="0%" stopColor={filter ? '#ffd08a' : '#ffffff'} />
          <stop offset="70%" stopColor={filter ? '#ffa94d' : '#fff6d8'} />
          <stop offset="100%" stopColor={filter ? '#e06d1f' : '#ffd98a'} />
        </radialGradient>
        <radialGradient id="ss-glare">
          <stop offset="0%" stopColor="rgba(255,255,240,0.9)" />
          <stop offset="100%" stopColor="rgba(255,255,240,0)" />
        </radialGradient>
        <radialGradient id="ss-corona">
          <stop offset="28%" stopColor="rgba(255,255,255,0.95)" />
          <stop offset="40%" stopColor="rgba(220,235,255,0.55)" />
          <stop offset="70%" stopColor="rgba(160,190,255,0.12)" />
          <stop offset="100%" stopColor="rgba(160,190,255,0)" />
        </radialGradient>
        <radialGradient id="ss-diamond">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="25%" stopColor="rgba(255,255,255,0.8)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
        <filter id="ss-blur"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>

      <rect width={W} height={H} fill="url(#ss-sky)" />

      {/* stele și planete care apar în întuneric */}
      {!filter && (
        <g opacity={clamp((dark - 0.55) / 0.45, 0, 1)}>
          <circle cx="170" cy="120" r="3.2" fill="#fffbe8" />
          <text x="180" y="116" fill="rgba(255,255,255,0.7)" fontSize="11">Venus</text>
          <circle cx="612" cy="96" r="2.3" fill="#fff3d6" />
          <text x="620" y="92" fill="rgba(255,255,255,0.6)" fontSize="11">Jupiter</text>
          {[[80, 60], [270, 40], [520, 70], [700, 150], [470, 30], [60, 200], [690, 230], [300, 250]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="#fff" />
          ))}
        </g>
      )}

      {/* strălucirea din jurul Soarelui */}
      {!filter && light > 0 && <circle cx={SX} cy={SY} r={RS * 3.2} fill="url(#ss-glare)" opacity={0.55 * light} />}

      {/* coroana solară (numai la totalitate) */}
      {!filter && corona > 0 && (
        <g opacity={corona}>
          <circle cx={SX} cy={SY} r={RS * 3.3} fill="url(#ss-corona)" />
          <g filter="url(#ss-blur)">
            {STREAMERS.map((st) => {
              const a = (st.a * Math.PI) / 180;
              const n = [-Math.sin(a), Math.cos(a)];
              const p0 = [SX + Math.cos(a) * RS, SY + Math.sin(a) * RS];
              const p1 = [SX + Math.cos(a) * RS * st.len, SY + Math.sin(a) * RS * st.len];
              const w = st.w * RS;
              return (
                <path
                  key={st.a}
                  d={`M ${p0[0] + n[0] * w} ${p0[1] + n[1] * w} Q ${(p0[0] + p1[0]) / 2 + n[0] * w * 0.6} ${(p0[1] + p1[1]) / 2 + n[1] * w * 0.6} ${p1[0]} ${p1[1]} Q ${(p0[0] + p1[0]) / 2 - n[0] * w * 0.6} ${(p0[1] + p1[1]) / 2 - n[1] * w * 0.6} ${p0[0] - n[0] * w} ${p0[1] - n[1] * w} Z`}
                  fill="rgba(235,242,255,0.33)"
                />
              );
            })}
          </g>
        </g>
      )}

      {/* discul solar */}
      <circle cx={SX} cy={SY} r={RS} fill="url(#ss-sun)" />

      {/* cromosfera și protuberanțele, vizibile doar când fotosfera e acoperită */}
      {!filter && corona > 0.3 && (
        <g opacity={corona}>
          {PROMS.map(([a, hgt, w]) => {
            const r = (a * Math.PI) / 180;
            const base1 = r - (w / 2) * (Math.PI / 180) * 2;
            const base2 = r + (w / 2) * (Math.PI / 180) * 2;
            const top = RS * (1 + hgt);
            return (
              <path
                key={a}
                d={`M ${SX + Math.cos(base1) * RS} ${SY + Math.sin(base1) * RS} Q ${SX + Math.cos(r - 0.05) * top * 1.08} ${SY + Math.sin(r - 0.05) * top * 1.08} ${SX + Math.cos(r) * top} ${SY + Math.sin(r) * top} Q ${SX + Math.cos(r + 0.06) * top} ${SY + Math.sin(r + 0.06) * top} ${SX + Math.cos(base2) * RS} ${SY + Math.sin(base2) * RS} Z`}
                fill="#ff3d6e"
                opacity="0.9"
              />
            );
          })}
          <circle cx={SX} cy={SY} r={RS + 1.5} fill="none" stroke="#ff4f7a" strokeWidth="2.2" opacity="0.8" />
        </g>
      )}

      {/* Luna (silueta neagră; nu o vedem decât în fața Soarelui) */}
      <circle cx={mx} cy={my} r={rm} fill={filter ? '#000' : total ? '#07080c' : mix('#1c2230', '#06070b', dark)} />

      {/* inelul cu diamant și perlele lui Baily */}
      {!filter && diamond > 0 && (
        <g>
          <circle cx={limb.x} cy={limb.y} r={18 + diamond * 40} fill="url(#ss-diamond)" opacity={0.6 + diamond * 0.4} />
          <line x1={limb.x - 60 * diamond} y1={limb.y} x2={limb.x + 60 * diamond} y2={limb.y} stroke="rgba(255,255,255,0.7)" strokeWidth="1.2" />
          <line x1={limb.x} y1={limb.y - 60 * diamond} x2={limb.x} y2={limb.y + 60 * diamond} stroke="rgba(255,255,255,0.7)" strokeWidth="1.2" />
        </g>
      )}
      {!filter && beads.map((bd, i) => <circle key={i} cx={bd.x} cy={bd.y} r={bd.r} fill="#fff" />)}

      {/* peisajul, cu „apusul de 360°” la totalitate */}
      <path
        d={`M 0 ${H} L 0 352 C 60 338 120 344 170 350 C 210 340 250 326 300 334 C 350 342 380 356 440 352 C 500 346 540 330 600 336 C 650 342 700 350 760 340 L 760 ${H} Z`}
        fill={ground}
      />
      {[[96, 350], [118, 348], [636, 338], [654, 340], [672, 341]].map(([x, y]) => (
        <g key={x} fill={ground}>
          <rect x={x - 1.5} y={y - 22} width="3" height="22" />
          <circle cx={x} cy={y - 26} r="9" />
        </g>
      ))}
      <text x="16" y={H - 14} fill="rgba(255,255,255,0.75)" fontSize="11">← est</text>
      <text x={W - 16} y={H - 14} textAnchor="end" fill="rgba(255,255,255,0.75)" fontSize="11">(privim spre sud)   vest →</text>
      {filter && <text x="16" y="24" fill="#ffd08a" fontSize="12" fontWeight="600">Vedere prin filtru solar ISO 12312-2</text>}
      {total && !filter && <text x={W / 2} y="30" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700" letterSpacing="2">TOTALITATE · coroana solară vizibilă</text>}
    </svg>
  );
}

// Bara de timp cu marcajele contactelor
export function EclipseTimeline({ t, min, max, marks, onChange }) {
  const pct = (v) => ((v - min) / (max - min)) * 100;
  return (
    <div className="mp-timeline">
      <input type="range" min={min} max={max} step={0.05} value={t} onChange={(e) => onChange(parseFloat(e.target.value))} aria-label="Momentul eclipsei" />
      <div className="mp-timeline-marks">
        {Object.entries(marks).map(([k, v]) => (
          <span key={k} style={{ left: `${pct(v)}%` }} onClick={() => onChange(v + (k === 'C2' || k === 'U2' ? 0.05 : 0))}>
            {k}
          </span>
        ))}
        <span className="is-max" style={{ left: `${pct(0)}%` }} onClick={() => onChange(0)}>max</span>
      </div>
    </div>
  );
}
