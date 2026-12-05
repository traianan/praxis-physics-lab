import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, PenTool } from 'lucide-react';
import { SOLVED_PROBLEMS } from '../data/curriculum';
import { NotationText } from './NotationText';

interface SolvedProblemsSectionProps {
  onOpenLabPreset: (presetId: string) => void;
}

export const SolvedProblemsSection: React.FC<SolvedProblemsSectionProps> = ({
  onOpenLabPreset,
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    'prob-1': true,
  });

  const toggle = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="bg-white border border-[#D9E3DD] rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <PenTool className="w-5 h-5 text-[#0E4D3A]" />
        <div>
          <h2 className="text-lg font-bold text-[#142922]">
            Probleme rezolvate pas cu pas
          </h2>
          <p className="text-xs text-[#5A756B]">
            Fiecare problemă poate fi încărcată direct în Laborator pentru a
            verifica măsurătorile reale ale ampermetrelor și voltmetrelor.
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        {SOLVED_PROBLEMS.map((prob) => {
          const isOpen = !!expanded[prob.id];
          return (
            <div
              key={prob.id}
              className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#0E4D3A]">
                    <NotationText text={prob.topic} />
                  </div>
                  <h3 className="text-sm font-bold text-[#142922] mt-0.5">
                    <NotationText text={prob.title} />
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenLabPreset(prob.presetId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0E4D3A] text-white hover:bg-[#0A3A2B] cursor-pointer"
                  >
                    Simulează în Laborator
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle(prob.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#DCE6E0] text-[#1E3A32] hover:bg-[#EAF2ED] cursor-pointer"
                  >
                    {isOpen ? (
                      <>
                        Ascunde pașii <ChevronUp className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        Vezi rezolvarea <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#39544A] leading-relaxed">
                <NotationText text={prob.statement} />
              </p>

              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#4B665C] bg-white border border-[#E2EBE5] rounded-lg px-3 py-2">
                <div>
                  <span className="font-semibold text-[#142922]">Date: </span>
                  <span className="font-mono"><NotationText text={prob.given.join(' | ')} /></span>
                </div>
                <div>
                  <span className="font-semibold text-[#142922]">Se cere: </span>
                  <span><NotationText text={prob.required} /></span>
                </div>
              </div>

              {isOpen && (
                <div className="bg-white border border-[#DCE6E0] rounded-lg p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-[#142922]">
                    Rezolvare detaliată:
                  </div>
                  <ol className="space-y-1.5 text-xs text-[#39544A] list-decimal pl-4">
                    {prob.steps.map((s, idx) => (
                      <li key={idx} className="leading-relaxed">
                        <NotationText text={s} />
                      </li>
                    ))}
                  </ol>
                  <div className="pt-2 border-t border-[#EEF3EF] text-xs font-mono font-bold text-[#0E4D3A]">
                    Răspuns final: <NotationText text={prob.finalAnswer} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
