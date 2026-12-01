import { useState } from 'react';
import { ListChecks, ChevronRight, Eye, CheckCircle2, XCircle, Footprints, FileDown } from 'lucide-react';
import { ModuleLayout, SideBlock } from '../Layout.jsx';
import { Section, Callout, TeX, useLesson } from '../ui.jsx';
import { sfx } from '../sound.js';

export const LEVEL = ['', 'ușor', 'mediu', 'avansat'];
export const catName = (topics, id) => topics.find((t) => t.id === id)?.name ?? id;

// Set generic de probleme rezolvate: datele vin din lecție (data.problems, data.topics)
export default function Probleme() {
  const { openSheet, data } = useLesson();
  const { problems: PROBLEMS, topics } = data;
  const [cat, setCat] = useState('all');
  const [current, setCurrent] = useState(PROBLEMS[0].id);
  const [solved, setSolved] = useState({});
  const list = PROBLEMS.filter((p) => cat === 'all' || p.cat === cat);
  const p = PROBLEMS.find((x) => x.id === current);
  const onCat = (c) => {
    setCat(c);
    const first = PROBLEMS.find((x) => c === 'all' || x.cat === c);
    if (first && c !== 'all' && p.cat !== c) setCurrent(first.id);
  };

  return (
    <ModuleLayout
      title="Probleme rezolvate"
      subtitle="Aplică formulele pe exemple reale. Încearcă întâi singur, apoi deschide rezolvarea pas cu pas."
      badge={`${Object.keys(solved).length} / ${PROBLEMS.length} rezolvate`}
      stats={[
        { label: 'Probleme', value: String(PROBLEMS.length), hint: '3 niveluri de dificultate' },
        ...topics.map((t) => ({ label: t.label, value: String(PROBLEMS.filter((x) => x.cat === t.id).length), hint: t.hint })),
      ]}
      tabs={[{ id: 'all', label: 'Toate', icon: ListChecks }, ...topics.map(({ id, label, icon }) => ({ id, label, icon }))]}
      tab={cat}
      onTab={onCat}
      side={
        <SideBlock title="Alege problema">
          <ol className="mp-problem-list">
            {list.map((x) => (
              <li key={x.id}>
                <button className={x.id === current ? 'is-active' : ''} onClick={() => { sfx.click(); setCurrent(x.id); }}>
                  <span className="mp-num">{PROBLEMS.indexOf(x) + 1}</span>
                  <span className="mp-ptitle">{x.title}</span>
                  {solved[x.id] ? <CheckCircle2 size={16} className="mp-ok" /> : <span className={`mp-level l${x.level}`}>{LEVEL[x.level]}</span>}
                </button>
              </li>
            ))}
          </ol>
          <Callout tone="idea" title="Cum lucrezi">
            Citește enunțul, notează datele, estimează ordinul de mărime, calculează și verifică răspunsul în caseta „Încearcă tu”.
            Abia apoi deschide pașii.
          </Callout>
          <button className="mp-btn is-ghost mp-full" onClick={openSheet}><FileDown size={15} /> Descarcă problemele (PDF)</button>
        </SideBlock>
      }
    >
      <Problem key={p.id} p={p} cat={catName(topics, p.cat)} index={PROBLEMS.indexOf(p) + 1} onSolved={() => setSolved((s) => ({ ...s, [p.id]: true }))} onNext={() => {
        const i = list.indexOf(p);
        const n = list[(i + 1) % list.length];
        sfx.whoosh();
        setCurrent(n.id);
      }} />
    </ModuleLayout>
  );
}

function Problem({ p, cat, index, onSolved, onNext }) {
  const [shown, setShown] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);

  const check = () => {
    const v = parseFloat(input.replace(',', '.').replace(/\s/g, ''));
    if (Number.isNaN(v)) { setResult({ ok: false, msg: 'Introdu un număr (poți folosi virgula).' }); sfx.error(); return; }
    const ok = Math.abs(v - p.answer.value) <= p.answer.tol;
    if (ok) { sfx.success(); onSolved(); } else sfx.error();
    const hint = v > p.answer.value ? 'prea mare' : 'prea mic';
    setResult({ ok, msg: ok ? 'Corect! Excelent.' : `Nu încă – rezultatul tău e ${hint}. Verifică unitățile și pașii.` });
  };

  return (
    <Section title={`Problema ${index}. ${p.title}`} subtitle={`${cat} · nivel ${LEVEL[p.level]}`} tag="Enunț">
      <p className="mp-statement">{p.text}</p>
      <div className="mp-given">
        <span>Se dau:</span>
        {p.given.map((g) => <TeX key={g}>{g}</TeX>)}
      </div>

      <div className="mp-try">
        <label>
          <span>Încearcă tu:</span>
          <input
            value={input}
            onChange={(e) => { setInput(e.target.value); setResult(null); }}
            onKeyDown={(e) => e.key === 'Enter' && check()}
            placeholder="rezultatul"
            inputMode="decimal"
          />
          <em>{p.answer.unit}</em>
        </label>
        <button className="mp-btn" onClick={check}>Verifică</button>
        {result && (
          <span className={`mp-result ${result.ok ? 'is-ok' : 'is-bad'}`}>
            {result.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />} {result.msg}
          </span>
        )}
      </div>

      <div className="mp-steps">
        {p.steps.slice(0, shown).map(([txt, tex], i) => (
          <div key={i} className="mp-step">
            <span className="mp-step-n">{i + 1}</span>
            <div>
              <p>{txt}</p>
              <TeX block>{tex}</TeX>
            </div>
          </div>
        ))}
      </div>
      <div className="mp-step-actions">
        {shown < p.steps.length ? (
          <>
            <button className="mp-btn" onClick={() => { sfx.reveal(); setShown((s) => s + 1); }}>
              <Footprints size={15} /> {shown === 0 ? 'Arată primul pas' : 'Pasul următor'}
            </button>
            <button className="mp-btn is-ghost" onClick={() => { sfx.whoosh(); setShown(p.steps.length); }}>
              <Eye size={15} /> Toată rezolvarea
            </button>
          </>
        ) : (
          <button className="mp-btn" onClick={onNext}>
            Problema următoare <ChevronRight size={15} />
          </button>
        )}
      </div>
      {shown >= p.steps.length && (
        <Callout tone="info" title={`Răspuns: ${p.answer.value.toLocaleString(window.PraxisI18n?.locale || 'ro-RO')} ${p.answer.unit}`}>{p.note}</Callout>
      )}
    </Section>
  );
}
