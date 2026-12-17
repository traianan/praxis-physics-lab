import { useMemo } from 'react';
import { DEG, MOON, fmtHM, nf, norm360, clamp } from '../astro.js';
import { K_TIDE, P2, cosZenith, LUNAR_DAY_H, SUN_MOON_RATIO, springNeap, illum, phaseName } from '../lunar.js';
import { Stars, Arrow } from '../ui.jsx';
import { HalfLit } from './Phases.jsx';

function seekChartWithKeyboard(event, value, max, step, onPick) {
  let next;
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowDown': next = value - step; break;
    case 'ArrowRight':
    case 'ArrowUp': next = value + step; break;
    case 'PageDown': next = value - step * 10; break;
    case 'PageUp': next = value + step * 10; break;
    case 'Home': next = 0; break;
    case 'End': next = max; break;
    default: return;
  }
  event.preventDefault();
  onPick?.(clamp(next, 0, max));
}

// Contur deformat (maree de echilibru, exagerat): r(θ) = R(1 + Σ εᵢ·P2(cos(θ − θᵢ)))
const bulgePath = (cx, cy, R, terms) =>
  Array.from({ length: 121 }, (_, i) => {
    const th = (i / 120) * 2 * Math.PI;
    const r = R * (1 + terms.reduce((s, [eps, dir]) => s + eps * P2(Math.cos(th - dir)), 0));
    return `${i ? 'L' : 'M'}${cx + r * Math.cos(th)},${cy - r * Math.sin(th)}`;
  }).join(' ') + ' Z';

/**
 * Forța mareică: atracția Lunii în diferite puncte ale Pământului (mode 'g')
 * și diferența față de atracția din centru (mode 't'). d = distanța Pământ–Lună (km).
 */
export function TidalField({ d = MOON.mean, mode = 't' }) {
  const W = 760;
  const H = 420;
  const cx = 250;
  const cy = 210;
  const R = 110;
  const k3 = (MOON.mean / d) ** 3;
  const Mx = cx + 4.3 * R; // Luna desenată mult prea aproape, ca diferențele să se vadă
  const pts = useMemo(() => {
    const res = [{ x: 0, y: 0 }];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 2 * Math.PI;
      res.push({ x: Math.cos(a), y: Math.sin(a) });
      if (i % 2 === 0) res.push({ x: 0.55 * Math.cos(a), y: 0.55 * Math.sin(a) });
    }
    return res;
  }, []);
  const D = 4.3;
  const g = (p) => {
    const dx = D - p.x;
    const dy = -p.y;
    const r3 = Math.hypot(dx, dy) ** 3;
    return { x: dx / r3, y: dy / r3 };
  };
  const g0 = g({ x: 0, y: 0 });
  const gScale = 52 / Math.hypot(g0.x, g0.y);
  const vec = (p) => {
    if (mode === 'g') { const v = g(p); return { x: v.x * gScale * k3, y: v.y * gScale * k3 }; }
    return { x: 2 * p.x * 34 * k3, y: -p.y * 34 * k3 }; // aproximația de ordinul întâi: (2x, −y)
  };
  const eps = 0.13 * k3;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={90} seed={3} />
      {mode === 't' && (
        <path d={bulgePath(cx, cy, R * 1.04, [[eps, 0]])} fill="rgba(60,150,230,0.45)" stroke="#6cc0ff" strokeWidth="1.5" />
      )}
      <circle cx={cx} cy={cy} r={R} fill="#1d5a8c" />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(255,255,255,0.25)" />
      <text x={cx} y={cy + R + 34} textAnchor="middle" fill="#9fd3ff" fontSize="12" fontWeight="600">Pământul</text>
      {pts.map((p, i) => {
        const v = vec(p);
        const x = cx + p.x * R;
        const y = cy - p.y * R;
        const isC = i === 0;
        if (mode === 't' && isC) return <circle key={i} cx={x} cy={y} r="3" fill="#fff" />;
        return <Arrow key={i} x1={x} y1={y} x2={x + v.x} y2={y - v.y} color={isC ? '#ff8a5c' : '#ffd166'} width={isC ? 2.6 : 1.8} head={7} />;
      })}
      <circle cx={Mx} cy={cy} r="26" fill="#d9d4c8" />
      <text x={Mx} y={cy + 46} textAnchor="middle" fill="#e9e4d6" fontSize="12" fontWeight="600">Luna</text>
      <text x={Mx} y={cy + 62} textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="10.5">în realitate de 60 de ori mai departe</text>
      <g transform="translate(470 40)">
        {mode === 'g' ? (
          <>
            <text fill="#ffd166" fontSize="12.5" fontWeight="700">Atracția Lunii în fiecare punct</text>
            <text y="20" fill="#dce6ee" fontSize="11.5">Partea apropiată e trasă mai tare,</text>
            <text y="36" fill="#dce6ee" fontSize="11.5">cea îndepărtată mai slab.</text>
            <text y="58" fill="#ff8a5c" fontSize="11.5" fontWeight="600">Săgeata portocalie: atracția din centru,</text>
            <text y="74" fill="#ff8a5c" fontSize="11.5">cea care mișcă tot Pământul.</text>
          </>
        ) : (
          <>
            <text fill="#ffd166" fontSize="12.5" fontWeight="700">Forța mareică = atracția − atracția din centru</text>
            <text y="20" fill="#dce6ee" fontSize="11.5">Spre Lună pe fața apropiată, dinspre Lună</text>
            <text y="36" fill="#dce6ee" fontSize="11.5">pe fața opusă, spre centru pe laterale.</text>
            <text y="58" fill="#6cc0ff" fontSize="11.5" fontWeight="600">Apa formează două „umflături” (exagerat).</text>
          </>
        )}
      </g>
      <text x={16} y={H - 14} fill="rgba(255,255,255,0.55)" fontSize="11">
        {mode === 'g' ? 'Diferențele dintre săgeți sunt exagerate: în realitate atracția variază cu doar ±3,4 % de la o față la alta.' : `Forța mareică scade cu cubul distanței: la ${nf(d, 0)} km este ${nf(k3, 2)} × valoarea de la distanța medie.`}
      </text>
    </svg>
  );
}

