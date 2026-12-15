import React, { useState } from 'react';
import { Award, CheckCircle2, XCircle, RotateCcw, HelpCircle } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/lessonContent';

interface QuizTabProps {
  onQuizAnswerSound: (isCorrect: boolean) => void;
  onInteractSound: () => void;
}

export const QuizTab: React.FC<QuizTabProps> = ({
  onQuizAnswerSound,
  onInteractSound,
}) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const score = QUIZ_QUESTIONS.reduce((acc, q) => {
    return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  const handleSelect = (qId: string, optIdx: number, correctIdx: number) => {
    if (answers[qId] !== undefined) return; // Lock once answered for instant educational feedback
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }));
    onQuizAnswerSound(optIdx === correctIdx);
  };

  const handleReset = () => {
    onInteractSound();
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="space-y-4">
      {/* Header / Score Card */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#10241D] flex items-center gap-2">
            <Award className="w-5 h-5 text-[#0F4C3A]" />
            Test final de verificare a cunoștințelor
          </h2>
          <p className="text-sm text-[#4D6159] mt-1">
            10 întrebări cu feedback științific imediat despre mișcarea de revoluție, înclinarea axei și anotimpuri.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-lg px-4 py-2 text-right">
            <div className="text-[11px] text-[#556961]">Progres / Scor</div>
            <div className="text-base font-bold font-mono tabular-nums text-[#0F4C3A]">
              {score} / {QUIZ_QUESTIONS.length} ({answeredCount} răspunse)
            </div>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#D4DBD5] text-xs font-semibold text-[#10241D] hover:bg-[#F3F5F2] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reia testul
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 bg-[#E5EAE4] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#0F4C3A] transition-all duration-300"
          style={{ width: `${(answeredCount / QUIZ_QUESTIONS.length) * 100}%` }}
        />
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {QUIZ_QUESTIONS.map((q, qIndex) => {
          const selected = answers[q.id];
          const isAnswered = selected !== undefined;
          const isCorrect = selected === q.correctIndex;

          return (
            <div
              key={q.id}
              className="bg-white border border-[#E2E6E0] rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs text-[#556961]">
                <span className="font-semibold text-[#0F4C3A]">
                  Întrebarea {qIndex + 1} din {QUIZ_QUESTIONS.length} · {q.topic}
                </span>
                {isAnswered && (
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Corect
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" /> Incorect
                      </>
                    )}
                  </span>
                )}
              </div>

              <h3 className="text-[15px] font-bold text-[#10241D] leading-snug">
                {q.question}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {q.options.map((opt, idx) => {
                  const chosen = selected === idx;
                  const rightOption = idx === q.correctIndex;

                  let btnStyle =
                    'border-[#DDE2DC] bg-[#FAF9F5] text-[#172621] hover:border-[#0F4C3A] hover:bg-[#EAF3EE]/50';
                  if (isAnswered) {
                    if (rightOption) {
                      btnStyle =
                        'border-emerald-600 bg-emerald-50 text-emerald-950 font-medium';
                    } else if (chosen && !rightOption) {
                      btnStyle = 'border-rose-500 bg-rose-50 text-rose-950';
                    } else {
                      btnStyle = 'border-[#E5E9E4] bg-[#F8F9F7] text-[#64748B] opacity-75';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelect(q.id, idx, q.correctIndex)}
                      className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-start gap-2.5 ${
                        isAnswered ? 'cursor-default' : 'cursor-pointer'
                      } ${btnStyle}`}
                    >
                      <span className="font-mono text-xs font-bold mt-0.5 shrink-0">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`rounded-lg p-3.5 text-xs leading-relaxed flex gap-2 ${
                    isCorrect
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : 'bg-amber-50 text-amber-950 border border-amber-200'
                  }`}
                >
                  <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Explicație științifică:</strong> {q.explanation}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Final Evaluation Summary */}
      {answeredCount === QUIZ_QUESTIONS.length && (
        <div className="bg-[#0F4C3A] text-white rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-emerald-200 font-semibold">
              Rezultat final
            </div>
            <h3 className="text-2xl font-bold mt-1">
              Ai obținut {score} din {QUIZ_QUESTIONS.length} puncte ({Math.round((score / QUIZ_QUESTIONS.length) * 100)}%)
            </h3>
            <p className="text-sm text-emerald-100 mt-1">
              {score >= 9
                ? 'Excelent! Stăpânești impecabil mecanismul astronomic al formării anotimpurilor.'
                : score >= 7
                ? 'Foarte bine! Mai poți verifica micile detalii despre legile lui Kepler și unghiurile solare.'
                : 'Îți recomandăm să revezi simulările din cele 4 planuri și tabul de Teorie, apoi să reiei testul.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmitted(true);
              handleReset();
            }}
            className="px-4 py-2.5 rounded-lg bg-white text-[#0F4C3A] font-semibold text-sm hover:bg-emerald-50 cursor-pointer"
          >
            {submitted ? 'Reîncepe' : 'Resetează și încearcă din nou'}
          </button>
        </div>
      )}
    </div>
  );
};
