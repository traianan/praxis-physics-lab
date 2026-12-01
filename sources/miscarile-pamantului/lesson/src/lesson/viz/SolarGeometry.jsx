import { EARTH, MOON, SUN, ORBIT, RAD, nf } from '../astro.js';
import { Stars } from '../ui.jsx';

// Geometria unei eclipse de Soare: conurile de umbră, penumbră și antumbră ale Lunii.
// Scara transversală este reală (R Pământ = 80 px); distanțele pe axă sunt comprimate de ~17 ori.
const W = 760;
const H = 380;
const RE_PX = 80;
const LAT = RE_PX / EARTH.Rmean; // px/km pe verticală
const AX = 0.00075; // px/km pe axă

export function solarGeometry(dMoon, dSun, gamma) {
  const D = dSun - dMoon; // distanța Soare–Lună (km)
  const L = (D * MOON.R) / (SUN.R - MOON.R); // lungimea conului de umbră
  const toSurf = dMoon - EARTH.Rmean;
  const rU = MOON.R - (toSurf * (SUN.R - MOON.R)) / D; // raza umbrei (>0) / antumbrei (<0) la suprafață
  const rP = MOON.R + (toSurf * (SUN.R + MOON.R)) / D;
  const angMoon = 2 * Math.atan(MOON.R / toSurf) * RAD * 60; // arcmin
  const angSun = 2 * Math.atan(SUN.R / dSun) * RAD * 60;
  const g = Math.abs(gamma);
  let type;
  if (g < 1) type = rU > 0 ? 'totală' : 'inelară';
  else if (g < 1 + Math.abs(rU) / EARTH.Rmean) type = rU > 0 ? 'totală (necentrală)' : 'inelară (necentrală)';
  else if (g < 1 + rP / EARTH.Rmean) type = 'parțială';
  else type = 'nu are loc';
  return { D, L, rU, rP, angMoon, angSun, type, toSurf };
}