// Mareea de echilibru a Lunii (m) pentru latitudinea lat, declinația Lunii dec, la t ore după trecerea Lunii la meridian
export const tideHeight = (lat, dec, t) => K_TIDE * P2(cosZenith(lat, dec, (360 * t) / LUNAR_DAY_H));

/** Vedere laterală: umflăturile orientate spre Lună (declinația dec) și paralela observatorului. */
export function TideGlobe({ lat, dec, t }) {
  const W = 720;
  const H = 380;
  const cx = 340;
  const cy = 200;
  const R = 120;
  const Hdeg = (360 * t) / LUNAR_DAY_H;
  const ox = cx + R * Math.cos(lat * DEG) * Math.cos(Hdeg * DEG);
  const oy = cy - R * Math.sin(lat * DEG);
  const front = Math.sin(Hdeg * DEG) <= 0.02;
  const h = tideHeight(lat, dec, t);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={50} seed={9} />
      <ellipse cx={cx} cy={cy} rx={R * 1.2} ry={R * 0.93} transform={`rotate(${-dec} ${cx} ${cy})`} fill="rgba(60,150,230,0.42)" stroke="#6cc0ff" />
      <circle cx={cx} cy={cy} r={R} fill="#1d5a8c" />
      <line x1={cx} y1={cy - R - 16} x2={cx} y2={cy + R + 16} stroke="#fff" strokeWidth="1.2" />
      <text x={cx + 5} y={cy - R - 18} fill="#fff" fontSize="11">N</text>
      <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="rgba(255,255,255,0.35)" strokeDasharray="3 4" />
      <line x1={cx - R * Math.cos(lat * DEG)} y1={oy} x2={cx + R * Math.cos(lat * DEG)} y2={oy} stroke="#ffd166" strokeWidth="1.5" />
      <circle cx={ox} cy={oy} r="6" fill="#ff8a5c" stroke="#fff" strokeWidth="1.5" opacity={front ? 1 : 0.45} />
      <Arrow x1={cx + R * 1.25 * Math.cos(dec * DEG)} y1={cy - R * 1.25 * Math.sin(dec * DEG)} x2={cx + R * 1.95 * Math.cos(dec * DEG)} y2={cy - R * 1.95 * Math.sin(dec * DEG)} color="#e9e4d6" width={1.6} />
      <text x={W - 12} y={cy - R * 1.95 * Math.sin(dec * DEG) - 10} textAnchor="end" fill="#e9e4d6" fontSize="11">spre Lună</text>
      <text x="12" y="22" fill="#cfe3f5" fontSize="11.5">Vedere laterală · observatorul (punct portocaliu)</text>
      <text x="12" y="38" fill="#cfe3f5" fontSize="11.5">se rotește odată cu Pământul pe paralela galbenă</text>
      <text x="12" y={H - 14} fill={h > 0 ? '#6cc0ff' : '#a9bccb'} fontSize="12" fontWeight="700">nivelul apei: {h >= 0 ? '+' : '−'}{nf(Math.abs(h) * 100, 0)} cm{front ? '' : ' (pe partea din spate)'}</text>
    </svg>
  );
}

