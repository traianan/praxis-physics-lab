import React, { useState } from 'react';
import { Calculator, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import { SOLVED_PROBLEMS } from '../data/lessonContent';
import { MathText, t, translateTree, useLessonLanguage } from '../i18n';

interface SolvedProblemsTabProps {
  onInteractSound: () => void;
}

export const SolvedProblemsTab: React.FC<SolvedProblemsTabProps> = ({
  onInteractSound,
}) => {
  const language = useLessonLanguage();
  const problems = translateTree(SOLVED_PROBLEMS, language);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    'prob-1': true,
    'prob-2': false,
    'prob-3': false,
    'prob-4': false,
    'prob-5': false,
  });

  const toggle = (id: string) => {
    onInteractSound();
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#10241D] flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#0F4C3A]" />
            {t('Probleme rezolvate pas cu pas', language)}
          </h2>
          <p className="text-sm text-[#4D6159] mt-1">
            {t('Aplicații cantitative privind unghiul razelor solare, lungimea umbrelor, fluxul energetic și latitudinile caracteristice.', language)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onInteractSound();
              const allOpen: Record<string, boolean> = {};
                problems.forEach((p) => {
                allOpen[p.id] = true;
              });
              setOpenIds(allOpen);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#D4DBD5] text-xs font-medium text-[#10241D] hover:bg-[#F3F5F2] cursor-pointer"
          >
            {t('Deschide toate rezolvările', language)}
          </button>
          <button
            type="button"
            onClick={() => {
              onInteractSound();
              setOpenIds({});
            }}
            className="px-3 py-1.5 rounded-lg border border-[#D4DBD5] text-xs font-medium text-[#4D6159] hover:bg-[#F3F5F2] cursor-pointer"
          >
            {t('Restrânge', language)}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {problems.map((prob) => {
          const isOpen = !!openIds[prob.id];
          return (
            <div
              key={prob.id}
              className="bg-white border border-[#E2E6E0] rounded-xl overflow-hidden transition-colors"
            >
              <button
                type="button"
                onClick={() => toggle(prob.id)}
                className="w-full text-left px-5 py-4 flex items-start justify-between gap-4 hover:bg-[#FAF9F5] transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#556961] mb-1">
                    <span className="font-semibold text-[#0F4C3A]">{prob.difficulty}</span>
                    <span>·</span>
                  <span className="font-mono"><MathText text={prob.formula} language={language} /></span>
                  </div>
                  <h3 className="text-[15px] font-bold text-[#10241D]">{prob.title}</h3>
                </div>
                <span className="shrink-0 mt-1 text-[#0F4C3A]">
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </span>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-[#EEF1EC] space-y-4">
                  <p className="praxis-season-problem-statement text-sm text-[#1F352D] leading-relaxed">{prob.statement}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-lg p-3.5">
                      <div className="text-xs font-bold text-[#4D6159] uppercase tracking-wider mb-1.5">
                        {t('Date cunoscute', language)}
                      </div>
                      <ul className="space-y-1 text-xs font-mono text-[#10241D]">
                        {prob.given.map((g) => (
                          <li key={g}>• <MathText text={g} language={language} /></li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-[#EAF3EE] border border-[#CBE0D5] rounded-lg p-3.5">
                      <div className="text-xs font-bold text-[#0F4C3A] uppercase tracking-wider mb-1.5">
                        {t('Formula utilizată', language)}
                      </div>
                      <div className="font-mono text-sm font-semibold text-[#0F4C3A]">
                        <MathText text={prob.formula} language={language} />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-[#4D6159] uppercase tracking-wider">
                      {t('Etapele rezolvării', language)}
                    </div>
                    <div className="bg-[#FAF9F5] border border-[#E6EAE3] rounded-lg p-3.5 space-y-1.5">
                      {prob.steps.map((s) => (
                        <div key={s} className="text-sm text-[#172621] font-mono leading-relaxed">
                          <MathText text={s} language={language} />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#10241D] text-white rounded-lg px-4 py-3">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{t('Rezultatul', language)}:</span>
                      <span className="font-mono text-amber-300"><MathText text={prob.result} language={language} /></span>
                    </div>
                  </div>

                  <p className="text-xs text-[#4D6159] leading-relaxed">
                    <strong>{t('Semnificație fizică', language)}:</strong> {prob.physicalMeaning}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
