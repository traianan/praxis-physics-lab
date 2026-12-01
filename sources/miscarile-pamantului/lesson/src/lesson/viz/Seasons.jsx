import { DEG, EARTH, dayLength, noonAltitude, declination, fmtDate, nf, fmtDuration } from '../astro.js';
import { Stars } from '../ui.jsx';

// Pământul văzut din lateral (în planul care conține Soarele și axa polilor) + unghiul razelor la amiază.
export function SeasonSide({ doy, lat }) {
  const W = 470;
  const H = 400;
  const cx = 290;
  const cy = 205;
  const R = 130;
  const d = declination(doy);
  const sd = Math.sin(d * DEG);
  const cd = Math.cos(d * DEG);
  const up = [-sd, -cd]; // spre Polul Nord (ecran)
  const perp = [cd, -sd];
  const N = [cx + R * up[0], cy + R * up[1]];
  const S = [cx - R * up[0], cy - R * up[1]];

  const parallel = (phi) => {
    const s = Math.sin(phi * DEG);
    const c = Math.cos(phi * DEG);
    const m = [cx + R * s * up[0], cy + R * s * up[1]];
    return { a: [m[0] - R * c * perp[0], m[1] - R * c * perp[1]], b: [m[0] + R * c * perp[0], m[1] + R * c * perp[1]], m };
  };

  const lines = [
    { phi: 0, col: '#ffd166', w: 1.6, name: 'Ecuator' },
    { phi: EARTH.tilt, col: 'rgba(255,209,102,0.7)', w: 1, name: 'Tropicul Racului' },
    { phi: -EARTH.tilt, col: 'rgba(255,209,102,0.7)', w: 1, name: 'Tropicul Capricornului' },
    { phi: 90 - EARTH.tilt, col: 'rgba(170,220,255,0.85)', w: 1, name: 'Cercul polar' },
    { phi: -(90 - EARTH.tilt), col: 'rgba(170,220,255,0.85)', w: 1, name: 'Cercul polar' },
  ];
  const sel = parallel(lat);
  // punctul de la amiază (partea luminată) pe paralela aleasă
  const noonPt = sel.a[0] < sel.b[0] ? sel.a : sel.b;
  const h = noonAltitude(lat, d);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <defs>
        <radialGradient id="ss-earth" cx="20%" cy="45%" r="90%">
          <stop offset="0%" stopColor="#5fb2ee" />
          <stop offset="60%" stopColor="#1d5f9e" />
          <stop offset="100%" stopColor="#0b2d55" />
        </radialGradient>
        <linearGradient id="ss-night" x1="0" x2="1">
          <stop offset="0%" stopColor="rgba(2,6,22,0.55)" />
          <stop offset="100%" stopColor="rgba(2,6,22,0.8)" />
        </linearGradient>
        <clipPath id="ss-clip"><circle cx={cx} cy={cy} r={R} /></clipPath>
      </defs>
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={60} seed={8} />
      {Array.from({ length: 9 }, (_, i) => {
        const y = 40 + i * 40;
        return <line key={i} x1="8" y1={y} x2={cx - Math.sqrt(Math.max(0, R * R - (y - cy) ** 2)) - 4} y2={y} stroke="rgba(255,209,102,0.55)" strokeWidth="1.2" />;
      })}
      <text x="12" y="28" fill="#ffd166" fontSize="12" fontWeight="600">Razele Soarelui (paralele)</text>
      <circle cx={cx} cy={cy} r={R + 8} fill="rgba(110,180,255,0.15)" />
      <circle cx={cx} cy={cy} r={R} fill="url(#ss-earth)" />
      <g clipPath="url(#ss-clip)">
        {lines.map((l) => {
          const p = parallel(l.phi);
          return <line key={l.phi} x1={p.a[0]} y1={p.a[1]} x2={p.b[0]} y2={p.b[1]} stroke={l.col} strokeWidth={l.w} strokeDasharray={l.phi ? '4 3' : undefined} />;
        })}
        <line x1={sel.a[0]} y1={sel.a[1]} x2={sel.b[0]} y2={sel.b[1]} stroke="#ff8a5c" strokeWidth="3" />
        <rect x={cx} y={cy - R - 5} width={R + 10} height={2 * R + 10} fill="url(#ss-night)" />
      </g>
      <line x1={cx} y1={cy - R - 14} x2={cx} y2={cy + R + 14} stroke="rgba(255,255,255,0.5)" strokeDasharray="3 4" />
      <text x={cx + 6} y={cy + R + 26} fill="rgba(255,255,255,0.7)" fontSize="11">terminator</text>
      <line x1={S[0] - up[0] * 30} y1={S[1] - up[1] * 30} x2={N[0] + up[0] * 34} y2={N[1] + up[1] * 34} stroke="#fff" strokeWidth="1.8" />
      <text x={N[0] + up[0] * 44 - 5} y={N[1] + up[1] * 44 + 4} fill="#fff" fontSize="13" fontWeight="700">N</text>
      {/* raza de la amiază pe latitudinea aleasă */}
      {h > 0 && (
        <g>
          <line x1={noonPt[0] - 70} y1={noonPt[1]} x2={noonPt[0]} y2={noonPt[1]} stroke="#fff3b0" strokeWidth="2.5" />
          <circle cx={noonPt[0]} cy={noonPt[1]} r="5" fill="#ff8a5c" stroke="#fff" strokeWidth="1.5" />
        </g>
      )}
      <text x={W - 14} y="28" textAnchor="end" fill="#cfe3f5" fontSize="12">{fmtDate(doy, true)} · δ = {nf(d, 1)}°</text>
      <text x={W - 14} y={H - 14} textAnchor="end" fill="rgba(255,255,255,0.6)" fontSize="11">
        {d > 0.5 ? 'Polul Nord înclinat spre Soare' : d < -0.5 ? 'Polul Sud înclinat spre Soare' : 'Niciun pol nu e înclinat spre Soare'}
      </text>
    </svg>
  );
}

