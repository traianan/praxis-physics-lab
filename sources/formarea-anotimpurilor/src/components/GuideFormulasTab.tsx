import React from 'react';
import { BookOpen, ExternalLink, AlertTriangle, CheckCircle2, Sigma } from 'lucide-react';
import {
  ESSENTIAL_DATA_ROWS,
  EXTERNAL_LINKS,
  FORMULAS_LIST,
} from '../data/lessonContent';
import { MathText, t, translateTree, useLessonLanguage } from '../i18n';

export const GuideFormulasTab: React.FC = () => {
  const language = useLessonLanguage();
  const formulas = translateTree(FORMULAS_LIST, language);
  const rows = translateTree(ESSENTIAL_DATA_ROWS, language);
  const links = translateTree(EXTERNAL_LINKS, language);
  const mythItems = translateTree([
    { myth: '„Vara este cald pentru că Pământul este mai aproape de Soare.”', fact: 'Fals. Pământul este cel mai aproape de Soare (Periheliu, 147,1 mil. km) pe 3–4 ianuarie, în plină iarnă boreală, și cel mai departe (152,1 mil. km) pe 4–5 iulie, în plină vară boreală.' },
    { myth: '„Axa Pământului se balansează înainte și înapoi în fiecare an pentru a crea anotimpurile.”', fact: 'Fals. Direcția axei N–S rămâne practic fixă în spațiu (orientată spre Polaris) în timpul unui an — acest paralelism axial face ca, pe măsură ce Pământul ocolește Soarele, cele două emisfere să se încline pe rând spre Soare.' },
    { myth: '„La Ecuator anotimpurile sunt identice cu cele din zona temperată, doar mai calde.”', fact: 'Fals. La Ecuator durata zilei este permanent ~12 ore, iar Soarele trece de două ori pe an la zenit (echinocții). Nu există iarnă și vară termică pronunțată, ci sezoane ploioase și uscate dictate de circulația atmosferică.' },
    { myth: '„Toate cele 4 anotimpuri au exact același număr de zile.”', fact: 'Fals. Conform Legii a II-a a lui Kepler, Pământul se mișcă mai repede lângă Periheliu (iarna boreală) și mai încet lângă Afeliu (vara boreală). Astfel, primăvara (~92,8 zile) și vara (~93,6 zile) boreale sunt mai lungi decât toamna (~89,8 zile) și iarna (~89,0 zile).' },
  ], language);
  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-5">
        <h2 className="text-xl font-bold text-[#10241D] flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#0F4C3A]" />
          {t('Ghid științific, formule și resurse externe', language)}
        </h2>
        <p className="text-sm text-[#4D6159] mt-1">
          {t('Sinteză riguroasă pentru elevi și profesori: legi fizice, demontarea miturilor frecvente și surse astronomice verificate.', language)}
        </p>
      </div>

      {/* Myth vs Scientific Fact Comparison */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F6F7F4] border-b border-[#E2E6E0]">
          <h3 className="text-sm font-bold text-[#10241D]">
            {t('Clarificări esențiale: Mituri frecvente vs. Realitatea astronomică', language)}
          </h3>
        </div>
        <div className="divide-y divide-[#EEF1EC]">
          {mythItems.map((item) => (
            <div key={item.myth} className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex gap-2.5 text-rose-900 bg-rose-50/70 border border-rose-200/70 rounded-lg p-3">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700 mb-0.5">
                    {t('Concepție greșită', language)}
                  </div>
                  {item.myth}
                </div>
              </div>
              <div className="flex gap-2.5 text-emerald-950 bg-emerald-50/70 border border-emerald-200/70 rounded-lg p-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-0.5">
                    {t('Explicație corectă', language)}
                  </div>
                  {item.fact}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Formulas & Numerical Constants Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#10241D] flex items-center gap-2">
            <Sigma className="w-4 h-4 text-[#0F4C3A]" />
            {t('Formule matematice și astronomice', language)}
          </h3>
          <div className="space-y-3">
            {formulas.map((f) => (
              <div key={f.name} className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-lg p-3.5">
                <div className="text-xs font-semibold text-[#4D6159]">{f.name}</div>
                <div className="font-mono text-sm font-bold text-[#0F4C3A] mt-1"><MathText text={f.formula} language={language} /></div>
                <div className="text-xs text-[#556961] mt-1">{f.note}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#10241D]">
            {t('Constante astronomice ale sistemului Soare–Pământ', language)}
          </h3>
          <div className="divide-y divide-[#EEF1EC] text-xs">
            {rows.map((row) => (
              <div key={row.label} className="py-2 flex items-center justify-between gap-2">
                <span className="text-[#4D6159]">{t(row.label, language)}</span>
                <span className="font-mono font-semibold text-[#10241D] tabular-nums">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* External Curated Links */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#10241D]">
          {t('Linkuri și surse științifice recomandate', language)}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {links.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block rounded-lg border border-[#E2E6E0] bg-[#FAF9F5] p-4 hover:border-[#0F4C3A] hover:bg-[#EAF3EE]/40 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-bold text-[#0F4C3A] group-hover:underline">
                  {t(link.title, language)}
                </div>
                <ExternalLink className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
              </div>
              <div className="text-[11px] font-mono text-[#556961] mt-0.5">{t(link.source, language)}</div>
              <p className="text-xs text-[#4D6159] mt-1.5 leading-relaxed">{t(link.description, language)}</p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
