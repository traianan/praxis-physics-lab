import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCw, Orbit, MoonStar, Calculator, ClipboardCheck, Sigma, SlidersHorizontal, FileDown, Volume2, VolumeX, X } from 'lucide-react';
import { LessonCtx } from './ui.jsx';
import { sfx } from './sound.js';
import Rotatie from './tabs/Rotatie.jsx';
import Revolutie from './tabs/Revolutie.jsx';
import Precesie from './tabs/Precesie.jsx';
import Eclipse from './tabs/Eclipse.jsx';
import Probleme from './tabs/Probleme.jsx';
import Test from './tabs/Test.jsx';
import Ghid from './tabs/Ghid.jsx';
import FisaDialog from './Fisa.jsx';

const TABS = [
  { id: 'rot', label: 'Rotația', icon: RotateCw, C: Rotatie },
  { id: 'rev', label: 'Revoluția', icon: Orbit, C: Revolutie },
  { id: 'prec', label: 'Precesie și nutație', icon: Orbit, C: Precesie },
  { id: 'ecl', label: 'Eclipse', icon: MoonStar, C: Eclipse },
  { id: 'prob', label: 'Probleme rezolvate', icon: Calculator, C: Probleme },
  { id: 'test', label: 'Test final', icon: ClipboardCheck, C: Test },
  { id: 'ghid', label: 'Ghid și formule', icon: Sigma, C: Ghid },
];

/**
 * Lecția „Mișcările Pământului” — componentă autonomă.
 * Props: sound (bool, sunete activate), initialTab (id tab).
 * Butonul „Fișă PDF” deschide dialogul de tipărire (Fisa.jsx).
 * Necesită importul stilurilor: './lesson/lesson.css' + 'katex/dist/katex.min.css'.
 */
export default function MiscarilePamantului({ sound = true, initialTab = 'rot' }) {
  const [tab, setTab] = useState(initialTab);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(0.7);
  const [reduceMotion, setReduceMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => { sfx.setEnabled(sound); }, [sound]);
  useEffect(() => { sfx.setVolume(volume); }, [volume]);
  useEffect(() => () => sfx.setEnabled(false), []);

  const openSheet = useCallback(() => { sfx.click(); setSheetOpen(true); }, []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const ctx = useMemo(
    () => ({ speed: reduceMotion ? speed * 0.5 : speed, reduceMotion, openSheet }),
    [speed, reduceMotion, openSheet],
  );
  const Active = TABS.find((t) => t.id === tab)?.C ?? Rotatie;

  const go = (id) => {
    if (id === tab) return;
    sfx.tab();
    setTab(id);
  };

  return (
    <LessonCtx.Provider value={ctx}>
      <div className={`mp-root ${reduceMotion ? 'is-reduced' : ''}`}>
        <div className="mp-toolbar">
          <nav className="mp-maintabs" role="tablist" aria-label="Modulele lecției">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'is-active' : ''} onClick={() => go(t.id)}>
                <t.icon size={16} />
                {t.label}
              </button>
            ))}
          </nav>
          <div className="mp-lesson-tools">
            <button className="mp-prefs-btn mp-sheet-btn" onClick={openSheet}>
              <FileDown size={16} /> Fișă PDF
            </button>
            <button className={`mp-prefs-btn ${prefsOpen ? 'is-active' : ''}`} onClick={() => { sfx.click(); setPrefsOpen((o) => !o); }} aria-expanded={prefsOpen}>
              <SlidersHorizontal size={16} /> Preferințe
            </button>
          </div>

        </div>

        {prefsOpen && (
          <div className="mp-prefs">
            <label>
              <span>Viteza animațiilor</span>
              <input type="range" min={0.25} max={2} step={0.25} value={speed} onChange={(e) => setSpeed(+e.target.value)} />
              <b>{speed.toLocaleString(window.PraxisI18n?.locale || 'ro-RO')}×</b>
            </label>
            <label>
              <span>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />} Volum</span>
              <input type="range" min={0} max={1} step={0.05} value={volume} disabled={!sound} onChange={(e) => setVolume(+e.target.value)} onPointerUp={() => sfx.chime(660)} />
              <b>{sound ? `${Math.round(volume * 100)}%` : 'oprit'}</b>
            </label>
            <label className="mp-toggle">
              <input type="checkbox" checked={reduceMotion} onChange={(e) => setReduceMotion(e.target.checked)} />
              <span className="mp-toggle-track"><span /></span>
              Mișcare redusă
            </label>
            <button className="mp-icon-btn" onClick={() => setPrefsOpen(false)} aria-label="Închide"><X size={15} /></button>
          </div>
        )}

        <div className="mp-content" key={tab}>
          <Active />
        </div>

        {tab === 'ghid' && (
          <details className="mp-lesson-about">
            <summary>Despre lecție</summary>
            <div className="mp-hero">
              <div className="mp-hero-text">
                <span className="mp-eyebrow">Lecție interactivă · Geografie fizică și astronomie · Liceu</span>

                <p>
                  Rotația, revoluția și eclipsele de Soare și de Lună: simulări calculate cu date reale, probleme rezolvate pas cu
                  pas și un test final cu notă.
                </p>
              </div>
              <HeroArt reduce={reduceMotion} />
            </div>
          </details>
        )}

        {sheetOpen && <FisaDialog onClose={closeSheet} />}
      </div>
    </LessonCtx.Provider>
  );
}

function HeroArt({ reduce }) {
  return (
    <svg className="mp-hero-art" viewBox="0 0 260 150" aria-hidden="true">
      <defs>
        <radialGradient id="mpHeroSun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff6d5" />
          <stop offset="45%" stopColor="#ffd166" />
          <stop offset="100%" stopColor="#ff8a5c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="mpHeroEarth" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#9fd3ff" />
          <stop offset="55%" stopColor="#2f7fbf" />
          <stop offset="100%" stopColor="#0b2a4a" />
        </radialGradient>
      </defs>
      <circle cx="130" cy="75" r="34" fill="url(#mpHeroSun)" />
      <circle cx="130" cy="75" r="15" fill="#ffd166" />
      <ellipse cx="130" cy="75" rx="112" ry="40" fill="none" stroke="rgba(255,255,255,0.28)" strokeDasharray="3 5" />
      <g transform={reduce ? 'translate(242 75)' : undefined}>
        {!reduce && <animateMotion dur="24s" repeatCount="indefinite" path="M242 75 A112 40 0 1 0 18 75 A112 40 0 1 0 242 75" />}
        <circle r="11" fill="url(#mpHeroEarth)" />
        <line x1="-3" y1="-15" x2="3" y2="15" stroke="#e3f1ea" strokeWidth="1" opacity="0.7" />
        <g>
          {!reduce && <animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="1.79s" repeatCount="indefinite" />}
          <circle cx="20" cy="0" r="3.4" fill="#d9d4c7" />
        </g>
      </g>
    </svg>
  );
}
