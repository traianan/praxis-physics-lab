import { useRef, useState } from 'react';
import { DEG, nf } from '../astro.js';
import { useRaf, useLesson, Arrow, Stars, PlayButton, Slider, Readouts } from '../ui.jsx';
import { sfx } from '../sound.js';

const ORB_PER_SID_DAY = 360 / 365.256363; // ≈ 0,9856° pe zi siderală

// Zi siderală vs. zi solară: Pământul se rotește 360° față de stele, dar ~360,986° față de Soare.
export default function SiderealDay() {
  const { speed } = useLesson();
  const box = useRef(null);
  const [k, setK] = useState(20);
  const [tau, setTau] = useState(0);
  const [playing, setPlaying] = useState(true);
  const hold = useRef(0);
  const tauRef = useRef(0);
  const flags = useRef({ sid: false, sol: false });

  const orbPerDay = ORB_PER_SID_DAY * k;
  const tauSol = 1 / (1 - orbPerDay / 360);

  useRaf((dt) => {
    if (hold.current > 0) {
      hold.current -= dt;
      if (hold.current <= 0) { tauRef.current = 0; setTau(0); flags.current = { sid: false, sol: false }; }
      return;
    }
    let nt = tauRef.current + dt * 0.22 * speed;
    if (!flags.current.sid && nt >= 1) { flags.current.sid = true; sfx.contact(); }
    if (!flags.current.sol && nt >= tauSol) { flags.current.sol = true; sfx.success(); hold.current = 2.2; nt = tauSol; }
    tauRef.current = nt;
    setTau(nt);
  }, playing, box);

  const W = 760;
  const H = 400;
  const S = { x: 170, y: 250 };
  const Ro = 300;
  const th0 = 0;
  const th = (th0 + orbPerDay * tau) * DEG;
  const E = { x: S.x + Ro * Math.cos(th), y: S.y - Ro * Math.sin(th) };
  const E0 = { x: S.x + Ro, y: S.y };
  const rE = 40;
  const spin = 180 + 360 * tau; // grade, sens trigonometric (vest → est)
  const mk = { x: E.x + rE * 1.9 * Math.cos(spin * DEG), y: E.y - rE * 1.9 * Math.sin(spin * DEG) };
  const sunDir = Math.atan2(-(S.y - E.y), S.x - E.x) / DEG; // unghiul spre Soare (sens trigonometric)
  const extra = orbPerDay; // unghi suplimentar față de Soare
  const sidDone = tau >= 1;
  const solDone = tau >= tauSol - 1e-6;

  const realExtraMin = (ORB_PER_SID_DAY / 360) * (86164.0905 / 60) / (1 - ORB_PER_SID_DAY / 360); // ≈ 3,94 min

  const orbitArc = `M ${S.x + Ro} ${S.y} A ${Ro} ${Ro} 0 0 0 ${S.x + Ro * Math.cos(40 * DEG)} ${S.y - Ro * Math.sin(40 * DEG)}`;

  return (
    <div ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg mp-space">
        <defs>
          <radialGradient id="sd-sun">
            <stop offset="0%" stopColor="#fffbe0" />
            <stop offset="45%" stopColor="#ffd34d" />
            <stop offset="100%" stopColor="#ff9a1f" />
          </radialGradient>
          <radialGradient id="sd-glow">
            <stop offset="0%" stopColor="rgba(255,190,60,0.55)" />
            <stop offset="100%" stopColor="rgba(255,150,0,0)" />
          </radialGradient>
          <radialGradient id="sd-earth" cx="30%" cy="50%" r="80%">
            <stop offset="0%" stopColor="#5fb2ee" />
            <stop offset="65%" stopColor="#1d5f9e" />
            <stop offset="100%" stopColor="#0b2d55" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} rx="14" fill="#08131f" />
        <Stars w={W} h={H} n={140} seed={11} />
        <path d={orbitArc} fill="none" stroke="rgba(255,255,255,0.25)" strokeDasharray="3 6" />
        <circle cx={S.x} cy={S.y} r="95" fill="url(#sd-glow)" />
        <circle cx={S.x} cy={S.y} r="46" fill="url(#sd-sun)" />
        <text x={S.x} y={S.y + 72} textAnchor="middle" fill="#ffd166" fontSize="13" fontWeight="600">Soarele</text>

        {/* poziția inițială */}
        <circle cx={E0.x} cy={E0.y} r={rE} fill="none" stroke="rgba(255,255,255,0.25)" strokeDasharray="4 4" />
        <Arrow x1={E0.x} y1={E0.y} x2={E0.x - rE * 1.9} y2={E0.y} color="rgba(255,255,255,0.35)" dash="4 4" />

        {/* direcția spre steaua îndepărtată (paralelă, la infinit) */}
        <Arrow x1={E.x - rE} y1={E.y - 58} x2={E.x - rE - 150} y2={E.y - 58} color="#9fd3ff" width={1.5} dash="6 5" />
        <text x={E.x - rE - 150} y={E.y - 66} fill="#9fd3ff" fontSize="12">spre o stea îndepărtată ✦</text>

        {/* Pământul */}
        <g>
          <circle cx={E.x} cy={E.y} r={rE + 6} fill="rgba(110,180,255,0.18)" />
          <circle cx={E.x} cy={E.y} r={rE} fill="url(#sd-earth)" />
          {/* emisfera de noapte, opusă Soarelui */}
          <path
            d={`M ${E.x + rE * Math.cos((sunDir + 90) * DEG)} ${E.y - rE * Math.sin((sunDir + 90) * DEG)} A ${rE} ${rE} 0 0 0 ${E.x + rE * Math.cos((sunDir - 90) * DEG)} ${E.y - rE * Math.sin((sunDir - 90) * DEG)} Z`}
            fill="rgba(2,6,20,0.62)"
          />
          <circle cx={E.x} cy={E.y} r="3" fill="#fff" />
          <Arrow x1={E.x} y1={E.y} x2={mk.x} y2={mk.y} color="#ff8a5c" width={3} head={9} />
          <circle cx={E.x + rE * Math.cos(spin * DEG)} cy={E.y - rE * Math.sin(spin * DEG)} r="5" fill="#ff8a5c" stroke="#fff" strokeWidth="1.5" />
        </g>

        {/* unghiul suplimentar α */}
        <path
          d={`M ${E.x - 70} ${E.y} A 70 70 0 0 0 ${E.x + 70 * Math.cos(sunDir * DEG)} ${E.y - 70 * Math.sin(sunDir * DEG)}`}
          fill="none"
          stroke="#ffd166"
          strokeWidth="2"
        />
        <text x={E.x - 96} y={E.y + 26} fill="#ffd166" fontSize="13" fontWeight="600">α = {nf(extra, 2)}°</text>

        <g transform="translate(420 26)">
          <rect width="320" height="74" rx="10" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.15)" />
          <text x="14" y="26" fill={sidDone ? '#7ee2b8' : '#cfe3f5'} fontSize="13" fontWeight="600">
            {sidDone ? '✓' : '○'} Zi siderală — marcajul arată iar spre stea (360°)
          </text>
          <text x="14" y="52" fill={solDone ? '#7ee2b8' : '#cfe3f5'} fontSize="13" fontWeight="600">
            {solDone ? '✓' : '○'} Zi solară — marcajul arată iar spre Soare (360° + α)
          </text>
        </g>
        <text x="16" y={H - 14} fill="rgba(255,255,255,0.55)" fontSize="11">
          Vedere de deasupra Polului Nord. Deplasarea pe orbită este exagerată de {k}× ca să fie vizibilă.
        </text>
      </svg>
      <div className="mp-controls">
        <PlayButton playing={playing} onToggle={() => setPlaying((p) => !p)} onReset={() => { tauRef.current = 0; setTau(0); flags.current = { sid: false, sol: false }; }} />
        <Slider label="Exagerarea mișcării orbitale" value={k} min={1} max={30} step={1} onChange={setK} format={(v) => `${v}×`} />
      </div>
      <Readouts
        items={[
          { label: 'Rotație față de stele', value: `${nf(Math.min(tau, tauSol) * 360, 1)}°` },
          { label: 'Arc parcurs pe orbită', value: `${nf(orbPerDay * tau, 2)}°` },
          { label: 'Real: unghi suplimentar', value: '≈ 0,986°/zi' },
          { label: 'Real: diferența de durată', value: `≈ ${nf(realExtraMin, 2)} min ≈ 3 min 56 s`, tone: 'accent' },
        ]}
      />
    </div>
  );
}
