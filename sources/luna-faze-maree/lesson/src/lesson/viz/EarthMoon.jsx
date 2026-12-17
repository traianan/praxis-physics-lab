import { useMemo } from 'react';
import { DEG, MOON, nf } from '../astro.js';
import { libration, R_EARTH } from '../lunar.js';
import { Stars, Arrow } from '../ui.jsx';
import { MoonFace } from './MoonDisk.jsx';

/**
 * Rotația sincronă: Luna pe orbită (vedere de deasupra) cu un „munte” marcat pe fața ei.
 * th = unghiul pe orbită (grade); sync = rotația proprie egală cu revoluția.
 */
export function SyncRotation({ th, sync }) {
  const W = 760;
  const H = 400;
  const cx = 240;
  const cy = 200;
  const R = 150;
  const mx = cx + R * Math.cos(th * DEG);
  const my = cy - R * Math.sin(th * DEG);
  const face = sync ? th + 180 : 180; // direcția în care privește muntele marcat
  const fx = mx + 20 * Math.cos(face * DEG);
  const fy = my - 20 * Math.sin(face * DEG);
  const seen = sync ? 0 : -th; // longitudinea selenografică a centrului discului văzut de pe Pământ
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={110} seed={31} />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(255,255,255,0.3)" strokeDasharray="3 5" />
      <circle cx={cx} cy={cy} r={30} fill="#1d5a8c" />
      <text x={cx} y={cy + 48} textAnchor="middle" fill="#9fd3ff" fontSize="11.5" fontWeight="600">Pământul</text>
      <line x1={cx} y1={cy} x2={mx} y2={my} stroke="rgba(255,255,255,0.3)" strokeDasharray="2 4" />
      <circle cx={mx} cy={my} r={20} fill="#d9d4c8" />
      <line x1={mx} y1={my} x2={fx} y2={fy} stroke="#b5562c" strokeWidth="2" />
      <circle cx={fx} cy={fy} r={5} fill="#ff8a5c" stroke="#fff" strokeWidth="1.5" />
      <text x={16} y={24} fill="#cfe3f5" fontSize="12">Vedere de deasupra · punctul portocaliu: un munte de pe fața Lunii</text>
      <rect x={530} y={50} width={214} height={310} rx="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" />
      <text x={637} y={76} textAnchor="middle" fill="#cfe3f5" fontSize="12" fontWeight="600">Ce vedem de pe Pământ</text>
      <MoonFace cx={637} cy={190} r={80} phase={false} lib={{ lon: seen, lat: 0 }} />
      <text x={637} y={300} textAnchor="middle" fill={sync ? '#8be0b5' : '#ffb48f'} fontSize="13" fontWeight="700">
        {sync ? 'Mereu aceeași față' : Math.cos(th * DEG) > 0.3 ? 'Vedem fața ascunsă!' : 'Fața se schimbă'}
      </text>
      <text x={637} y={322} textAnchor="middle" fill="#a9bccb" fontSize="11">
        {sync ? 'rotație = revoluție = 27,3 zile' : 'Luna fără rotație proprie'}
      </text>
    </svg>
  );
}

/** Librațiile: discul Lunii văzut în ziua t și traiectoria punctului sub-terestru (lon, lat). */
export function Libration({ t }) {
  const W = 760;
  const H = 380;
  const lib = libration(t);
  const S = 12; // pixeli pe grad
  const ox = 590;
  const oy = 190;
  const path = useMemo(
    () => Array.from({ length: 401 }, (_, i) => {
      const l = libration((i / 400) * 3 * MOON.anomalistic);
      return `${i ? 'L' : 'M'}${ox + l.lon * S},${oy - l.lat * S}`;
    }).join(' '),
    [],
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={90} seed={41} />
      <MoonFace cx={210} cy={190} r={150} phase={false} lib={lib} labels />
      <circle cx={210} cy={190} r={150} fill="none" stroke="rgba(255,255,255,0.18)" />
      <g>
        <rect x={ox - 110} y={oy - 110} width={220} height={220} rx="10" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" />
        <line x1={ox - 100} x2={ox + 100} y1={oy} y2={oy} stroke="rgba(255,255,255,0.25)" />
        <line x1={ox} x2={ox} y1={oy - 100} y2={oy + 100} stroke="rgba(255,255,255,0.25)" />
        <path d={path} fill="none" stroke="rgba(108,192,255,0.5)" strokeWidth="1.2" />
        <circle cx={ox + lib.lon * S} cy={oy - lib.lat * S} r="6" fill="#ffd166" stroke="#fff" strokeWidth="1.5" />
        <text x={ox} y={oy - 120} textAnchor="middle" fill="#cfe3f5" fontSize="12" fontWeight="600">Punctul din care privim Luna</text>
        <text x={ox + 104} y={oy - 4} textAnchor="end" fill="rgba(255,255,255,0.55)" fontSize="10">est +8°</text>
        <text x={ox + 4} y={oy - 92} fill="rgba(255,255,255,0.55)" fontSize="10">nord +8°</text>
        <text x={ox} y={oy + 134} textAnchor="middle" fill="#ffd166" fontSize="12">{lib.lon >= 0 ? '+' : '−'}{nf(Math.abs(lib.lon), 1)}° long. · {lib.lat >= 0 ? '+' : '−'}{nf(Math.abs(lib.lat), 1)}° lat.</text>
      </g>
      <text x={16} y={H - 14} fill="rgba(255,255,255,0.55)" fontSize="11">Librațiile sunt mărite ușor de model; urmăriți Mare Crisium lângă marginea din dreapta.</text>
    </svg>
  );
}

