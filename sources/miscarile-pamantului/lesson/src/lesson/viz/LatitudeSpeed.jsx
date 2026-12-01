import { DEG, EARTH, vEquator, nf } from '../astro.js';
import { Arrow, Stars } from '../ui.jsx';

// Secțiune prin Pământ + graficul v(φ) = v_Ecuator · cos φ
export default function LatitudeSpeed({ lat }) {
  const W = 760;
  const H = 360;
  const cx = 175;
  const cy = 185;
  const R = 128;
  const phi = lat * DEG;
  const px = cx + R * Math.cos(phi);
  const py = cy - R * Math.sin(phi);
  const r = R * Math.cos(phi);
  const ry = Math.max(2, r * 0.2);
  const v = vEquator * Math.cos(phi);

  // grafic
  const gx = 400;
  const gy = 40;
  const gw = 330;
  const gh = 250;
  const X = (d) => gx + (Math.abs(d) / 90) * gw;
  const Y = (val) => gy + gh - (val / 500) * gh;
  const curve = Array.from({ length: 91 }, (_, d) => `${d ? 'L' : 'M'}${X(d)},${Y(vEquator * Math.cos(d * DEG))}`).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg">
      <defs>
        <radialGradient id="ls-earth" cx="35%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#4aa3e0" />
          <stop offset="60%" stopColor="#1b5d99" />
          <stop offset="100%" stopColor="#0a2b52" />
        </radialGradient>
        <linearGradient id="ls-bg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#0a1626" />
          <stop offset="100%" stopColor="#13263c" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="360" height={H} rx="14" fill="url(#ls-bg)" />
      <Stars w={360} h={H} n={60} seed={3} />
      <circle cx={cx} cy={cy} r={R + 8} fill="rgba(110,180,255,0.15)" />
      <circle cx={cx} cy={cy} r={R} fill="url(#ls-earth)" />
      {/* ecuator */}
      <ellipse cx={cx} cy={cy} rx={R} ry={R * 0.2} fill="none" stroke="rgba(255,209,102,0.6)" strokeDasharray="4 4" />
      {/* paralela φ */}
      <ellipse cx={cx} cy={py} rx={r} ry={ry} fill="rgba(255,209,102,0.12)" stroke="#ffd166" strokeWidth="2" />
      {/* axa */}
      <line x1={cx} y1={cy - R - 30} x2={cx} y2={cy + R + 30} stroke="#fff" strokeDasharray="6 4" opacity="0.8" />
      <text x={cx + 6} y={cy - R - 18} fill="#fff" fontSize="13" fontWeight="600">N</text>
      {/* raze */}
      <line x1={cx} y1={cy} x2={px} y2={py} stroke="#9fd3ff" strokeWidth="1.5" />
      <line x1={cx} y1={py} x2={px} y2={py} stroke="#ffd166" strokeWidth="2.5" />
      <path d={`M ${cx + 34} ${cy} A 34 34 0 0 ${lat >= 0 ? 0 : 1} ${cx + 34 * Math.cos(phi)} ${cy - 34 * Math.sin(phi)}`} fill="none" stroke="#9fd3ff" />
      <text x={cx + 40} y={cy - (lat >= 0 ? 8 : -18)} fill="#9fd3ff" fontSize="13">φ</text>
      <text x={cx + r / 2 - 18} y={py - 8} fill="#ffd166" fontSize="12" fontWeight="600">r = R·cos φ</text>
      <text x={(cx + px) / 2 - 18} y={(cy + py) / 2 + 16} fill="#9fd3ff" fontSize="12">R</text>
      <circle cx={px} cy={py} r="5" fill="#ff8a5c" stroke="#fff" strokeWidth="1.5" />
      {r > 4 && <Arrow x1={cx} y1={py + ry} x2={cx + Math.max(10, 90 * Math.cos(phi))} y2={py + ry} color="#ff8a5c" width={3} />}
      <text x="18" y="28" fill="#cfe3f5" fontSize="12">Secțiune prin Pământ</text>
      <text x="18" y={H - 16} fill="#cfe3f5" fontSize="12">Rotație de la vest la est →</text>

      {/* grafic */}
      <g>
        {[0, 100, 200, 300, 400, 500].map((t) => (
          <g key={t}>
            <line x1={gx} x2={gx + gw} y1={Y(t)} y2={Y(t)} stroke="#e4e7e2" />
            <text x={gx - 8} y={Y(t) + 4} textAnchor="end" fontSize="11" fill="#6b7673">{t}</text>
          </g>
        ))}
        {[0, 15, 30, 45, 60, 75, 90].map((t) => (
          <text key={t} x={X(t)} y={gy + gh + 18} textAnchor="middle" fontSize="11" fill="#6b7673">{t}°</text>
        ))}
        <text x={gx + gw / 2} y={gy + gh + 38} textAnchor="middle" fontSize="12" fill="#3d4947">Latitudinea |φ|</text>
        <text x={gx - 40} y={gy - 14} fontSize="12" fill="#3d4947">v (m/s)</text>
        <path d={`${curve} L ${X(90)},${Y(0)} L ${X(0)},${Y(0)} Z`} fill="rgba(181,86,44,0.10)" />
        <path d={curve} fill="none" stroke="#b5562c" strokeWidth="2.5" />
        <line x1={X(lat)} x2={X(lat)} y1={gy} y2={gy + gh} stroke="#174a43" strokeDasharray="4 3" />
        <circle cx={X(lat)} cy={Y(v)} r="6" fill="#b5562c" stroke="#fff" strokeWidth="2" />
        <rect x={Math.min(X(lat) + 10, gx + gw - 120)} y={Y(v) - 34} width="118" height="26" rx="6" fill="#123f3a" />
        <text x={Math.min(X(lat) + 10, gx + gw - 120) + 59} y={Y(v) - 16} textAnchor="middle" fontSize="12" fill="#fff" fontWeight="600">
          {nf(v, 1)} m/s
        </text>
      </g>
      <text x={gx} y={H - 6} fontSize="11" fill="#6b7673">
        R ecuatorial = {nf(EARTH.Req, 0)} km · T = 23 h 56 min 4 s
      </text>
    </svg>
  );
}
