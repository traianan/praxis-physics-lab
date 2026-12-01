import { useMemo, useRef, useState } from 'react';
import { MOON, DEG, RAD, orbitState, angDiff, norm360, nf } from '../astro.js';
import { Stars, PlayButton, Slider, Readouts, useRaf, useLesson } from '../ui.jsx';
import { sfx } from '../sound.js';

// Model cu mișcări medii: epoca = Luna nouă din 2 aug. 2027, 10:05 UT (eclipsa totală de Soare)
const EPOCH = Date.UTC(2027, 7, 2, 10, 5);
const LS0 = orbitState(212 + 10.08 / 24).lambdaSun;
const OM0 = LS0 - 178.5; // longitudinea nodului ascendent la epocă
const SUN_RATE = 0.985647; // °/zi
const NODE_RATE = 19.3549 / 365.25; // retrogradarea nodurilor, °/zi
const T0 = -210; // ~4 ian. 2027
const T1 = 1460; // ~31 dec. 2030
const SOLAR_LIMIT = 18.5; // semiamplitudinea sezonului de eclipse (°)

const MONTHS = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'];
export const fmtDay = (t) => {
  const d = new Date(EPOCH + t * 864e5);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

// Eclipsele reale (NASA, F. Espenak) pentru comparație
const REAL = [
  ['2027-02-06', 'S', 'inelară'], ['2027-02-20', 'L', 'prin penumbră'], ['2027-07-18', 'L', 'prin penumbră'],
  ['2027-08-02', 'S', 'totală'], ['2027-08-17', 'L', 'prin penumbră'], ['2028-01-12', 'L', 'parțială'],
  ['2028-01-26', 'S', 'inelară'], ['2028-07-06', 'L', 'parțială'], ['2028-07-22', 'S', 'totală'],
  ['2028-12-31', 'L', 'totală'], ['2029-01-14', 'S', 'parțială'], ['2029-06-12', 'S', 'parțială'],
  ['2029-06-26', 'L', 'totală'], ['2029-07-11', 'S', 'parțială'], ['2029-12-05', 'S', 'parțială'],
  ['2029-12-20', 'L', 'totală'], ['2030-06-01', 'S', 'inelară'], ['2030-06-15', 'L', 'parțială'],
  ['2030-11-25', 'S', 'totală'], ['2030-12-09', 'L', 'prin penumbră'],
].map(([d, k, type]) => ({ t: (Date.parse(`${d}T12:00Z`) - EPOCH) / 864e5, k, type }));

export function moonState(t) {
  const ls = norm360(LS0 + SUN_RATE * t);
  const D = norm360((360 * t) / MOON.synodic);
  const lm = norm360(ls + D);
  const om = norm360(OM0 - NODE_RATE * t);
  const u = lm - om;
  const beta = Math.asin(Math.sin(MOON.incl * DEG) * Math.sin(u * DEG)) * RAD;
  return { ls, D, lm, om, beta };
}

function classify(kind, b) {
  const a = Math.abs(b);
  if (kind === 'S') return a < 0.9 ? 'centrală (totală sau inelară)' : a < 1.55 ? 'parțială' : null;
  return a < 0.45 ? 'totală' : a < 0.94 ? 'parțială' : a < 1.53 ? 'prin penumbră' : null;
}

export const EVENTS = (() => {
  const out = [];
  const half = MOON.synodic / 2;
  for (let n = Math.ceil(T0 / half); n * half <= T1; n++) {
    const t = n * half;
    const kind = n % 2 === 0 ? 'S' : 'L';
    const { beta } = moonState(t);
    const type = classify(kind, beta);
    if (!type) continue;
    const real = REAL.find((r) => r.k === kind && Math.abs(r.t - t) < 2);
    out.push({ t, kind, beta, type, real: real?.type ?? '—' });
  }
  return out;
})();

const PHASES = [[22.5, 'Lună nouă'], [67.5, 'Semilună crescătoare'], [112.5, 'Primul pătrar'], [157.5, 'Gibbous crescătoare'], [202.5, 'Lună plină'], [247.5, 'Gibbous descrescătoare'], [292.5, 'Ultimul pătrar'], [337.5, 'Semilună descrescătoare'], [360, 'Lună nouă']];
const phaseName = (D) => PHASES.find(([lim]) => D < lim)[1];

export default function Nodes() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [t, setT] = useState(T0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(10);
  const tRef = useRef(T0);
  const [flash, setFlash] = useState(null);

  useRaf((dt) => {
    const prev = tRef.current;
    let next = prev + dt * rate * speed;
    if (next > T1) next = T0;
    const hit = EVENTS.find((e) => e.t > prev && e.t <= next);
    if (hit) {
      if (hit.kind === 'S') sfx.diamond(); else sfx.chime(440);
      setFlash(hit);
    }
    tRef.current = next;
    setT(next);
  }, playing, box);

  const jump = (v) => { tRef.current = v; setT(v); };
  const s = moonState(t);
  const cx = 250;
  const cy = 225;
  const R = 128;
  const P = (ang, r) => [cx + r * Math.cos(ang * DEG), cy - r * Math.sin(ang * DEG)];
  const season = Math.min(Math.abs(angDiff(s.ls, s.om)), Math.abs(angDiff(s.ls, s.om + 180)));
  const inSeason = season < SOLAR_LIMIT;

  const arc = (from, to, r) => {
    const pts = [];
    for (let a = from; a <= to + 0.01; a += 3) pts.push(P(a, r).join(','));
    return `M ${pts.join(' L ')}`;
  };
  const wedge = (center) => {
    const [x1, y1] = P(center - SOLAR_LIMIT, 205);
    const [x2, y2] = P(center + SOLAR_LIMIT, 205);
    return `M ${cx} ${cy} L ${x1} ${y1} A 205 205 0 0 0 ${x2} ${y2} Z`;
  };
  const [sx, sy] = P(s.ls, 196);
  const [mx, my] = P(s.lm, R);
  const above = s.beta >= 0;
  const next = EVENTS.find((e) => e.t > t);
  const pastCount = EVENTS.filter((e) => e.t <= t).length;

  // indicatorul β: ±5,2°
  const gy = (b) => 220 - (b / 5.4) * 180;

  return (
    <div ref={box} className="mp-nodes">
      <div className="mp-grid-2 mp-grid-nodes">
        <svg viewBox="0 0 500 450" className="mp-svg mp-space">
          <defs>
            <radialGradient id="nd-sun">
              <stop offset="0%" stopColor="#fffbe6" />
              <stop offset="50%" stopColor="#ffd34d" />
              <stop offset="100%" stopColor="#ff8c1a" />
            </radialGradient>
          </defs>
          <rect width="500" height="450" rx="14" fill="#07111c" />
          <Stars w={500} h={450} n={110} seed={12} />
          <path d={wedge(s.om)} fill="rgba(255,209,102,0.09)" />
          <path d={wedge(s.om + 180)} fill="rgba(255,209,102,0.09)" />
          <circle cx={cx} cy={cy} r="205" fill="none" stroke="rgba(255,209,102,0.25)" strokeDasharray="2 6" />
          <text x={cx} y="16" textAnchor="middle" fill="rgba(255,209,102,0.6)" fontSize="10.5">direcții posibile ale Soarelui (ecliptica)</text>

          {/* orbita Lunii: deasupra eclipticii (plin) / sub (punctat) */}
          <path d={arc(s.om, s.om + 180, R)} fill="none" stroke="#5fd0b0" strokeWidth="2.4" />
          <path d={arc(s.om + 180, s.om + 360, R)} fill="none" stroke="#5fd0b0" strokeWidth="1.6" strokeDasharray="5 5" opacity="0.7" />
          {(() => {
            const [ax, ay] = P(s.om, 160);
            const [dx, dy] = P(s.om + 180, 160);
            const [ax2, ay2] = P(s.om, 176);
            const [dx2, dy2] = P(s.om + 180, 176);
            return (
              <g>
                <line x1={ax} y1={ay} x2={dx} y2={dy} stroke="#ff8a5c" strokeWidth="1.4" strokeDasharray="6 4" />
                <circle cx={P(s.om, R)[0]} cy={P(s.om, R)[1]} r="5" fill="#ff8a5c" />
                <circle cx={P(s.om + 180, R)[0]} cy={P(s.om + 180, R)[1]} r="5" fill="none" stroke="#ff8a5c" strokeWidth="2" />
                <text x={ax2} y={ay2 + 4} textAnchor="middle" fill="#ffb48f" fontSize="12" fontWeight="700">☊</text>
                <text x={dx2} y={dy2 + 4} textAnchor="middle" fill="#ffb48f" fontSize="12" fontWeight="700">☋</text>
              </g>
            );
          })()}

          {/* razele Soarelui spre Pământ */}
          <line x1={sx} y1={sy} x2={cx} y2={cy} stroke="rgba(255,209,102,0.45)" strokeWidth="1.2" />
          <circle cx={sx} cy={sy} r="26" fill="rgba(255,190,60,0.25)" />
          <circle cx={sx} cy={sy} r="15" fill="url(#nd-sun)" />

          {/* Pământul */}
          <circle cx={cx} cy={cy} r="15" fill="#2a74c0" />
          <path d={(() => { const a1 = P(s.ls + 90, 15); const a2 = P(s.ls - 90, 15); return `M ${a1[0]} ${a1[1]} A 15 15 0 0 0 ${a2[0]} ${a2[1]} Z`; })()} fill="rgba(2,6,20,0.6)" />

          {/* Luna */}
          <circle cx={mx} cy={my} r="13" fill={above ? 'rgba(95,208,176,0.25)' : 'rgba(159,211,255,0.18)'} />
          <circle cx={mx} cy={my} r="8" fill="#e8e5de" />
          <path d={(() => { const a1 = P(s.ls + 90, 8); const a2 = P(s.ls - 90, 8); return `M ${mx + a1[0] - cx} ${my + a1[1] - cy} A 8 8 0 0 0 ${mx + a2[0] - cx} ${my + a2[1] - cy} Z`; })()} fill="rgba(10,12,20,0.75)" />

          <text x="14" y="430" fill="rgba(255,255,255,0.55)" fontSize="10.5">Vedere de deasupra eclipticii · nu la scară · ☊ nod ascendent, ☋ nod descendent</text>
          {inSeason && (
            <g>
              <rect x="330" y="400" width="156" height="30" rx="15" fill="#b5562c" />
              <text x="408" y="420" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">SEZON DE ECLIPSE</text>
            </g>
          )}
        </svg>

        <svg viewBox="0 0 230 450" className="mp-svg mp-space">
          <rect width="230" height="450" rx="14" fill="#0b1626" />
          <text x="14" y="24" fill="#cfe3f5" fontSize="12" fontWeight="600">Latitudinea ecliptică β a Lunii</text>
          <rect x="40" y={gy(1.53)} width="150" height={gy(-1.53) - gy(1.53)} fill="rgba(159,211,255,0.10)" />
          <rect x="40" y={gy(0.94)} width="150" height={gy(-0.94) - gy(0.94)} fill="rgba(255,138,92,0.14)" />
          <rect x="40" y={gy(0.45)} width="150" height={gy(-0.45) - gy(0.45)} fill="rgba(181,86,44,0.35)" />
          <line x1="40" y1={gy(0)} x2="190" y2={gy(0)} stroke="#ffd166" strokeWidth="1.5" />
          {[5, 2.5, 0, -2.5, -5].map((v) => (
            <text key={v} x="34" y={gy(v) + 4} textAnchor="end" fill="rgba(255,255,255,0.55)" fontSize="10">{v > 0 ? '+' : ''}{nf(v, 1)}°</text>
          ))}
          <text x="194" y={gy(0) - 4} textAnchor="end" fill="#ffd166" fontSize="10">ecliptica</text>
          <text x="186" y={gy(1.53) - 4} textAnchor="end" fill="rgba(159,211,255,0.8)" fontSize="9.5">limita eclipselor ±1,5°</text>
          <polyline
            fill="none"
            stroke="#5fd0b0"
            strokeWidth="1.2"
            opacity="0.6"
            points={Array.from({ length: 61 }, (_, i) => `${40 + i * 2.5},${gy(moonState(t - 15 + i * 0.5).beta)}`).join(' ')}
          />
          <circle cx="115" cy={gy(s.beta)} r="7" fill="#e8e5de" stroke="#5fd0b0" strokeWidth="2" />
          <text x="115" y="430" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">β = {s.beta >= 0 ? '+' : ''}{nf(s.beta, 2)}°</text>
          <text x="115" y="412" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="10">±15 zile în jurul datei</text>
        </svg>
      </div>

      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => { jump(T0); setFlash(null); }} />
        <Slider label="Data" value={t} min={T0} max={T1} step={0.25} onChange={jump} format={fmtDay} />
        <Slider label="Viteza" value={rate} min={2} max={40} step={1} onChange={setRate} format={(v) => `${v} zile / s`} />
      </div>
      <Readouts
        items={[
          { label: 'Data (UT)', value: fmtDay(t) },
          { label: 'Faza Lunii', value: phaseName(s.D) },
          { label: 'Unghiul Soare – linia nodurilor', value: `${nf(season, 1)}°`, tone: inSeason ? 'accent' : undefined },
          { label: 'Următoarea eclipsă (model)', value: next ? `${next.kind === 'S' ? 'de Soare' : 'de Lună'} · ${fmtDay(next.t)}` : '—' },
        ]}
      />
      {flash && (
        <div className={`mp-flash ${flash.kind === 'S' ? 'is-sun' : 'is-moon'}`} key={flash.t}>
          {flash.kind === 'S' ? '☀ Eclipsă de Soare' : '☾ Eclipsă de Lună'} · {fmtDay(flash.t)} · β = {nf(flash.beta, 2)}° → {flash.type}
        </div>
      )}
      <div className="mp-table-wrap">
        <table className="mp-table mp-table-compact">
          <thead>
            <tr><th>Data (model)</th><th>Tip</th><th>β la conjuncție / opoziție</th><th>Predicția modelului</th><th>Realitatea (NASA)</th></tr>
          </thead>
          <tbody>
            {EVENTS.map((e, i) => (
              <tr key={e.t} className={i < pastCount ? 'is-past' : ''} onClick={() => { sfx.click(); jump(e.t - 0.5); }}>
                <td>{fmtDay(e.t)}</td>
                <td>{e.kind === 'S' ? '☀ de Soare' : '☾ de Lună'}</td>
                <td>{e.beta >= 0 ? '+' : ''}{nf(e.beta, 2)}°</td>
                <td>{e.type}</td>
                <td><b>{e.real}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