/**
 * Centrul de masă (baricentrul) a două corpuri: ratio = M₁ / M₂, d = distanța (km), R = raza corpului mare (km).
 * th = unghiul de rotație al sistemului.
 */
export function Barycenter({ ratio, th, d = MOON.mean, R = R_EARTH }) {
  const W = 760;
  const H = 380;
  const rb = d / (1 + ratio); // distanța baricentrului față de centrul corpului mare
  const k = 150 / d; // scara vederii de ansamblu
  const bx = 270;
  const by = 200;
  const a = th * DEG;
  const E = { x: bx - rb * k * Math.cos(a), y: by + rb * k * Math.sin(a) };
  const M = { x: bx + (d - rb) * k * Math.cos(a), y: by - (d - rb) * k * Math.sin(a) };
  const z = 70 / R; // scara vederii mărite
  const zx = 640;
  const zy = 190;
  const inside = rb < R;
  const bzx = Math.min(zx + rb * z, zx + 108);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={90} seed={51} />
      <circle cx={bx} cy={by} r={rb * k} fill="none" stroke="rgba(108,192,255,0.45)" strokeDasharray="2 3" />
      <circle cx={bx} cy={by} r={(d - rb) * k} fill="none" stroke="rgba(255,255,255,0.25)" strokeDasharray="3 5" />
      <line x1={E.x} y1={E.y} x2={M.x} y2={M.y} stroke="rgba(255,255,255,0.18)" />
      <circle cx={E.x} cy={E.y} r={12} fill="#1d5a8c" stroke="rgba(255,255,255,0.4)" />
      <circle cx={M.x} cy={M.y} r={Math.max(4, 12 / Math.cbrt(ratio))} fill="#d9d4c8" />
      <path d={`M ${bx - 6},${by} L ${bx + 6},${by} M ${bx},${by - 6} L ${bx},${by + 6}`} stroke="#ff8a5c" strokeWidth="2.5" />
      <text x={16} y={24} fill="#cfe3f5" fontSize="12">Ambele corpuri se rotesc în jurul centrului de masă comun (crucea portocalie)</text>
      <text x={16} y={H - 14} fill="rgba(255,255,255,0.55)" fontSize="11">Distanța e la scară; corpurile sunt desenate mai mari decât în realitate.</text>
      <rect x={530} y={54} width={220} height={280} rx="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" />
      <text x={640} y={78} textAnchor="middle" fill="#cfe3f5" fontSize="12" fontWeight="600">Mărit: corpul mare</text>
      <circle cx={zx} cy={zy} r={70} fill="#1d5a8c" />
      <circle cx={zx} cy={zy} r={2.5} fill="#fff" />
      <line x1={zx} y1={zy} x2={bzx} y2={zy} stroke="#ff8a5c" strokeDasharray="3 3" />
      {inside ? (
        <path d={`M ${bzx - 6},${zy} L ${bzx + 6},${zy} M ${bzx},${zy - 6} L ${bzx},${zy + 6}`} stroke="#ff8a5c" strokeWidth="2.5" />
      ) : (
        <Arrow x1={zx + 70} y1={zy} x2={zx + 104} y2={zy} color="#ff8a5c" width={2} />
      )}
      <text x={640} y={290} textAnchor="middle" fill={inside ? '#8be0b5' : '#ffb48f'} fontSize="12.5" fontWeight="700">
        {inside ? `la ${nf(R - rb, 0)} km sub suprafață` : `în afara corpului (${nf(rb / R, 1)} raze)`}
      </text>
      <text x={640} y={310} textAnchor="middle" fill="#a9bccb" fontSize="11">la {nf(rb, 0)} km de centru</text>
    </svg>
  );
}

/**
 * Frânarea mareică: umflătura e dusă înaintea Lunii de rotația Pământului (unghiul lag, exagerat).
 * Luna trage umflătura înapoi (Pământul încetinește), umflătura trage Luna înainte (Luna se îndepărtează).
 */