// Unghiul de incidență și „împrăștierea” fasciculului pe sol
export function SunBeam({ alt }) {
  const W = 300;
  const H = 230;
  const gy = 180;
  const h = Math.max(alt, 0);
  const beamW = 40;
  const spread = h > 0.5 ? beamW / Math.sin(h * DEG) : 0;
  const cx = 150;
  const L = 140;
  const dx = Math.cos(h * DEG);
  const dy = Math.sin(h * DEG);
  // fascicul care vine dinspre stânga-sus cu unghiul h
  const p1 = [cx - spread / 2, gy];
  const p2 = [cx + spread / 2, gy];
  const q1 = [p1[0] - L * dx, p1[1] - L * dy];
  const q2 = [p2[0] - L * dx, p2[1] - L * dy];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg">
      <defs>
        <linearGradient id="sb-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#7cc4f2" />
          <stop offset="100%" stopColor="#d8f0ff" />
        </linearGradient>
      </defs>
      <rect width={W} height={gy} fill="url(#sb-sky)" rx="12" />
      <rect y={gy} width={W} height={H - gy} fill="#7ba05b" />
      <rect y={gy} width={W} height="6" fill="#5c8243" />
      {h > 0.5 ? (
        <>
          <polygon points={`${q1[0]},${q1[1]} ${q2[0]},${q2[1]} ${p2[0]},${p2[1]} ${p1[0]},${p1[1]}`} fill="rgba(255,214,90,0.55)" stroke="#f2b632" />
          <circle cx={q1[0] - 12 * dx + (q2[0] - q1[0]) / 2} cy={q1[1] - 12 * dy + (q2[1] - q1[1]) / 2} r="14" fill="#ffcf3d" stroke="#ffb000" strokeWidth="3" />
          <rect x={p1[0]} y={gy - 2} width={spread} height="6" fill="#ff8a5c" />
          <path d={`M ${p1[0] - 36} ${gy} A 36 36 0 0 1 ${p1[0] - 36 * dx} ${gy - 36 * dy}`} fill="none" stroke="#123f3a" strokeWidth="2" />
          <text x={p1[0] - 70} y={gy - 8} fill="#123f3a" fontSize="13" fontWeight="700">h</text>
        </>
      ) : (
        <text x={W / 2} y={gy / 2} textAnchor="middle" fill="#1d3a5a" fontSize="14" fontWeight="600">Soarele nu răsare (noapte polară)</text>
      )}
      <text x="10" y={H - 14} fill="#fff" fontSize="12" fontWeight="600">
        {h > 0.5 ? `aceeași energie pe o suprafață de ${nf(1 / Math.sin(h * DEG), 2)}× mai mare` : ''}
      </text>
    </svg>
  );
}

