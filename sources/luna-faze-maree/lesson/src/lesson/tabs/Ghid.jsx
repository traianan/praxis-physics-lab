import { useState } from 'react';
import { Sigma, BookA, Library, Search, FileDown } from 'lucide-react';
import { ModuleLayout, SideBlock, SideHero } from '../Layout.jsx';
import { Section, TeX, KeyList, Links, useLesson } from '../ui.jsx';

// Ghid generic: formule, glosar, constante, linkuri și credite din datele lecției
export default function Ghid() {
  const { openSheet, data } = useLesson();
  const { formulas: FORMULAS, constants: CONSTANTS, glossary: GLOSSARY } = data;
  const [tab, setTab] = useState('f');
  const [formulaGroup, setFormulaGroup] = useState(0);
  const [q, setQ] = useState('');
  const gl = GLOSSARY.filter(([k, v]) => (k + v).toLowerCase().includes(q.toLowerCase()));
  return (
    <ModuleLayout
      title="Ghid și formule"
      subtitle="Recapitulare rapidă: formule, termeni, surse de încredere."
      badge="Fișă de lucru"
      tabs={[
        { id: 'f', label: 'Formule', icon: Sigma },
        { id: 'g', label: 'Glosar', icon: BookA },
        { id: 'r', label: 'Resurse și credite', icon: Library },
      ]}
      tab={tab}
      onTab={setTab}
      side={
        <>
          <SideHero title="Constante utile" tag="Referință" />
          <SideBlock>
            <KeyList
              items={CONSTANTS}
            />
            <button className="mp-btn is-ghost mp-full" onClick={openSheet}><FileDown size={15} /> Fișă cu formule (PDF)</button>
          </SideBlock>
        </>
      }
    >
      {tab === 'f' && (
        <label className="mp-formula-picker">
          <span>Alege grupa de formule</span>
          <select value={formulaGroup} onChange={(event) => setFormulaGroup(Number(event.target.value))}>
            {FORMULAS.map(([title], index) => <option key={title} value={index}>{title}</option>)}
          </select>
        </label>
      )}
      {tab === 'f' && FORMULAS.slice(formulaGroup, formulaGroup + 1).map(([title, list]) => (
        <Section key={title} title={title} tag="Formule">
          <div className="mp-formula-grid">
            {list.map(([name, tex]) => (
              <div key={name} className="mp-formula-card">
                <span>{name}</span>
                <TeX block>{tex}</TeX>
              </div>
            ))}
          </div>
        </Section>
      ))}
      {tab === 'g' && (
        <Section title="Glosar" subtitle={`${GLOSSARY.length} termeni`} tag="Dicționar">
          <label className="mp-search">
            <Search size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Caută un termen…" />
          </label>
          <dl className="mp-glossary">
            {gl.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </Section>
      )}
      {tab === 'r' && (
        <>
          <Section title="Pentru a afla mai mult" tag="Linkuri">
            <Links items={data.links} />
          </Section>
          <Section title="Credite" tag="Licențe">
            <ul className="mp-list mp-small">
              {data.credits.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </Section>
        </>
      )}
    </ModuleLayout>
  );
}
