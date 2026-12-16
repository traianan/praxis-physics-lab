import React from 'react';
import { X, Printer } from 'lucide-react';
import { ESSENTIAL_DATA_ROWS, FORMULAS_LIST } from '../data/lessonContent';
import { MathText, t, translateTree, useLessonLanguage } from '../i18n';

interface PrintableSheetModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrintableSheetModal: React.FC<PrintableSheetModalProps> = ({
  open,
  onClose,
}) => {
  const language = useLessonLanguage();
  const formulas = translateTree(FORMULAS_LIST, language);
  const rows = translateTree(ESSENTIAL_DATA_ROWS, language);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto border border-[#DCE1DA] shadow-xl">
        <div className="no-print sticky top-0 bg-white border-b border-[#E2E6E0] px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#10241D]">
              {t('Fișă de sinteză — Formarea anotimpurilor', language)}
            </h3>
            <p className="text-xs text-[#556961]">
              {t('Pregătită pentru tipărire sau salvare ca PDF', language)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#0B3A2C] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {t('Tipărește / Salvează PDF', language)}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-[#DCE1DA] text-[#4D6159] hover:bg-[#F3F5F2] cursor-pointer"
              aria-label={t('Închide', language)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 text-sm text-[#172621]">
          <div className="border-b-2 border-[#0F4C3A] pb-3">
            <div className="text-xs font-mono text-[#0F4C3A] uppercase">
              {t('Praxis Science Lab · Astronomie și Geografie Fizică', language)}
            </div>
            <h1 className="text-2xl font-bold text-[#10241D] mt-1">
              {t('Formarea anotimpurilor prin mișcarea de revoluție', language)}
            </h1>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F4C3A]">{t('1. Cauza reală a anotimpurilor', language)}</h2>
            <p className="leading-relaxed">
              {t('Anotimpurile se formează datorită acțiunii simultane a doi factori: înclinarea axei de rotație a Pământului (ε = 23°26′) față de perpendiculara pe planul orbitei și mișcarea de revoluție în jurul Soarelui cu păstrarea direcției paralele a axei (Polul Nord orientat permanent spre steaua Polară).', language)}
            </p>
            <p className="leading-relaxed">
              <strong>{t('Nu distanța față de Soare determină anotimpurile:', language)}</strong> {t('Pământul este cel mai aproape de Soare la Periheliu (3–4 ianuarie, 147,1 mil. km, când în emisfera nordică este iarnă) și cel mai departe la Afeliu (4–5 iulie, 152,1 mil. km, când la noi este vară).', language)}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F4C3A]">{t('2. Reperele astronomice anuale', language)}</h2>
            <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">
              <li>{language === 'en' ? <><strong>March 20 — Spring equinox (δ = 0°):</strong> sunlight is perpendicular to the Equator; day and night are about 12 hours worldwide.</> : <><strong>20 martie — Echinocțiul de primăvară (δ = 0°):</strong> razele cad perpendicular pe Ecuator; ziua = noaptea (12 h) pe tot Globul.</>}</li>
              <li>{language === 'en' ? <><strong>June 21 — Summer solstice (δ = +23°26′):</strong> sunlight is perpendicular to the Tropic of Cancer (23°26′ N); longest day in the Northern Hemisphere; polar day north of 66°34′ N.</> : <><strong>21 iunie — Solstițiul de vară (δ = +23°26′):</strong> razele cad perpendicular pe Tropicul Racului (23°26′ N); cea mai lungă zi în emisfera nordică; zi polară dincolo de 66°34′ N.</>}</li>
              <li>{language === 'en' ? <><strong>September 22 — Autumn equinox (δ = 0°):</strong> sunlight is perpendicular to the Equator; astronomical autumn begins in the Northern Hemisphere.</> : <><strong>22 septembrie — Echinocțiul de toamnă (δ = 0°):</strong> razele cad perpendicular pe Ecuator; începutul toamnei astronomice boreale.</>}</li>
              <li>{language === 'en' ? <><strong>December 21 — Winter solstice (δ = −23°26′):</strong> sunlight is perpendicular to the Tropic of Capricorn (23°26′ S); shortest day in the Northern Hemisphere; polar night north of 66°34′ N.</> : <><strong>21 decembrie — Solstițiul de iarnă (δ = −23°26′):</strong> razele cad perpendicular pe Tropicul Capricornului (23°26′ S); cea mai scurtă zi în emisfera nordică; noapte polară dincolo de 66°34′ N.</>}</li>
            </ul>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="border border-[#DCE1DA] rounded-lg p-3.5">
              <h3 className="text-xs font-bold uppercase text-[#0F4C3A] mb-2">{t('Formule esențiale', language)}</h3>
              <div className="space-y-2 text-xs">
                {formulas.map((f) => (
                  <div key={f.name}>
                    <div className="font-semibold">{f.name}:</div>
                    <div className="font-mono text-[#0F4C3A]"><MathText text={f.formula} language={language} /></div>
                  </div>
                ))}
              </div>
            </section>

            <section className="border border-[#DCE1DA] rounded-lg p-3.5">
              <h3 className="text-xs font-bold uppercase text-[#0F4C3A] mb-2">{t('Constante orbitale', language)}</h3>
              <div className="space-y-1 text-xs">
                {rows.slice(0, 7).map((r) => (
                  <div key={r.label} className="flex justify-between">
                    <span>{r.label}</span>
                    <span className="font-mono font-semibold">{r.value}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
