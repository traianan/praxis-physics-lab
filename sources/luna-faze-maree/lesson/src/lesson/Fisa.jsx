import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileDown, Printer, X } from 'lucide-react';
import { TeX, Toggle, useLesson } from './ui.jsx';
import { sfx } from './sound.js';
import { LEVEL, catName } from './tabs/Probleme.jsx';

/**
 * Dialogul „Fișă PDF”: alegi conținutul, apoi se deschide dialogul de tipărire al browserului
 * („Salvează ca PDF”). Fișa se randează într-un portal în <body>, vizibil doar la tipărire.
 */
export default function FisaDialog({ onClose }) {
  const { data } = useLesson();
  const CATS = data.topics.map((t) => t.id);
  const [cats, setCats] = useState(() => Object.fromEntries(CATS.map((c) => [c, true])));
  const [formulas, setFormulas] = useState(true);
  const [constants, setConstants] = useState(true);
  const [problems, setProblems] = useState(true);
  const [solutions, setSolutions] = useState(true);
  const [printing, setPrinting] = useState(null);

  const chosen = CATS.filter((c) => cats[c]);
  const nProblems = data.problems.filter((p) => cats[p.cat]).length;
  const empty = !chosen.length || (!formulas && !constants && !problems);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const generate = () => {
    sfx.reveal();
    setPrinting({ data, cats: chosen, formulas, constants, problems, solutions });
  };

  return (
    <div className="mp-modal" role="dialog" aria-modal="true" aria-labelledby="mp-fisa-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="mp-modal-card">
        <div className="mp-modal-head">
          <span className="mp-modal-icon"><FileDown size={20} /></span>
          <div>
            <h3 id="mp-fisa-title">Fișă printabilă (PDF)</h3>
            <p>Formulele și problemele rezolvate, pe pagini A4, pentru caiet sau pentru lucrul la clasă.</p>
          </div>
          <button className="mp-icon-btn" onClick={onClose} aria-label="Închide"><X size={15} /></button>
        </div>

        <div className="mp-modal-body">
          <fieldset>
            <legend>Teme</legend>
            <div className="mp-chips">
              {CATS.map((c) => (
                <button key={c} className={cats[c] ? 'is-active' : ''} aria-pressed={cats[c]} onClick={() => { sfx.click(); setCats((s) => ({ ...s, [c]: !s[c] })); }}>
                  {data.topics.find((t) => t.id === c).label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Conținut</legend>
            <Toggle checked={formulas} onChange={setFormulas} label="Fișa de formule" />
            <Toggle checked={constants} onChange={setConstants} label="Tabelul de constante" />
            <Toggle checked={problems} onChange={setProblems} label={`Probleme (${nProblems})`} />
          </fieldset>
          {problems && (
            <fieldset>
              <legend>Variantă</legend>
              <div className="mp-chips">
                <button className={solutions ? 'is-active' : ''} onClick={() => { sfx.click(); setSolutions(true); }}>Cu rezolvări complete</button>
                <button className={!solutions ? 'is-active' : ''} onClick={() => { sfx.click(); setSolutions(false); }}>Fișă de lucru + barem la final</button>
              </div>
            </fieldset>
          )}
          <p className="mp-small mp-modal-hint">
            În fereastra de tipărire alege <b>Destinație: Salvează ca PDF</b>. Bifează „Grafică de fundal” pentru culori.
          </p>
        </div>

        <div className="mp-modal-foot">
          <button className="mp-btn is-ghost" onClick={onClose}>Renunță</button>
          <button className="mp-btn" onClick={generate} disabled={empty}><Printer size={15} /> Generează fișa</button>
        </div>
      </div>
      {printing && <PrintPortal opts={printing} onDone={() => setPrinting(null)} />}
    </div>
  );
}

function PrintPortal({ opts, onDone }) {
  const [host] = useState(() => {
    const el = document.createElement('div');
    el.className = 'mp-print-root';
    return el;
  });

  useEffect(() => {
    document.body.appendChild(host);
    document.documentElement.classList.add('mp-printing');
    const done = () => onDone();
    window.addEventListener('afterprint', done);
    let cancelled = false;
    // așteaptă fonturile (KaTeX, Fira) ca fișa să nu se tipărească fără ele
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!cancelled) requestAnimationFrame(() => {
        if (cancelled) return;
        window.PraxisI18n?.apply(host);
        window.print();
      });
    });
    return () => {
      cancelled = true;
      window.removeEventListener('afterprint', done);
      document.documentElement.classList.remove('mp-printing');
      host.remove();
    };
  }, [host, onDone]);

  return createPortal(<Sheet {...opts} />, host);
}

// Fișa se randează în afara providerului (portal), așa că primește datele lecției prin props
function Sheet({ data, cats, formulas, constants, problems, solutions }) {
  const { topics, problems: PROBLEMS, formulas: FORMULAS, constants: CONSTANTS } = data;
  const label = (c) => topics.find((t) => t.id === c).label;
  const list = PROBLEMS.filter((p) => cats.includes(p.cat));
  const groups = FORMULAS.filter(([title]) => cats.some((c) => label(c) === title));
  const date = new Date().toLocaleDateString(window.PraxisI18n?.locale || 'ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  const translate = text => window.PraxisI18n?.tr(text) ?? text;
  let sec = 0;

  return (
    <article className="mp-sheet">
      <header className="mp-sheet-head">
        <div>
          <span className="mp-sheet-brand">praxis <b>SCIENCE LAB</b> · {data.crumb.map(translate).join(' · ')}</span>
          <h1>{data.title}</h1>
          <p>{problems && !solutions ? 'Fișă de lucru' : 'Fișă de recapitulare'} · {cats.map(c => translate(label(c))).join(', ')}</p>
        </div>
        <div className="mp-sheet-student">
          <span>Nume și prenume: <i /></span>
          <span>Clasa: <i /></span>
          <span>Data: <i /></span>
        </div>
      </header>

      {formulas && groups.length > 0 && (
        <section>
          <h2>{++sec}. Formule</h2>
          {groups.map(([title, items]) => (
            <div key={title} className="mp-sheet-fgroup">
              <h3>{title}</h3>
              <div className="mp-sheet-formulas">
                {items.map(([name, tex]) => (
                  <div key={name}>
                    <span>{name}</span>
                    <TeX block>{tex}</TeX>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {constants && (
        <section className="mp-sheet-keep">
          <h2>{++sec}. Constante utile</h2>
          <table className="mp-sheet-table">
            <tbody>
              {Array.from({ length: Math.ceil(CONSTANTS.length / 2) }, (_, r) => (
                <tr key={r}>
                  {[CONSTANTS[2 * r], CONSTANTS[2 * r + 1]].map((c, k) => (c ? (
                    [<th key={`k${k}`}>{c[0]}</th>, <td key={`v${k}`}>{c[1]}</td>]
                  ) : null))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {problems && list.length > 0 && (
        <section className="mp-sheet-break">
          <h2>{++sec}. {solutions ? 'Probleme rezolvate' : 'Probleme propuse'}</h2>
          {list.map((p, i) => (
            <div key={p.id} className="mp-sheet-problem">
              <h3>
                <span>Problema {i + 1}.</span> {p.title}
                <small>{catName(topics, p.cat)} · {LEVEL[p.level]}</small>
              </h3>
              <p>{p.text}</p>
              <p className="mp-sheet-given">
                <b>Se dau:</b>{' '}
                {p.given.map((g, k) => (
                  <span key={k}><TeX>{g}</TeX>{k < p.given.length - 1 ? '; ' : ''}</span>
                ))}
              </p>
              {solutions ? (
                <>
                  <ol className="mp-sheet-steps">
                    {p.steps.map(([txt, tex], k) => (
                      <li key={k}>
                        {txt}
                        {tex && <TeX block>{tex}</TeX>}
                      </li>
                    ))}
                  </ol>
                  <p className="mp-sheet-answer">
                    <b>Răspuns:</b> {p.answer.value.toLocaleString(window.PraxisI18n?.locale || 'ro-RO')} {p.answer.unit}
                    {p.note && <span> — {p.note}</span>}
                  </p>
                </>
              ) : (
                <div className="mp-sheet-work">
                  <span>Rezolvare:</span>
                  {Array.from({ length: 4 + 2 * p.level }, (_, k) => <i key={k} />)}
                  <span className="mp-sheet-result">Rezultat: ............ {p.answer.unit}</span>
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {problems && !solutions && list.length > 0 && (
        <section className="mp-sheet-break mp-sheet-keep">
          <h2>Barem de răspunsuri</h2>
          <table className="mp-sheet-table mp-sheet-key">
            <tbody>
              {list.map((p, i) => (
                <tr key={p.id}>
                  <th>{i + 1}. {p.title}</th>
                  <td>{p.answer.value.toLocaleString(window.PraxisI18n?.locale || 'ro-RO')} {p.answer.unit}</td>
                  <td className="mp-sheet-note">{p.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <footer className="mp-sheet-foot">
        Generat din lecția interactivă „{data.title}” · {date} · Date: {data.sources}
      </footer>
    </article>
  );
}
