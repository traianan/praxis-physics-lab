import { useMemo, useState } from 'react';
import { ClipboardCheck, BarChart3, CheckCircle2, XCircle, RotateCcw, ChevronRight, Trophy } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, Callout, useLesson } from '../ui.jsx';
import { sfx } from '../sound.js';


const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Extrage echilibrat câte perCat întrebări din fiecare categorie și amestecă și variantele de răspuns.
const drawTest = (QUESTIONS, CATS, perCat) =>
  shuffle(
    CATS.flatMap((c) =>
      shuffle(QUESTIONS.map((q, i) => (q.cat === c ? i : -1)).filter((i) => i >= 0)).slice(0, perCat),
    ),
  ).map((qi) => ({ qi, perm: shuffle(QUESTIONS[qi].o.map((_, i) => i)) }));

const grade = (correct, n) => Math.round((1 + (9 * correct) / n) * 100) / 100;

// Test generic: banca de întrebări vine din lecție (data.questions); câte data.perCat pe temă la fiecare încercare
export default function Test() {
  const { data } = useLesson();
  const { questions: QUESTIONS, perCat: PER_CAT } = data;
  const CATS = data.topics.map((t) => t.name);
  const [tab, setTab] = useState('quiz');
  const [draw, setDraw] = useState(() => drawTest(QUESTIONS, CATS, PER_CAT));
  const [attempt, setAttempt] = useState(1);
  const order = useMemo(() => draw.map((d) => d.qi), [draw]);
  const [answers, setAnswers] = useState({});
  const [pos, setPos] = useState(0);
  const n = draw.length;
  const answered = Object.keys(answers).length;
  const correct = Object.entries(answers).filter(([i, v]) => QUESTIONS[i].a === v).length;
  const done = answered === n;

  const restart = () => {
    sfx.whoosh();
    setAnswers({});
    setPos(0);
    setDraw(drawTest(QUESTIONS, CATS, PER_CAT));
    setAttempt((a) => a + 1);
    setTab('quiz');
  };
  const pick = (qi, v) => {
    if (answers[qi] !== undefined) return;
    const next = { ...answers, [qi]: v };
    setAnswers(next);
    if (QUESTIONS[qi].a === v) sfx.success(); else sfx.error();
    if (Object.keys(next).length === n) {
      setTimeout(() => sfx.fanfare(), 700);
    }
  };

  const byCat = CATS.map((c) => {
    const idx = order.filter((i) => QUESTIONS[i].cat === c);
    return { c, total: idx.length, ok: idx.filter((i) => answers[i] === QUESTIONS[i].a).length };
  });

  return (
    <ModuleLayout
      title="Test final"
      subtitle="Verifică ce ai învățat. Fiecare răspuns primește imediat o explicație."
      badge={done ? `Nota ${grade(correct, n).toLocaleString(window.PraxisI18n?.locale || 'ro-RO')}` : `${answered} / ${n} răspunsuri`}
      stats={[
        { label: 'Întrebări', value: String(n), hint: `extrase din ${QUESTIONS.length} · încercarea ${attempt}` },
        { label: 'Răspunsuri corecte', value: `${correct}`, hint: `din ${answered} date` },
        { label: 'Procent', value: answered ? `${Math.round((correct / answered) * 100)} %` : '—', hint: 'din răspunsurile date' },
        { label: 'Nota estimată', value: done ? grade(correct, n).toLocaleString(window.PraxisI18n?.locale || 'ro-RO') : '—', hint: '1 punct din oficiu' },
      ]}
      tabs={[
        { id: 'quiz', label: 'Întrebări', icon: ClipboardCheck },
        { id: 'res', label: 'Rezultate și recapitulare', icon: BarChart3 },
      ]}
      tab={tab}
      onTab={setTab}
      side={
        <>
          <SideHero title="Instrucțiuni" tag={`${n} itemi`}>
            <ul className="mp-list">
              <li>La fiecare încercare se extrag aleatoriu {n} întrebări din banca de {QUESTIONS.length} ({PER_CAT} pentru fiecare temă: {CATS.join(', ')}), iar variantele de răspuns apar în altă ordine.</li>
              <li>Alege o singură variantă; răspunsul nu mai poate fi schimbat.</li>
              <li>Citește explicația după fiecare întrebare.</li>
              <li>Nota = 1 + 9 × (răspunsuri corecte / {n}).</li>
            </ul>
          </SideHero>
          <SideBlock title="Progres">
            <div className="mp-dots">
              {order.map((qi, i) => (
                <button
                  key={qi}
                  className={`${i === pos ? 'is-current ' : ''}${answers[qi] === undefined ? '' : answers[qi] === QUESTIONS[qi].a ? 'is-ok' : 'is-bad'}`}
                  onClick={() => { sfx.click(); setPos(i); setTab('quiz'); }}
                  aria-label={`Întrebarea ${i + 1}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <button className="mp-btn is-ghost mp-full" onClick={restart}><RotateCcw size={15} /> Reia testul (întrebări noi)</button>
          </SideBlock>
        </>
      }
    >
      {tab === 'quiz' && (
        <Question
          q={QUESTIONS[order[pos]]}
          index={pos}
          total={n}
          qi={order[pos]}
          perm={draw[pos].perm}
          chosen={answers[order[pos]]}
          onPick={pick}
          onNext={() => {
            sfx.tab();
            if (pos < n - 1) setPos(pos + 1);
            else setTab('res');
          }}
          last={pos === n - 1}
        />
      )}
      {tab === 'res' && (
        <Section title="Rezultate" subtitle={done ? 'Ai terminat testul!' : `Mai ai ${n - answered} întrebări fără răspuns.`} tag="Evaluare">
          <div className="mp-result-hero">
            <Trophy size={40} />
            <div>
              <strong>{correct} / {n}</strong>
              <span>{done ? `Nota: ${grade(correct, n).toLocaleString(window.PraxisI18n?.locale || 'ro-RO')}` : 'test în desfășurare'}</span>
            </div>
            <p>
              {!done ? 'Termină toate întrebările pentru a primi nota.'
                : correct === n ? `Perfect! ${data.mastery}`
                  : correct >= 0.8 * n ? 'Foarte bine! Recitește explicațiile la greșeli.'
                    : correct >= 0.5 * n ? 'Bine, dar mai exersează cu animațiile și problemele rezolvate.'
                      : 'Reia modulele de teorie și încearcă din nou.'}
            </p>
          </div>
          <div className="mp-bars">
            {byCat.map((b) => (
              <div key={b.c} className="mp-bar">
                <span>{b.c}</span>
                <div><i style={{ width: `${(b.ok / b.total) * 100}%` }} /></div>
                <b>{b.ok}/{b.total}</b>
              </div>
            ))}
          </div>
          <div className="mp-review">
            {order.map((qi, i) => {
              const q = QUESTIONS[qi];
              const v = answers[qi];
              return (
                <div key={qi} className={`mp-review-item ${v === undefined ? '' : v === q.a ? 'is-ok' : 'is-bad'}`}>
                  <b>{i + 1}. {q.q}</b>
                  <span>Răspuns corect: {q.o[q.a]}{v !== undefined && v !== q.a ? ` · tu ai ales: ${q.o[v]}` : ''}</span>
                </div>
              );
            })}
          </div>
          <button className="mp-btn" onClick={restart}><RotateCcw size={15} /> Reia testul cu alte {n} întrebări</button>
        </Section>
      )}
    </ModuleLayout>
  );
}

function Question({ q, index, total, qi, perm, chosen, onPick, onNext, last }) {
  const letters = ['A', 'B', 'C', 'D'];
  return (
    <Section title={`Întrebarea ${index + 1} din ${total}`} subtitle={q.cat} tag="Alegere multiplă">
      <div className="mp-progress"><i style={{ width: `${((index + 1) / total) * 100}%` }} /></div>
      <p className="mp-question">{q.q}</p>
      <div className="mp-options">
        {perm.map((i, k) => {
          const o = q.o[i];
          const state = chosen === undefined ? '' : i === q.a ? 'is-ok' : i === chosen ? 'is-bad' : 'is-dim';
          return (
            <button key={o} className={`mp-option ${state}`} onClick={() => onPick(qi, i)} disabled={chosen !== undefined}>
              <span className="mp-letter">{letters[k]}</span>
              <span>{o}</span>
              {state === 'is-ok' && <CheckCircle2 size={18} />}
              {state === 'is-bad' && <XCircle size={18} />}
            </button>
          );
        })}
      </div>
      {chosen !== undefined && (
        <>
          <Callout tone={chosen === q.a ? 'idea' : 'warn'} title={chosen === q.a ? 'Corect!' : 'Greșit'}>{q.e}</Callout>
          <button className="mp-btn" onClick={onNext}>
            {last ? 'Vezi rezultatele' : 'Următoarea întrebare'} <ChevronRight size={15} />
          </button>
        </>
      )}
    </Section>
  );
}
