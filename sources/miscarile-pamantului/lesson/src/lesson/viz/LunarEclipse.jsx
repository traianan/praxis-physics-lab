import { clamp } from '../astro.js';
import { Stars, Arrow } from '../ui.jsx';

// Eclipsa de Lună: Luna traversează umbra Pământului (secțiune la distanța Lunii, unități: minute de arc)
export const LUNAR = { Ru: 41, Rp: 76, Rm: 15.5, v: 0.51 }; // v = viteza Lunii față de umbră (′/min)
const W = 760;
const H = 440;
const CX = 380;
const CY = 220;
const S = 2.55; // px per minut de arc

export const DANJON = [
  { L: 0, name: 'L0 – foarte întunecată', desc: 'Luna aproape invizibilă la mijlocul totalității (după erupții vulcanice mari).', core: '#050404', edge: '#1d1412', op: 0.96 },
  { L: 1, name: 'L1 – întunecată', desc: 'Gri-brun închis, detaliile abia se disting.', core: '#140b08', edge: '#4a2a1c', op: 0.92 },
  { L: 2, name: 'L2 – roșu închis', desc: 'Roșu-ruginiu, centru foarte întunecat, margine mai luminoasă.', core: '#2a0e06', edge: '#8a3214', op: 0.86 },
  { L: 3, name: 'L3 – roșu-cărămiziu', desc: 'Roșu-cărămiziu, cu marginea umbrei luminoasă sau gălbuie.', core: '#4d1608', edge: '#c0521f', op: 0.8 },
  { L: 4, name: 'L4 – foarte luminoasă', desc: 'Cupru sau portocaliu, cu marginea umbrei albăstruie, foarte strălucitoare.', core: '#7a2a0c', edge: '#e88a3a', op: 0.72 },
];

export function lunarState(b, t) {
  const { Ru, Rp, Rm, v } = LUNAR;
  const x = -v * t;
  const d = Math.hypot(x, b);
  const umag = (Ru + Rm - d) / (2 * Rm);
  const pmag = (Rp + Rm - d) / (2 * Rm);
  let phase;
  if (d >= Rp + Rm) phase = t < 0 ? 'înainte de P1' : 'eclipsa s-a încheiat';
  else if (d >= Ru + Rm) phase = 'fază de penumbră (greu de observat)';
  else if (d > Ru - Rm) phase = 'fază parțială (umbra „mușcă” din Lună)';
  else phase = 'TOTALITATE – Luna roșie';
  return { x, d, umag, pmag, phase };
}

export function lunarContacts(b) {
  const { Ru, Rp, Rm, v } = LUNAR;
  const c = {};
  const at = (R) => Math.sqrt(R * R - b * b) / v;
  if (b < Rp + Rm) { c.P1 = -at(Rp + Rm); c.P4 = at(Rp + Rm); }
  if (b < Ru + Rm) { c.U1 = -at(Ru + Rm); c.U4 = at(Ru + Rm); }
  if (b < Ru - Rm) { c.U2 = -at(Ru - Rm); c.U3 = at(Ru - Rm); }
  return c;
}

const MARIA = [[-0.35, -0.3, 0.28], [0.05, -0.38, 0.22], [0.3, -0.1, 0.2], [-0.15, 0.05, 0.25], [0.15, 0.3, 0.16], [-0.45, 0.2, 0.14], [0.45, -0.45, 0.12]];