export function TidalBraking({ lag, years, dayHours }) {
  const W = 760;
  const H = 380;
  const cx = 200;
  const cy = 190;
  const R = 80;
  const Mx = 470;
  const b = lag * DEG;
  const pts = Array.from({ length: 121 }, (_, i) => {
    const t = (i / 120) * 2 * Math.PI;
    const c = Math.cos(t - b);
    const r = R * (1.06 + 0.2 * (3 * c * c - 1) / 2);
    return `${i ? 'L' : 'M'}${cx + r * Math.cos(t)},${cy - r * Math.sin(t)}`;
  }).join(' ') + ' Z';
  const nb = { x: cx + R * 1.26 * Math.cos(b), y: cy - R * 1.26 * Math.sin(b) };
  // graficul lungimii zilei
  const gx = 560;
  const gy = 70;
  const gw = 180;
  const gh = 230;
  const X = (ma) => gx + (ma / 700) * gw;
  const Y = (h) => gy + gh - ((h - 20) / 4.5) * gh;
  const DATA = [
    [0, 24, 'azi'],
    [70, 23.5, 'Cretacic'],
    [380, 21.9, 'Devonian'],
    [620, 21.9, 'Elatina'],
  ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={90} seed={61} />
      <path d={pts} fill="rgba(60,150,230,0.45)" stroke="#6cc0ff" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={R} fill="#1d5a8c" />
      <path d={`M ${cx - 34},${cy + 30} A 46 46 0 0 0 ${cx + 34},${cy + 30}`} fill="none" stroke="#fff" strokeWidth="1.5" />
      <Arrow x1={cx + 30} y1={cy + 33} x2={cx + 38} y2={cy + 24} color="#fff" width={1.5} />
      <text x={cx} y={cy + 4} textAnchor="middle" fill="#fff" fontSize="10.5">rotație 24 h</text>
      <line x1={cx} y1={cy} x2={Mx} y2={cy} stroke="rgba(255,255,255,0.25)" strokeDasharray="2 4" />
      <line x1={cx} y1={cy} x2={nb.x} y2={nb.y} stroke="rgba(108,192,255,0.6)" strokeDasharray="2 4" />
      <circle cx={Mx} cy={cy} r={18} fill="#d9d4c8" />
      <text x={Mx} y={cy + 36} textAnchor="middle" fill="#e9e4d6" fontSize="11.5" fontWeight="600">Luna</text>
      <Arrow x1={nb.x} y1={nb.y} x2={nb.x + 34} y2={nb.y + 14 * Math.sign(lag || 1)} color="#ff8a5c" width={2} />
      <text x={nb.x + 6} y={nb.y - 10} fill="#ffb48f" fontSize="10.5">Luna trage umflătura înapoi</text>
      <Arrow x1={Mx} y1={cy} x2={Mx} y2={cy - 46} color="#8be0b5" width={2.2} />
      <text x={Mx + 8} y={cy - 50} fill="#8be0b5" fontSize="10.5">Luna e trasă înainte</text>
      <text x={16} y={24} fill="#cfe3f5" fontSize="12">Umflătura mareică e purtată înaintea Lunii (unghi exagerat)</text>
      <g>
        <text x={gx} y={gy - 14} fill="#cfe3f5" fontSize="11.5" fontWeight="600">Durata zilei în trecut</text>
        <rect x={gx} y={gy} width={gw} height={gh} fill="rgba(255,255,255,0.03)" />
        {[21, 22, 23, 24].map((h) => (
          <g key={h}>
            <line x1={gx} x2={gx + gw} y1={Y(h)} y2={Y(h)} stroke="rgba(255,255,255,0.12)" />
            <text x={gx - 4} y={Y(h) + 4} textAnchor="end" fill="rgba(255,255,255,0.6)" fontSize="10">{h} h</text>
          </g>
        ))}
        <line x1={X(0)} y1={Y(24)} x2={X(600)} y2={Y(24 - (2.3e-5 * 600e6) / 3600)} stroke="rgba(255,209,102,0.6)" strokeDasharray="4 4" />
        <g className="mp-current-age-marker">
          <line x1={X(years)} y1={gy} x2={X(years)} y2={Y(dayHours)} stroke="#ff8a5c" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx={X(years)} cy={Y(dayHours)} r="6" fill="#ff8a5c" stroke="#fff" strokeWidth="1.5">
            <title>{nf(years, 0)} milioane de ani în urmă · {nf(dayHours, 1)} h</title>
          </circle>
        </g>
        {DATA.map(([ma, h, l]) => (
          <g key={l}>
            <circle cx={X(ma)} cy={Y(h)} r="4.5" fill="#ffd166" />
            <text x={ma > 300 ? X(ma) : X(ma) + 6} y={ma > 300 ? Y(h) + 17 : Y(h) - 8} textAnchor={ma > 300 ? 'middle' : 'start'} fill="#ffe7a8" fontSize="10">{l}</text>
          </g>
        ))}
        {[0, 200, 400, 600].map((ma) => (
          <text key={ma} x={X(ma)} y={gy + gh + 16} textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="10">{ma}</text>
        ))}
        <text x={gx + gw / 2} y={gy + gh + 32} textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="10">milioane de ani în urmă</text>
      </g>
    </svg>
  );
}