/** Graficul nivelului apei (maree de echilibru a Lunii) pe două zile lunare. */
export function TideChart({ lat, dec, t, onPick }) {
  const W = 760;
  const H = 220;
  const pad = { l: 46, r: 16, t: 18, b: 34 };
  const T = 2 * LUNAR_DAY_H;
  const gw = W - pad.l - pad.r;
  const gh = H - pad.t - pad.b;
  const X = (x) => pad.l + (x / T) * gw;
  const Y = (h) => pad.t + gh / 2 - (h / 0.42) * (gh / 2);
  const { path, highs } = useMemo(() => {
    const n = 400;
    const v = Array.from({ length: n + 1 }, (_, i) => tideHeight(lat, dec, (i / n) * T));
    const hi = [];
    for (let i = 1; i < n; i++) if (v[i] > v[i - 1] && v[i] >= v[i + 1]) hi.push({ t: (i / n) * T, h: v[i] });
    if (v[0] >= v[1]) hi.unshift({ t: 0, h: v[0] });
    return { path: v.map((h, i) => `${i ? 'L' : 'M'}${X((i / n) * T)},${Y(h)}`).join(' '), highs: hi };
  }, [lat, dec]); // eslint-disable-line react-hooks/exhaustive-deps
  const tt = clamp(t, 0, T);
  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const v = ((x - pad.l) / gw) * T;
    if (v >= 0 && v <= T) onPick?.(v);
  };
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mp-svg mp-chart"
      role="slider"
      tabIndex={0}
      aria-label="Timpul în graficul nivelului mareei"
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={T}
      aria-valuenow={+tt.toFixed(2)}
      aria-valuetext={`${fmtHM(tt)}; nivelul apei ${nf(tideHeight(lat, dec, tt) * 100, 0)} cm`}
      onClick={pick}
      onKeyDown={(event) => seekChartWithKeyboard(event, tt, T, 0.25, onPick)}
    >
      {[-0.4, -0.2, 0, 0.2, 0.4].map((h) => (
        <g key={h}>
          <line x1={pad.l} x2={W - pad.r} y1={Y(h)} y2={Y(h)} stroke={h === 0 ? '#c9cec8' : '#eceee9'} />
          <text x={pad.l - 8} y={Y(h) + 4} textAnchor="end" fontSize="11" fill="#2a6b61">{h > 0 ? '+' : ''}{nf(h * 100, 0)} cm</text>
        </g>
      ))}
      {Array.from({ length: 9 }, (_, i) => i * 6).map((x) => (
        <text key={x} x={X(x)} y={H - 12} textAnchor="middle" fontSize="11" fill="#6b7673">{x} h</text>
      ))}
      <path d={`${path} L ${X(T)},${Y(0)} L ${X(0)},${Y(0)} Z`} fill="rgba(42,107,97,0.1)" />
      <path d={path} fill="none" stroke="#2a6b61" strokeWidth="2.5" />
      {highs.map((p) => (
        <g key={p.t}>
          <circle cx={X(p.t)} cy={Y(p.h)} r="4" fill="#2a6b61" />
          <text x={X(p.t)} y={Y(p.h) - 8} textAnchor="middle" fontSize="10.5" fill="#123f3a" fontWeight="600">{fmtHM(p.t)}</text>
        </g>
      ))}
      <line x1={X(tt)} x2={X(tt)} y1={pad.t} y2={pad.t + gh} stroke="#b5562c" strokeWidth="1.5" />
      <circle cx={X(tt)} cy={Y(tideHeight(lat, dec, tt))} r="6" fill="#b5562c" stroke="#fff" strokeWidth="2" />
      <text x={pad.l + 8} y={pad.t + 12} fontSize="11" fill="#555">Ore de la trecerea Lunii la meridian (ora 0) · ora mareelor înalte e afișată deasupra vârfurilor</text>
    </svg>
  );
}