export default function LunarEclipse({ b, t, danjon = 2, showShadow = true }) {
  const { Ru, Rp, Rm } = LUNAR;
  const s = lunarState(b, t);
  const mx = CX + s.x * S;
  const my = CY - b * S;
  const rm = Rm * S;
  const dj = DANJON[danjon];
  const inUmbra = clamp(s.umag, 0, 1); // cât din diametru e în umbră
  const skyDark = clamp((s.pmag + 0.1) * 0.3, 0, 0.35) + inUmbra * 0.6;
  const moonGlow = 1 - clamp(inUmbra * 1.1, 0, 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <defs>
        <radialGradient id="le-sky" cx="50%" cy="45%" r="75%">
          <stop offset="0%" stopColor={`rgb(${Math.round(22 - skyDark * 18)},${Math.round(36 - skyDark * 28)},${Math.round(70 - skyDark * 56)})`} />
          <stop offset="100%" stopColor="#03060d" />
        </radialGradient>
        <radialGradient id="le-moon" cx="40%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#fbf8f0" />
          <stop offset="75%" stopColor="#d9d4c7" />
          <stop offset="100%" stopColor="#a8a293" />
        </radialGradient>
        <radialGradient id="le-pen" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={Rp * S}>
          <stop offset={`${(Ru / Rp) * 100}%`} stopColor="rgba(10,8,12,0.62)" />
          <stop offset="80%" stopColor="rgba(10,8,12,0.22)" />
          <stop offset="100%" stopColor="rgba(10,8,12,0)" />
        </radialGradient>
        <radialGradient id="le-umbra" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={Ru * S}>
          <stop offset="0%" stopColor={dj.core} />
          <stop offset="78%" stopColor={dj.edge} />
          <stop offset="100%" stopColor={dj.edge} />
        </radialGradient>
        <radialGradient id="le-halo">
          <stop offset="0%" stopColor="rgba(255,250,235,0.5)" />
          <stop offset="100%" stopColor="rgba(255,250,235,0)" />
        </radialGradient>
        <clipPath id="le-clip"><circle cx={mx} cy={my} r={rm} /></clipPath>
      </defs>
      <rect width={W} height={H} rx="14" fill="url(#le-sky)" />
      <g opacity={0.35 + skyDark}><Stars w={W} h={H} n={160} seed={77} /></g>

      {showShadow && (
        <g>
          <line x1="20" y1={CY} x2={W - 20} y2={CY} stroke="rgba(255,209,102,0.35)" strokeDasharray="6 6" />
          <text x={W - 24} y={CY - 6} textAnchor="end" fill="rgba(255,209,102,0.7)" fontSize="11">ecliptica</text>
          <line x1="20" y1={my} x2={W - 20} y2={my} stroke="rgba(159,211,255,0.3)" strokeDasharray="2 5" />
          <text x="24" y={my - 6} fill="rgba(159,211,255,0.7)" fontSize="11">← drumul Lunii (de la vest spre est)</text>
          <circle cx={CX} cy={CY} r={Rp * S} fill="rgba(80,90,120,0.08)" stroke="rgba(159,211,255,0.45)" strokeDasharray="5 4" />
          <circle cx={CX} cy={CY} r={Ru * S} fill="rgba(120,30,10,0.12)" stroke="rgba(255,138,92,0.65)" strokeDasharray="5 4" />
          <text x={CX} y={CY - Rp * S - 8} textAnchor="middle" fill="#9fd3ff" fontSize="11.5">penumbra (rază ≈ 1,27°)</text>
          <text x={CX} y={CY + Ru * S + 16} textAnchor="middle" fill="#ffb48f" fontSize="11.5">umbra (rază ≈ 0,68°)</text>
          <circle cx={CX} cy={CY} r="2.5" fill="rgba(255,255,255,0.5)" />
        </g>
      )}

      {/* Luna */}
      <circle cx={mx} cy={my} r={rm * 2.4} fill="url(#le-halo)" opacity={moonGlow} />
      <g clipPath="url(#le-clip)">
        <circle cx={mx} cy={my} r={rm} fill="url(#le-moon)" />
        {MARIA.map(([x, y, r]) => (
          <circle key={`${x}${y}`} cx={mx + x * rm} cy={my + y * rm} r={r * rm} fill="rgba(110,104,92,0.38)" />
        ))}
        <circle cx={mx + 0.2 * rm} cy={my + 0.62 * rm} r={0.06 * rm} fill="rgba(255,255,255,0.7)" />
        <circle cx={CX} cy={CY} r={Rp * S} fill="url(#le-pen)" />
        <circle cx={CX} cy={CY} r={Ru * S} fill="url(#le-umbra)" opacity={dj.op} />
        {danjon >= 3 && <circle cx={CX} cy={CY} r={Ru * S - 2} fill="none" stroke="rgba(120,200,255,0.35)" strokeWidth="5" />}
      </g>

      <text x="16" y="24" fill="#cfe3f5" fontSize="12">Vedere spre sud (emisfera nordică) · scară unghiulară reală · Luna intră în umbră cu marginea estică (stânga)</text>
    </svg>
  );
}