// Grafic anual: durata zilei și înălțimea Soarelui la amiază
export function YearChart({ lat, doy, onPick }) {
  const W = 760;
  const H = 230;
  const pad = { l: 44, r: 44, t: 18, b: 34 };
  const gw = W - pad.l - pad.r;
  const gh = H - pad.t - pad.b;
  const X = (d) => pad.l + (d / 365) * gw;
  const Yd = (hrs) => pad.t + gh - (hrs / 24) * gh;
  const Ya = (a) => pad.t + gh - ((a + 0) / 90) * gh;
  const days = Array.from({ length: 366 }, (_, i) => i);
  const dl = days.map((d) => dayLength(lat, declination(d)));
  const al = days.map((d) => Math.max(0, noonAltitude(lat, declination(d))));
  const pathD = dl.map((v, i) => `${i ? 'L' : 'M'}${X(i)},${Yd(v)}`).join(' ');
  const pathA = al.map((v, i) => `${i ? 'L' : 'M'}${X(i)},${Ya(v)}`).join(' ');
  const months = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const mStart = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const curD = dayLength(lat, declination(doy));
  const curA = noonAltitude(lat, declination(doy));

  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const d = Math.round(((x - pad.l) / gw) * 365);
    if (d >= 0 && d < 365) onPick?.(d);
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-chart" onClick={pick}>
      {[0, 6, 12, 18, 24].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={Yd(t)} y2={Yd(t)} stroke="#e7e9e4" />
          <text x={pad.l - 8} y={Yd(t) + 4} textAnchor="end" fontSize="11" fill="#b5562c">{t} h</text>
        </g>
      ))}
      {[0, 30, 60, 90].map((t) => (
        <text key={t} x={W - pad.r + 8} y={Ya(t) + 4} fontSize="11" fill="#2a6b61">{t}°</text>
      ))}
      {months.map((m, i) => (
        <text key={m} x={X(mStart[i] + 15)} y={H - 12} textAnchor="middle" fontSize="11" fill="#6b7673">{m}</text>
      ))}
      <path d={`${pathD} L ${X(365)},${Yd(0)} L ${X(0)},${Yd(0)} Z`} fill="rgba(181,86,44,0.08)" />
      <path d={pathD} fill="none" stroke="#b5562c" strokeWidth="2.5" />
      <path d={pathA} fill="none" stroke="#2a6b61" strokeWidth="2" strokeDasharray="6 4" />
      <line x1={X(doy)} x2={X(doy)} y1={pad.t} y2={pad.t + gh} stroke="#123f3a" />
      <circle cx={X(doy)} cy={Yd(curD)} r="5.5" fill="#b5562c" stroke="#fff" strokeWidth="2" />
      <circle cx={X(doy)} cy={Ya(Math.max(0, curA))} r="5" fill="#2a6b61" stroke="#fff" strokeWidth="2" />
      <g transform={`translate(${pad.l + 10} ${pad.t + 4})`}>
        <rect width="300" height="22" rx="6" fill="rgba(255,255,255,0.9)" />
        <line x1="8" x2="28" y1="11" y2="11" stroke="#b5562c" strokeWidth="2.5" />
        <text x="34" y="15" fontSize="11" fill="#333">Durata zilei: {fmtDuration(curD)}</text>
        <line x1="160" x2="180" y1="11" y2="11" stroke="#2a6b61" strokeWidth="2" strokeDasharray="5 3" />
        <text x="186" y="15" fontSize="11" fill="#333">h la amiază: {nf(curA, 1)}°</text>
      </g>
    </svg>
  );
}
