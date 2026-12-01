import { Moon, Waves, Orbit, Calculator, ClipboardCheck, Sigma } from 'lucide-react';
import LessonShell from './LessonShell.jsx';
import DATA from './data/luna.jsx';
import Faze from './tabs/Faze.jsx';
import Maree from './tabs/Maree.jsx';
import Sistem from './tabs/Sistem.jsx';
import Probleme from './tabs/Probleme.jsx';
import Test from './tabs/Test.jsx';
import Ghid from './tabs/Ghid.jsx';

const TABS = [
  { id: 'faz', label: 'Fazele Lunii', icon: Moon, C: Faze },
  { id: 'mar', label: 'Mareele', icon: Waves, C: Maree },
  { id: 'sis', label: 'Pământ–Lună', icon: Orbit, C: Sistem },
  { id: 'prob', label: 'Probleme rezolvate', icon: Calculator, C: Probleme },
  { id: 'test', label: 'Test final', icon: ClipboardCheck, C: Test },
  { id: 'ghid', label: 'Ghid și formule', icon: Sigma, C: Ghid },
];

/**
 * Lecția „Luna: faze și maree” — componentă autonomă, aceeași structură ca „Mișcările Pământului”.
 * Props: sound (bool, sunete activate), initialTab (id tab).
 * Necesită importul stilurilor: './lesson/lesson.css' + 'katex/dist/katex.min.css'.
 */
export default function LunaFazeMaree({ sound = true, initialTab = 'faz' }) {
  return (
    <LessonShell
      data={DATA}
      tabs={TABS}
      sound={sound}
      initialTab={initialTab}
      eyebrow="Lecție interactivă · Geografie fizică și astronomie · Liceu"
      intro="Fazele Lunii, mareele și sistemul Pământ–Lună: simulări calculate cu date reale, probleme rezolvate pas cu pas și un test final cu notă."
      art={(reduce) => <HeroArt reduce={reduce} />}
    />
  );
}

// Opt faze în jurul Pământului, cu umflătura mareică orientată spre Lună
const HERO_PHASES = [0, 45, 90, 135, 180, 225, 270, 315];

function HeroArt({ reduce }) {
  return (
    <svg className="mp-hero-art" viewBox="0 0 260 150" aria-hidden="true">
      <defs>
        <radialGradient id="lfHeroEarth" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#9fd3ff" />
          <stop offset="55%" stopColor="#2f7fbf" />
          <stop offset="100%" stopColor="#0b2a4a" />
        </radialGradient>
      </defs>
      {HERO_PHASES.map((E, i) => {
        // Luna mică în stânga (Soarele e la dreapta): faza văzută de pe Pământ
        const x = 22 + i * 30.5, y = 18, r = 9;
        const k = Math.cos((E * Math.PI) / 180);
        const waxing = E <= 180;
        const sweep = waxing ? 1 : 0;
        const d = `M${x} ${y - r} A${r} ${r} 0 0 ${sweep} ${x} ${y + r} A${Math.abs(k) * r} ${r} 0 0 ${k > 0 ? 1 - sweep : sweep} ${x} ${y - r}Z`;
        return (
          <g key={E}>
            <circle cx={x} cy={y} r={r} fill="#2a3442" />
            {E > 0 && <path d={E === 180 ? `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0` : d} fill="#ece6d6" />}
          </g>
        );
      })}
      <g transform="translate(130 96)">
        <g>
          {!reduce && <animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="20s" repeatCount="indefinite" />}
          <ellipse rx="27" ry="21" fill="rgba(120,200,255,0.22)" stroke="rgba(160,220,255,0.55)" strokeDasharray="3 3" />
          <circle cx="50" cy="0" r="6" fill="#d9d4c7" />
        </g>
        <circle r="20" fill="url(#lfHeroEarth)" />
        <circle r="50" fill="none" stroke="rgba(255,255,255,0.22)" strokeDasharray="3 5" />
      </g>
    </svg>
  );
}
