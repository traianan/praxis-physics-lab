import React, { useState } from 'react';
import { Award, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { EVALUATION_QUESTIONS } from '../data/curriculum';
import { NotationText } from './NotationText';

export const EvaluationSection: React.FC = () => {
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(selected).length;
  const total = EVALUATION_QUESTIONS.length;
  const correctCount = EVALUATION_QUESTIONS.filter(
    (q) => selected[q.id] === q.correctIndex
  ).length;

  const handleReset = () => {
    setSelected({});
    setSubmitted(false);
  };

  return (
    <div className="bg-white border border-[#D9E3DD] rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EFEA] pb-4">
        <div className="flex items-center gap-2.5">
          <Award className="w-5 h-5 text-[#0E4D3A]" />
          <div>
            <h2 className="text-lg font-bold text-[#142922]">
              Evaluare finală — Circuite de curent continuu
            </h2>
            <p className="text-xs text-[#5A756B]">
              Răspunde la toate cele {total} întrebări și apasă „Finalizează
              evaluarea” pentru punctaj și explicații complete.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono tabular-nums font-semibold text-[#4B665C]">
            Completate: {answeredCount}/{total}
          </span>
          {submitted ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#F3F7F4] text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#E5EFE9] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reia evaluarea
            </button>
          ) : (
            <button
              type="button"
              disabled={answeredCount === 0}
              onClick={() => setSubmitted(true)}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0E4D3A] text-white hover:bg-[#0A3A2B] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Finalizează evaluarea
            </button>
          )}
        </div>
      </div>

      {submitted && (
        <div className="bg-[#EEF5F0] border border-[#C6DDD0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#0E4D3A] uppercase">
              Rezultat evaluare
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#142922] mt-0.5">
              {correctCount} / {total} puncte (
              {Math.round((correctCount / total) * 100)}%)
            </div>
          </div>
          <div className="text-xs text-[#39544A] max-w-md">
            {correctCount >= 7
              ? 'Nivel excelent! Stăpânești legile lui Ohm și Kirchhoff, grupările de rezistoare și instrumentele de măsură.'
              : correctCount >= 5
                ? 'Rezultat bun! Revizuiește explicațiile de mai jos și experimentează în Laborator pentru consolidare.'
                : 'Mai ai nevoie de exercițiu. Parcurge secțiunea Teorie și rezolvă misiunile interactive din Laborator.'}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {EVALUATION_QUESTIONS.map((q, idx) => {
          const choice = selected[q.id];
          const isCorrect = choice === q.correctIndex;

          return (
            <div
              key={q.id}
              className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-xs text-[#5A756B]">
                <span className="font-semibold text-[#0E4D3A]">{q.category}</span>
                <span className="font-mono">Întrebarea {idx + 1}</span>
              </div>

              <div className="text-sm font-semibold text-[#142922] leading-snug">
                <NotationText text={q.question} />
              </div>

              <div className="space-y-1.5">
                {q.options.map((opt, oIdx) => {
                  const isChosen = choice === oIdx;
                  let cls =
                    'bg-white border-[#D9E3DD] text-[#1E3A32] hover:bg-[#EAF2ED]';

                  if (submitted) {
                    if (oIdx === q.correctIndex) {
                      cls =
                        'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                    } else if (isChosen) {
                      cls = 'bg-rose-50 border-rose-400 text-rose-950';
                    }
                  } else if (isChosen) {
                    cls =
                      'bg-[#0E4D3A] border-[#0E4D3A] text-white font-semibold';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={submitted}
                      onClick={() =>
                        setSelected((prev) => ({ ...prev, [q.id]: oIdx }))
                      }
                      className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <NotationText text={opt} />
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div
                  className={`rounded-lg p-2.5 text-xs flex items-start gap-2 ${
                    isCorrect
                      ? 'bg-emerald-100/80 text-emerald-950'
                      : 'bg-rose-50 text-rose-950 border border-rose-200'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  )}
                  <span><NotationText text={q.explanation} /></span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
