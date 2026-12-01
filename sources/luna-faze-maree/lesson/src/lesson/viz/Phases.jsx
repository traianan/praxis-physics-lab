import { DEG, MOON, ORBIT, fmtHM, nf, norm360 } from '../astro.js';
import { PHASES, phaseName, illum } from '../lunar.js';
import { Stars, Arrow } from '../ui.jsx';
import { MoonFace } from './MoonDisk.jsx';

// Jumătatea luminată a unui corp (cerc) când lumina vine din direcția +x
export function HalfLit({ x, y, r, lit = '#e9e4d6', dark = '#1b2230' }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={dark} stroke="rgba(255,255,255,0.25)" strokeWidth="0.8" />
      <path d={`M ${x},${y - r} A ${r} ${r} 0 0 1 ${x},${y + r} Z`} fill={lit} />
    </g>
  );
}

function SunRays({ x, H }) {
  return (
    <g>
      {[0.16, 0.32, 0.5, 0.68, 0.84].map((f) => (
        <Arrow key={f} x1={x + 50} y1={H * f} x2={x} y2={H * f} color="rgba(255,209,102,0.65)" width={1.6} head={7} />
      ))}
      <text x={x + 52} y={H * 0.08} textAnchor="end" fill="#ffd166" fontSize="12" fontWeight="600">lumina Soarelui</text>
    </g>
  );
}

/**
 * Orbita Lunii văzută de deasupra Polului Nord (Soarele în dreapta, foarte departe)
 * și discul Lunii așa cum se vede de pe Pământ. E = elongația (grade).
 */
export function PhaseOrbit({ E, onPick, south = false }) {
  const W = 760;
  const H = 440;
  const cx = 280;
  const cy = 222;
  const R = 150;
  const m = { x: cx + R * Math.cos(E * DEG), y: cy - R * Math.sin(E * DEG) };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={140} seed={11} />
      <SunRays x={492} H={H} />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(255,255,255,0.3)" strokeDasharray="3 5" />
      {PHASES.map((p) => {
        const x = cx + R * Math.cos(p.E * DEG);
        const y = cy - R * Math.sin(p.E * DEG);
        const lx = cx + (R + 40) * Math.cos(p.E * DEG);
        const ly = cy - (R + 40) * Math.sin(p.E * DEG);
        return (
          <g key={p.E} style={{ cursor: 'pointer' }} onClick={() => onPick?.(p.E)} opacity={0.55}>
            <HalfLit x={x} y={y} r={7} />
            <MoonFace cx={lx} cy={ly} r={13} E={p.E} earthshine={false} south={south} />
          </g>
        );
      })}
      {/* Pământul cu ziua spre Soare */}
      <circle cx={cx} cy={cy} r={42} fill="rgba(110,180,255,0.16)" />
      <HalfLit x={cx} y={cy} r={30} lit="#3f8fd2" dark="#0c2440" />
      <circle cx={cx} cy={cy} r="2.5" fill="#fff" />
      <text x={cx} y={cy + 52} textAnchor="middle" fill="#9fd3ff" fontSize="11.5" fontWeight="600">Pământul</text>
      {/* direcția privirii spre Lună */}
      <line x1={cx} y1={cy} x2={m.x} y2={m.y} stroke="rgba(255,255,255,0.35)" strokeDasharray="2 4" />
      <circle cx={m.x} cy={m.y} r={22} fill="rgba(255,255,255,0.08)" />
      <HalfLit x={m.x} y={m.y} r={13} />
      <text x={16} y={24} fill="#cfe3f5" fontSize="12">Vedere de deasupra Polului Nord · Luna se mișcă antiorar · distanțe și mărimi nu sunt la scară</text>
      <text x={16} y={H - 14} fill="rgba(255,255,255,0.55)" fontSize="11">Cercurile mici: jumătatea luminată (mereu spre Soare). Discurile exterioare: ce vedem de pe Pământ. Clic pentru a sări la o fază.</text>

      {/* Ce vedem de pe Pământ */}
      <rect x={560} y={56} width={186} height={330} rx="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" />
      <text x={653} y={80} textAnchor="middle" fill="#cfe3f5" fontSize="12" fontWeight="600">Ce vedem de pe Pământ</text>
      <MoonFace cx={653} cy={190} r={74} E={E} south={south} />
      <text x={653} y={296} textAnchor="middle" fill="#fff" fontSize="14" fontWeight="700">{phaseName(E)}</text>
      <text x={653} y={318} textAnchor="middle" fill="#ffd166" fontSize="12.5">{nf(illum(E) * 100, 0)} % iluminată</text>
      <text x={653} y={340} textAnchor="middle" fill="#a9bccb" fontSize="11.5">elongație {nf(norm360(E), 0)}°</text>
      <text x={653} y={370} textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="10.5">{south ? 'emisfera sudică: imagine întoarsă' : 'emisfera nordică, nordul în sus'}</text>
    </svg>
  );
}

