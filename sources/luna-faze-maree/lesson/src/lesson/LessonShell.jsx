import { useCallback, useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, FileDown, Volume2, VolumeX, X } from 'lucide-react';
import { LessonCtx } from './ui.jsx';
import { sfx } from './sound.js';
import FisaDialog from './Fisa.jsx';

/**
 * Cadrul comun al lecțiilor: hero, tab-uri principale, preferințe, fișa PDF și contextul lecției.
 * Props: data (teme, probleme, întrebări, formule… – vezi data/*.jsx), tabs [{id,label,icon,C}],
 * eyebrow, intro, art (element SVG pentru hero), sound, initialTab.
 */
export default function LessonShell({ data, tabs, eyebrow, intro, art, sound = true, initialTab }) {
  const [tab, setTab] = useState(initialTab ?? tabs[0].id);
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
    () => ({ speed: reduceMotion ? speed * 0.5 : speed, reduceMotion, openSheet, data }),
    [speed, reduceMotion, openSheet, data],
  );
  const Active = (tabs.find((t) => t.id === tab) ?? tabs[0]).C;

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
            {tabs.map((t) => (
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
                <span className="mp-eyebrow">{eyebrow}</span>

                <p>{intro}</p>
              </div>
              {art(reduceMotion)}
            </div>
          </details>
        )}

        {sheetOpen && <FisaDialog onClose={closeSheet} />}
      </div>
    </LessonCtx.Provider>
  );
}