// De ce e Luna roșie: refracția și împrăștierea luminii în atmosfera Pământului
export function LunarRefraction() {
  const ex = 330;
  const ey = 130;
  const R = 62;
  const rays = [-1, 1].flatMap((s) => [0, 1, 2].map((i) => ({ s, i })));
  return (
    <svg viewBox="0 0 760 260" className="mp-svg mp-space">
      <defs>
        <radialGradient id="lr-atm">
          <stop offset="84%" stopColor="rgba(120,180,255,0)" />
          <stop offset="90%" stopColor="rgba(120,180,255,0.55)" />
          <stop offset="100%" stopColor="rgba(120,180,255,0)" />
        </radialGradient>
        <radialGradient id="lr-earth" cx="30%" cy="40%" r="80%">
          <stop offset="0%" stopColor="#5fb0f0" />
          <stop offset="60%" stopColor="#1f5f9f" />
          <stop offset="100%" stopColor="#0a1f3c" />
        </radialGradient>
        <radialGradient id="lr-moon" cx="40%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#d9663a" />
          <stop offset="100%" stopColor="#6e200c" />
        </radialGradient>
      </defs>
      <rect width="760" height="260" rx="14" fill="#07111c" />
      <Stars w={760} h={260} n={60} seed={5} />
      <circle cx="-30" cy={ey} r="120" fill="#ffcf3d" opacity="0.9" />
      <text x="16" y="24" fill="#ffe3a3" fontSize="12" fontWeight="700">Lumina Soarelui</text>
      <path d={`M ${ex} ${ey - R} L 700 ${ey - 22} L 700 ${ey + 22} L ${ex} ${ey + R} Z`} fill="rgba(0,0,0,0.55)" />
      {rays.map(({ s, i }) => {
        const y0 = ey + s * (R + 3 + i * 2.5);
        return (
          <g key={`${s}${i}`}>
            <line x1="90" y1={y0} x2={ex} y2={y0} stroke="#fff6cf" strokeWidth="1.2" opacity="0.8" />
            <path d={`M ${ex} ${y0} Q ${ex + 40} ${y0} 640 ${ey + s * (6 + i * 6)}`} fill="none" stroke={['#ff4d2e', '#ff7a3a', '#ffb050'][i]} strokeWidth="1.8" />
            <Arrow x1={ex - 6} y1={y0} x2={ex - 34} y2={y0 + s * 26} color="#6fb6ff" width={1.2} head={5} />
          </g>
        );
      })}
      <circle cx={ex} cy={ey} r={R + 10} fill="url(#lr-atm)" />
      <circle cx={ex} cy={ey} r={R} fill="url(#lr-earth)" />
      <circle cx="660" cy={ey} r="22" fill="url(#lr-moon)" />
      <text x={ex} y={ey + R + 30} textAnchor="middle" fill="#cfe3f5" fontSize="12">Pământul cu atmosfera (exagerată)</text>
      <text x="660" y={ey + 44} textAnchor="middle" fill="#ffb48f" fontSize="12">Luna în umbră</text>
      <text x="200" y={ey - 74} fill="#6fb6ff" fontSize="11.5">albastrul e împrăștiat (Rayleigh)</text>
      <text x="460" y={ey - 40} fill="#ff9a6a" fontSize="11.5">roșul e refractat spre umbră</text>
      <text x="16" y="248" fill="rgba(255,255,255,0.55)" fontSize="11">Luna eclipsată primește lumina tuturor răsăriturilor și apusurilor de pe Pământ în acel moment.</text>
    </svg>
  );
}