export default function SolarGeometry({ dMoon = MOON.mean, dSun = ORBIT.a, gamma = 0 }) {
  const g = solarGeometry(dMoon, dSun, gamma);
  const cy = H / 2;
  const xE = 610; // marginea Pământului dinspre Soare
  const ec = { x: xE + RE_PX, y: cy };
  const xM = xE - g.toSurf * AX;
  const yM = cy - gamma * RE_PX;
  const rM = MOON.R * LAT;
  const slopeU = (rM - g.rU * LAT) / (g.toSurf * AX); // convergența umbrei (px/px)
  const slopeP = (g.rP * LAT - rM) / (g.toSurf * AX);
  const xApex = xM + rM / slopeU;
  const xEnd = W + 20;
  const yAt = (x, s, sign) => yM + sign * (rM - s * (x - xM));

  // conul de umbră/antumbră (până la apex, apoi diverge)
  const umbra = `M ${xM} ${yM - rM} L ${xApex} ${yM} L ${xM} ${yM + rM} Z`;
  const antumbra = xApex < xEnd
    ? `M ${xApex} ${yM} L ${xEnd} ${yAt(xEnd, slopeU, -1)} L ${xEnd} ${yAt(xEnd, slopeU, 1)} Z`
    : null;
  const pen = `M ${xM} ${yM - rM} L ${xEnd} ${yM - rM - slopeP * (xEnd - xM)} L ${xEnd} ${yM + rM + slopeP * (xEnd - xM)} L ${xM} ${yM + rM} Z`;

  // pata de umbră pe suprafața Pământului (punctul unde axa întâlnește sfera)
  const hitY = Math.max(-RE_PX + 0.5, Math.min(RE_PX - 0.5, yM - cy));
  const hitX = ec.x - Math.sqrt(RE_PX * RE_PX - hitY * hitY);
  const spotR = Math.abs(g.rU) * LAT;
  const penR = g.rP * LAT;
  const total = g.rU > 0;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <defs>
        <radialGradient id="sg-sun" cx="100%" cy="50%" r="100%">
          <stop offset="0%" stopColor="#fff6cf" />
          <stop offset="35%" stopColor="#ffd34d" />
          <stop offset="80%" stopColor="#ff8c1a" />
          <stop offset="100%" stopColor="#ff6a00" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sg-pen" x1="0" x2="1">
          <stop offset="0%" stopColor="rgba(120,150,200,0.05)" />
          <stop offset="100%" stopColor="rgba(120,150,200,0.22)" />
        </linearGradient>
        <radialGradient id="sg-earth" cx="20%" cy="40%" r="90%">
          <stop offset="0%" stopColor="#7cc6ff" />
          <stop offset="45%" stopColor="#2a6fb3" />
          <stop offset="100%" stopColor="#081d38" />
        </radialGradient>
        <radialGradient id="sg-moon" cx="25%" cy="45%" r="80%">
          <stop offset="0%" stopColor="#e9e6df" />
          <stop offset="60%" stopColor="#9c988f" />
          <stop offset="100%" stopColor="#3a3833" />
        </radialGradient>
        <clipPath id="sg-earth-clip"><circle cx={ec.x} cy={ec.y} r={RE_PX} /></clipPath>
      </defs>
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={110} seed={33} />

      {/* Soarele, în stânga (departe) */}
      <ellipse cx="-40" cy={cy} rx="150" ry="230" fill="url(#sg-sun)" />
      <text x="16" y="26" fill="#ffe3a3" fontSize="12.5" fontWeight="700">Soarele</text>
      <text x="16" y="42" fill="rgba(255,227,163,0.7)" fontSize="11">la {nf(dSun / 1e6, 1)} mil. km</text>

      {/* razele tangente care definesc conurile */}
      {[-1, 1].map((s) => (
        <g key={s} stroke="rgba(255,209,102,0.35)" strokeWidth="1">
          <line x1="100" y1={yAt(100, slopeU, s)} x2={xM} y2={yM + s * rM} />
          <line x1="100" y1={yM + s * (rM + slopeP * (xM - 100))} x2={xM} y2={yM - s * rM} />
        </g>
      ))}

      <path d={pen} fill="url(#sg-pen)" />
      <path d={umbra} fill="rgba(0,0,0,0.85)" stroke="rgba(255,255,255,0.25)" strokeWidth="0.8" />
      {antumbra && <path d={antumbra} fill="rgba(255,138,92,0.18)" stroke="rgba(255,138,92,0.5)" strokeDasharray="4 3" />}

      {/* Pământul */}
      <circle cx={ec.x} cy={ec.y} r={RE_PX + 7} fill="rgba(110,180,255,0.18)" />
      <circle cx={ec.x} cy={ec.y} r={RE_PX} fill="url(#sg-earth)" />
      <g clipPath="url(#sg-earth-clip)">
        <path d={`M ${ec.x} ${ec.y - RE_PX} A ${RE_PX} ${RE_PX} 0 0 1 ${ec.x} ${ec.y + RE_PX} Z`} fill="rgba(2,6,20,0.6)" />
        {g.type !== 'nu are loc' && (
          <>
            <ellipse cx={hitX} cy={yM} rx={penR * 0.55} ry={penR} fill="rgba(0,0,0,0.28)" />
            {g.type !== 'parțială' && (
              <ellipse cx={hitX + 1} cy={yM} rx={Math.max(2, spotR * 0.5)} ry={Math.max(2.5, spotR)} fill={total ? '#000' : 'rgba(255,138,92,0.9)'} />
            )}
          </>
        )}
      </g>
      <text x={ec.x} y={ec.y + RE_PX + 22} textAnchor="middle" fill="#cfe3f5" fontSize="12" fontWeight="600">Pământul</text>

      {/* Luna */}
      <circle cx={xM} cy={yM} r={rM} fill="url(#sg-moon)" />
      <text x={xM} y={yM - rM - 10} textAnchor="middle" fill="#e8e5de" fontSize="12" fontWeight="600">Luna</text>

      {/* etichete */}
      {xApex < xE && (
        <g>
          <text x={(xApex + xE) / 2} y={yM - 28} textAnchor="middle" fill="#ffb48f" fontSize="11.5" fontWeight="600">antumbra</text>
          <circle cx={xApex} cy={yM} r="2.5" fill="#ffb48f" />
        </g>
      )}
      <text x={xM + 34} y={yM + 4} fill="#fff" fontSize="11" fontWeight="600">umbra</text>
      <text x={xM + 150} y={yM - rM - slopeP * 150 - 6} fill="#9fd3ff" fontSize="11">penumbra</text>

      <text x="16" y={H - 14} fill="rgba(255,255,255,0.55)" fontSize="11">
        Razele corpurilor la scară reală; distanțele pe direcția Soare–Pământ comprimate de ~17× (Soarele ar fi la ~150 m în stânga).
      </text>
    </svg>
  );
}