/** Mareele vii și moarte: umflătura Lunii + umflătura Soarelui (vedere de deasupra Polului Nord). */
export function SpringNeap({ E }) {
  const W = 760;
  const H = 380;
  const cx = 290;
  const cy = 190;
  const R = 70;
  const Rm = 150;
  const s = SUN_MOON_RATIO;
  const eps = 0.2;
  const e = E * DEG;
  const amp = springNeap(E);
  const mx = cx + Rm * Math.cos(e);
  const my = cy - Rm * Math.sin(e);
  const bars = [
    ['Luna', 1, '#d9d4c8'],
    ['Soarele', s, '#ffd166'],
    ['Total', amp, '#6cc0ff'],
  ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={110} seed={14} />
      {[0.18, 0.34, 0.5, 0.66, 0.82].map((f) => (
        <Arrow key={f} x1={560} y1={H * f} x2={510} y2={H * f} color="rgba(255,209,102,0.6)" width={1.5} />
      ))}
      <text x={560} y={H * 0.1} textAnchor="end" fill="#ffd166" fontSize="12" fontWeight="600">spre Soare</text>
      <circle cx={cx} cy={cy} r={Rm} fill="none" stroke="rgba(255,255,255,0.25)" strokeDasharray="3 5" />
      <path d={bulgePath(cx, cy, R * 1.05, [[eps, e]])} fill="none" stroke="rgba(217,212,200,0.6)" strokeDasharray="4 4" />
      <path d={bulgePath(cx, cy, R * 1.05, [[eps * s, 0]])} fill="none" stroke="rgba(255,209,102,0.7)" strokeDasharray="4 4" />
      <path d={bulgePath(cx, cy, R * 1.05, [[eps, e], [eps * s, 0]])} fill="rgba(60,150,230,0.45)" stroke="#6cc0ff" strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r={R} fill="#1d5a8c" />
      <HalfLit x={mx} y={my} r={14} />
      <text x="16" y="24" fill="#cfe3f5" fontSize="12">Vedere de deasupra Polului Nord · umflăturile sunt mult exagerate</text>
      <g transform="translate(590 70)">
        <text fill="#cfe3f5" fontSize="12" fontWeight="600">Amplitudinea mareei</text>
        {bars.map(([l, v, c], i) => (
          <g key={l} transform={`translate(0 ${24 + i * 46})`}>
            <text fill="#dce6ee" fontSize="11.5">{l}</text>
            <rect y="8" width="140" height="14" rx="7" fill="rgba(255,255,255,0.08)" />
            <rect y="8" width={(v / 1.5) * 140} height="14" rx="7" fill={c} />
            <text x="146" y="20" fill="#fff" fontSize="11.5" fontWeight="600">{nf(v, 2)}</text>
          </g>
        ))}
        <text y="178" fill={amp > 1.3 ? '#8be0b5' : amp < 0.7 ? '#ffb48f' : '#dce6ee'} fontSize="13" fontWeight="700">
          {amp > 1.3 ? 'MAREE VII' : amp < 0.7 ? 'MAREE MOARTE' : 'maree intermediare'}
        </text>
        <text y="198" fill="#a9bccb" fontSize="11">{nf(illum(E) * 100, 0)} % din Lună e luminată</text>
      </g>
      <text x="16" y={H - 14} fill="rgba(255,255,255,0.55)" fontSize="11">Linii punctate: umflătura produsă doar de Lună (gri) și doar de Soare (galben). Albastru: suma lor.</text>
    </svg>
  );
}

/** Amplitudinea relativă a mareei pe parcursul unei luni sinodice. */
export function SpringNeapChart({ E, onPick }) {
  const W = 760;
  const H = 170;
  const pad = { l: 40, r: 16, t: 14, b: 30 };
  const gw = W - pad.l - pad.r;
  const gh = H - pad.t - pad.b;
  const X = (e) => pad.l + (e / 360) * gw;
  const Y = (a) => pad.t + gh - (a / 1.6) * gh;
  const path = Array.from({ length: 181 }, (_, i) => `${i ? 'L' : 'M'}${X(i * 2)},${Y(springNeap(i * 2))}`).join(' ');
  const e = clamp(E, 0, 360);
  const pick = (ev) => {
    const r = ev.currentTarget.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * W;
    const v = ((x - pad.l) / gw) * 360;
    if (v >= 0 && v <= 360) onPick?.(v);
  };
  const marks = [[0, 'Lună nouă'], [90, 'Primul pătrar'], [180, 'Lună plină'], [270, 'Ultimul pătrar'], [360, 'Lună nouă']];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mp-svg mp-chart"
      role="slider"
      tabIndex={0}
      aria-label="Elongația Lunii în graficul mareelor vii și moarte"
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={+e.toFixed(1)}
      aria-valuetext={`${phaseName(e)}; ${nf(e, 1)}°; amplitudine relativă ${nf(springNeap(e), 2)}`}
      onClick={pick}
      onKeyDown={(event) => seekChartWithKeyboard(event, e, 360, 2, onPick)}
    >
      {[0.5, 1, 1.5].map((a) => (
        <g key={a}>
          <line x1={pad.l} x2={W - pad.r} y1={Y(a)} y2={Y(a)} stroke="#eceee9" />
          <text x={pad.l - 6} y={Y(a) + 4} textAnchor="end" fontSize="11" fill="#2a6b61">{nf(a, 1)}</text>
        </g>
      ))}
      {marks.map(([m, l]) => (
        <text key={m} x={X(m)} y={H - 10} textAnchor={m === 0 ? 'start' : m === 360 ? 'end' : 'middle'} fontSize="11" fill="#6b7673">{l} · ziua {nf((m / 360) * MOON.synodic, 1)}</text>
      ))}
      <path d={path} fill="none" stroke="#2a6b61" strokeWidth="2.5" />
      <line x1={X(e)} x2={X(e)} y1={pad.t} y2={pad.t + gh} stroke="#b5562c" strokeWidth="1.5" />
      <circle cx={X(e)} cy={Y(springNeap(e))} r="6" fill="#b5562c" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