// Răsăritul, trecerea la meridian și apusul Lunii (aproximare: echinocțiu, Luna pe ecuatorul ceresc)
export const moonTimes = (E) => {
  const s = norm360(E) / 15; // Luna rămâne în urma Soarelui cu E/15 ore
  return { rise: (6 + s) % 24, transit: (12 + s) % 24, set: (18 + s) % 24 };
};

export function MoonClock({ E }) {
  const W = 760;
  const H = 128;
  const pad = 40;
  const X = (h) => pad + (h / 24) * (W - 2 * pad);
  const t = moonTimes(E);
  const segs = t.rise < t.set ? [[t.rise, t.set]] : [[t.rise, 24], [0, t.set]];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg">
      <rect width={W} height={H} rx="12" fill="#0d1b2a" />
      <rect x={X(0)} y={22} width={X(6) - X(0)} height={74} fill="#0a1424" />
      <rect x={X(6)} y={22} width={X(18) - X(6)} height={74} fill="rgba(124,196,242,0.28)" />
      <rect x={X(18)} y={22} width={X(24) - X(18)} height={74} fill="#0a1424" />
      <rect x={X(6)} y={32} width={X(18) - X(6)} height={18} rx="9" fill="#ffd166" />
      <text x={X(12)} y={45} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#5b3a00">Soarele deasupra orizontului</text>
      {segs.map(([a, b]) => (
        <rect key={a} x={X(a)} y={62} width={X(b) - X(a)} height={18} rx="9" fill="#d9d4c8" />
      ))}
      <text x={X(t.transit)} y={75} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1d2a28">Luna</text>
      {[['răsare', t.rise], ['sus pe cer', t.transit], ['apune', t.set]].map(([l, h]) => (
        <g key={l}>
          <line x1={X(h)} x2={X(h)} y1={58} y2={84} stroke="#fff" strokeWidth="1.5" />
          <text x={Math.min(W - 60, Math.max(60, X(h)))} y={98} textAnchor="middle" fontSize="10.5" fill="#cfe3f5">{l} {fmtHM(h)}</text>
        </g>
      ))}
      {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => (
        <text key={h} x={X(h)} y={16} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.55)">{String(h).padStart(2, '0')}:00</text>
      ))}
      <text x={X(0) + 4} y={H - 8} fontSize="10.5" fill="rgba(255,255,255,0.5)">Ore solare locale, model simplificat (Luna pe ecuatorul ceresc); în realitate orele variază cu anotimpul și latitudinea.</text>
    </svg>
  );
}

/**
 * Luna siderală și luna sinodică: Pământul avansează pe orbită, iar Luna are nevoie de ~2,2 zile în plus
 * ca să revină în aceeași poziție față de Soare. t = zile de la o Lună nouă.
 */
export function Synodic({ t }) {
  const W = 760;
  const H = 440;
  const S = { x: 40, y: 220 };
  const RE = 520;
  const rM = 92;
  const th0 = -14.5; // poziția inițială a Pământului (grade, față de Soare)
  const earthAt = (d) => {
    const a = (th0 + (360 * d) / ORBIT.Tsid) * DEG;
    return { x: S.x + RE * Math.cos(a), y: S.y - RE * Math.sin(a), a };
  };
  const moonAt = (d) => {
    const e = earthAt(d);
    const a = Math.PI + th0 * DEG + (2 * Math.PI * d) / MOON.sidereal; // direcție inerțială
    return { x: e.x + rM * Math.cos(a), y: e.y - rM * Math.sin(a), a, e };
  };
  const cur = moonAt(t);
  const ghosts = [
    { d: 0, label: 'Lună nouă (ziua 0)', color: '#9fd3ff' },
    { d: MOON.sidereal, label: '27,32 z: aceeași direcție față de stele', color: '#8be0b5' },
    { d: MOON.synodic, label: '29,53 z: din nou Lună nouă', color: '#ffd166' },
  ];
  const arc = Array.from({ length: 61 }, (_, i) => earthAt(-3 + (i / 60) * 36));
  const starDir = Math.PI + th0 * DEG; // direcția spre o stea îndepărtată (fixă)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
      <rect width={W} height={H} rx="14" fill="#07111c" />
      <Stars w={W} h={H} n={130} seed={5} />
      <circle cx={S.x} cy={S.y} r="70" fill="rgba(255,190,60,0.25)" />
      <circle cx={S.x} cy={S.y} r="36" fill="#ffd166" />
      <text x={S.x + 44} y={S.y + 4} fill="#ffe3a3" fontSize="12" fontWeight="600">Soarele</text>
      <path d={arc.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ')} fill="none" stroke="rgba(255,255,255,0.3)" strokeDasharray="3 5" />
      {ghosts.map((g) => {
        const q = moonAt(g.d);
        return (
          <g key={g.d} opacity={t >= g.d - 0.05 ? 0.9 : 0.25}>
            <line x1={q.e.x} y1={q.e.y} x2={q.x} y2={q.y} stroke={g.color} strokeDasharray="3 3" />
            <circle cx={q.e.x} cy={q.e.y} r="9" fill="none" stroke={g.color} />
            <circle cx={q.x} cy={q.y} r="5" fill={g.color} />
          </g>
        );
      })}
      {/* săgeata spre o stea îndepărtată, mereu aceeași direcție */}
      <Arrow x1={cur.e.x} y1={cur.e.y} x2={cur.e.x + 70 * Math.cos(starDir)} y2={cur.e.y - 70 * Math.sin(starDir)} color="#8be0b5" width={1.4} dash="4 3" />
      <text x={cur.e.x + 76 * Math.cos(starDir) - 4} y={cur.e.y - 76 * Math.sin(starDir) - 8} textAnchor="end" fill="#8be0b5" fontSize="10.5">spre o stea</text>
      <line x1={cur.e.x} y1={cur.e.y} x2={S.x} y2={S.y} stroke="rgba(255,209,102,0.35)" />
      <circle cx={cur.e.x} cy={cur.e.y} r={rM} fill="none" stroke="rgba(255,255,255,0.18)" />
      <g transform={`rotate(${Math.atan2(S.y - cur.e.y, S.x - cur.e.x) / DEG} ${cur.e.x} ${cur.e.y})`}>
        <HalfLit x={cur.e.x} y={cur.e.y} r={13} lit="#3f8fd2" dark="#0c2440" />
      </g>
      <line x1={cur.e.x} y1={cur.e.y} x2={cur.x} y2={cur.y} stroke="rgba(255,255,255,0.6)" />
      <g transform={`rotate(${Math.atan2(S.y - cur.y, S.x - cur.x) / DEG} ${cur.x} ${cur.y})`}>
        <HalfLit x={cur.x} y={cur.y} r={8} />
      </g>
      <g transform="translate(150 360)">
        {ghosts.map((g, i) => (
          <g key={g.d} transform={`translate(0 ${i * 22})`}>
            <circle cx="6" cy="0" r="5" fill={g.color} />
            <text x="18" y="4" fill="#dce6ee" fontSize="11.5">{g.label}</text>
          </g>
        ))}
      </g>
      <text x={16} y={24} fill="#cfe3f5" fontSize="12">Ziua {nf(t, 1)} · Pământul a parcurs {nf((360 * t) / ORBIT.Tsid, 1)}° pe orbită · orbita Lunii mărită mult față de realitate</text>
    </svg>
  );
}
