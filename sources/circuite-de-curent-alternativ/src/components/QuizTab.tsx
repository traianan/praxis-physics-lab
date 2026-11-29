import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/lessonData';
import { Language, MainTab } from '../types/circuit';
import { soundEngine } from '../utils/sound';

interface QuizTabProps {
  lang: Language;
  soundEnabled: boolean;
  answers: Record<string, { isCorrect: boolean; selectedIdx?: number; numericInput?: string }>;
  onSubmitAnswer: (
    qId: string,
    payload: { isCorrect: boolean; selectedIdx?: number; numericInput?: string }
  ) => void;
  onResetQuiz: () => void;
  onNavigateTab: (tab: MainTab) => void;
}

export const QuizTab: React.FC<QuizTabProps> = ({
  lang,
  soundEnabled,
  answers,
  onSubmitAnswer,
  onResetQuiz,
  onNavigateTab,
}) => {
  const [numericDrafts, setNumericDrafts] = useState<Record<string, string>>({});
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);

  const answeredCount = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter((a) => a.isCorrect).length;
  const totalCount = QUIZ_QUESTIONS.length;
  const allDone = answeredCount === totalCount;
  const activeQuestion = QUIZ_QUESTIONS[activeQuestionIndex];

  const handleChoice = (qId: string, optionIdx: number, correctIdx: number) => {
    if (answers[qId]) return; // already answered
    const isCorrect = optionIdx === correctIdx;
    if (isCorrect) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playIncorrect();
    }
    onSubmitAnswer(qId, { isCorrect, selectedIdx: optionIdx });

    if (answeredCount + 1 === totalCount) {
      const nextScore = correctCount + (isCorrect ? 1 : 0);
      setTimeout(() => soundEngine.playQuizComplete(nextScore >= 7), 350);
    }
  };

  const handleNumericSubmit = (qId: string, target: number, tolerance = 0.5) => {
    if (answers[qId]) return;
    const raw = (numericDrafts[qId] || '').replace(',', '.').trim();
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;

    const isCorrect = Math.abs(parsed - target) <= tolerance;
    if (isCorrect) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playIncorrect();
    }
    onSubmitAnswer(qId, { isCorrect, numericInput: raw });

    if (answeredCount + 1 === totalCount) {
      const nextScore = correctCount + (isCorrect ? 1 : 0);
      setTimeout(() => soundEngine.playQuizComplete(nextScore >= 7), 350);
    }
  };

  return (
    <div className="space-y-5">
      {/* Quiz Header & Live Progress Summary */}
      <section className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#14201C] dark:text-[#E8EFEA]">
              {lang === 'ro'
                ? 'Test final de verificare interactiv'
                : 'Interactive Final Verification Quiz'}
            </h2>
            <p className="text-xs sm:text-sm text-[#5A6C65] dark:text-[#98ABA3] mt-1 flex flex-wrap items-center gap-2">
              <span>
                {lang === 'ro'
                  ? '10 întrebări grilă și de calcul numeric cu explicații imediate.'
                  : '10 multiple-choice and numerical questions with instant explanations.'}
              </span>
              <span className="inline-flex items-center gap-1 text-[#115E4B] dark:text-[#34D399] font-semibold">
                <Volume2 className="w-3.5 h-3.5" />
                <span>
                  {soundEnabled
                    ? lang === 'ro'
                      ? 'Feedback audio activ'
                      : 'Audio feedback on'
                    : lang === 'ro'
                    ? 'Feedback audio oprit'
                    : 'Audio feedback muted'}
                </span>
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-2 rounded-xl bg-[#FAFBF9] dark:bg-[#192622] border border-[#DCE3DF] dark:border-[#263832] text-right">
              <div className="text-[11px] text-[#5A6C65] dark:text-[#98ABA3]">
                {lang === 'ro' ? 'Scor curent' : 'Current Score'}
              </div>
              <div className="font-display font-bold text-lg text-[#115E4B] dark:text-[#34D399] tabular-nums">
                {correctCount} / {totalCount}
              </div>
            </div>

            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setNumericDrafts({});
                  onResetQuiz();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#1F2F2A] text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Reia testul' : 'Retry'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-2 w-full rounded-full bg-[#E9EEEB] dark:bg-[#1E2E29] overflow-hidden">
          <div
            className="h-full bg-[#115E4B] dark:bg-[#34D399] transition-all duration-300"
            style={{ width: `${(answeredCount / totalCount) * 100}%` }}
          />
        </div>

        {allDone && (
          <div className="mt-4 p-4 rounded-xl border border-[#B6D7C9] dark:border-[#245948] bg-[#E8F3EE] dark:bg-[#15362C] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Award className="w-7 h-7 text-[#115E4B] dark:text-[#34D399] shrink-0" />
              <div>
                <div className="font-display font-bold text-base text-[#0E4A3B] dark:text-[#D5EFE5]">
                  {correctCount >= 8
                    ? lang === 'ro'
                      ? `Excelent! Ai obținut ${correctCount}/${totalCount} (${correctCount * 10}%).`
                      : `Excellent! You scored ${correctCount}/${totalCount}.`
                    : lang === 'ro'
                    ? `Test finalizat: ${correctCount}/${totalCount}. Revizuiește explicațiile de mai jos.`
                    : `Completed: ${correctCount}/${totalCount}. Review the explanations below.`}
                </div>
                <div className="text-xs text-[#265A4C] dark:text-[#A7D7C5]">
                  {lang === 'ro'
                    ? 'Poți reface testul oricând sau exersa valorile în simulator.'
                    : 'You can retry anytime or test parameters in the simulator.'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('experiment')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#115E4B] dark:bg-[#197A60] text-white text-xs font-semibold hover:bg-[#0D4C3C] dark:hover:bg-[#146550] cursor-pointer transition-colors"
            >
              <span>{lang === 'ro' ? 'Înapoi la simulator' : 'Back to simulator'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Questions List */}
      <div className="space-y-4">
        <nav className="flex flex-wrap gap-2" role="tablist" aria-label={lang === 'ro' ? 'Întrebări' : 'Questions'}>
          {QUIZ_QUESTIONS.map((question, idx) => (
            <button
              key={question.id}
              type="button"
              role="tab"
              aria-selected={activeQuestionIndex === idx}
              aria-label={lang === 'ro' ? `Întrebarea ${idx + 1}` : `Question ${idx + 1}`}
              onClick={() => setActiveQuestionIndex(idx)}
              className={`min-h-[48px] min-w-[48px] rounded-xl border px-3 font-semibold ${activeQuestionIndex === idx ? 'border-[#115E4B] bg-[#115E4B] text-white' : 'border-[#DCE3DF] bg-white text-[#23322D] dark:border-[#263832] dark:bg-[#141F1C] dark:text-[#E8EFEA]'}`}
            >
              {idx + 1}{answers[question.id] ? ' ✓' : ''}
            </button>
          ))}
        </nav>
        {activeQuestion && (() => {
          const q = activeQuestion;
          const idx = activeQuestionIndex;
          const result = answers[q.id];
          const options = lang === 'ro' ? q.optionsRo : q.optionsEn;

          return (
            <div
              key={q.id}
              className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] p-5 shadow-xs space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-[#115E4B] dark:text-[#34D399]">
                  {lang === 'ro' ? `Întrebarea ${idx + 1} din ${totalCount}` : `Question ${idx + 1}/${totalCount}`}
                </span>
                <span className="text-[#5A6C65] dark:text-[#98ABA3]">
                  {lang === 'ro' ? q.topicRo : q.topicEn}
                </span>
              </div>

              <h3 className="font-display font-semibold text-base text-[#14201C] dark:text-[#E8EFEA] leading-snug">
                {lang === 'ro' ? q.questionRo : q.questionEn}
              </h3>

              {q.type === 'choice' && options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {options.map((opt, optIdx) => {
                    const isSelected = result?.selectedIdx === optIdx;
                    const isCorrectOption = q.correctIndex === optIdx;

                    let cardCls =
                      'border-[#DCE3DF] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] hover:border-[#115E4B] dark:hover:border-[#34D399] hover:bg-[#F3F8F5] dark:hover:bg-[#1E2E29] text-[#14201C] dark:text-[#E8EFEA]';
                    if (result) {
                      if (isCorrectOption) {
                        cardCls =
                          'border-emerald-500 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200 font-semibold';
                      } else if (isSelected && !result.isCorrect) {
                        cardCls =
                          'border-red-400 dark:border-red-700 bg-red-50 dark:bg-red-950/50 text-red-950 dark:text-red-200';
                      } else {
                        cardCls =
                          'border-[#E6ECE8] dark:border-[#243630] bg-[#FAFBF9] dark:bg-[#101917] text-[#64748B] dark:text-[#7D9189] opacity-75';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={Boolean(result)}
                        onClick={() => handleChoice(q.id, optIdx, q.correctIndex ?? 0)}
                        className={`text-left p-3.5 rounded-xl border text-sm transition-colors flex items-start gap-2.5 min-h-[48px] ${
                          result ? 'cursor-default' : 'cursor-pointer'
                        } ${cardCls}`}
                      >
                        <span className="font-mono text-xs font-bold mt-0.5 shrink-0">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="flex-1">{opt}</span>
                        {result && isCorrectOption && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        )}
                        {result && isSelected && !result.isCorrect && (
                          <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === 'numeric' && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="any"
                      disabled={Boolean(result)}
                      value={result ? result.numericInput : numericDrafts[q.id] ?? ''}
                      onChange={(e) =>
                        setNumericDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && q.correctNumeric !== undefined) {
                          handleNumericSubmit(q.id, q.correctNumeric, q.tolerance);
                        }
                      }}
                      placeholder={lang === 'ro' ? 'Introdu valoarea...' : 'Enter value...'}
                      className="w-44 px-3.5 py-2.5 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-[#FAFBF9] dark:bg-[#192622] text-[#14201C] dark:text-[#E8EFEA] placeholder:text-[#8A9B94] dark:placeholder:text-[#6B7E77] font-mono text-sm font-semibold focus:outline-2 focus:outline-[#115E4B] dark:focus:outline-[#34D399] disabled:opacity-75"
                    />
                    {q.unit && (
                      <span className="font-mono text-sm font-semibold text-[#4C5E57] dark:text-[#C4D3CC]">
                        {q.unit}
                      </span>
                    )}
                  </div>

                  {!result && (
                    <button
                      type="button"
                      onClick={() => {
                        if (q.correctNumeric !== undefined) {
                          handleNumericSubmit(q.id, q.correctNumeric, q.tolerance);
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#115E4B] dark:bg-[#197A60] text-white text-xs font-semibold hover:bg-[#0D4C3C] dark:hover:bg-[#146550] cursor-pointer min-h-[44px] transition-colors"
                    >
                      {lang === 'ro' ? 'Verifică răspunsul' : 'Check answer'}
                    </button>
                  )}
                </div>
              )}

              {result && (
                <div
                  className={`rounded-xl p-3.5 text-xs sm:text-sm flex items-start gap-2.5 border ${
                    result.isCorrect
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-200'
                      : 'bg-red-50/70 dark:bg-red-950/40 border-red-200 dark:border-red-800/70 text-red-950 dark:text-red-200'
                  }`}
                >
                  {result.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <strong className="mr-1.5">
                      {result.isCorrect
                        ? lang === 'ro'
                          ? 'Corect!'
                          : 'Correct!'
                        : lang === 'ro'
                        ? `Răspuns incorect.${
                            q.type === 'numeric'
                              ? ` Valoarea corectă este ${q.correctNumeric} ${q.unit || ''}.`
                              : ''
                          }`
                        : `Incorrect.${
                            q.type === 'numeric'
                              ? ` Correct value is ${q.correctNumeric} ${q.unit || ''}.`
                              : ''
                          }`}
                    </strong>
                    <span>{lang === 'ro' ? q.explanationRo : q.explanationEn}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
        <div className="flex items-center justify-between gap-3">
          <button type="button" disabled={activeQuestionIndex === 0} onClick={() => setActiveQuestionIndex((index) => Math.max(0, index - 1))} className="min-h-[48px] rounded-xl border border-[#DCE3DF] px-4 font-semibold disabled:opacity-50">{lang === 'ro' ? 'Întrebarea anterioară' : 'Previous question'}</button>
          <button type="button" disabled={activeQuestionIndex === totalCount - 1} onClick={() => setActiveQuestionIndex((index) => Math.min(totalCount - 1, index + 1))} className="min-h-[48px] rounded-xl border border-[#DCE3DF] px-4 font-semibold disabled:opacity-50">{lang === 'ro' ? 'Întrebarea următoare' : 'Next question'}</button>
        </div>
      </div>

      {/* Sources & Interactive Links Section */}
      <section className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-base font-display font-bold text-[#14201C] dark:text-[#E8EFEA]">
          <BookOpen className="w-5 h-5 text-[#115E4B] dark:text-[#34D399]" />
          <span>{lang === 'ro' ? 'Surse bibliografice și linkuri interactive' : 'Sources & Interactive Links'}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="p-4 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] space-y-1.5">
            <div className="font-semibold text-[#14201C] dark:text-[#E8EFEA]">
              Manual Fizică — Clasa a XI-a (Garabet, Mantea)
            </div>
            <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3] leading-relaxed">
              Capitolul 2.1: Circuitul RLC în curent alternativ, Rezonanța tensiunilor, Circuitul RLC paralel, Lucrare de laborator, Energia și puterea în c.a. (pag. 58–70).
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNavigateTab('theory');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#115E4B] dark:text-[#34D399] hover:underline pt-1 cursor-pointer"
            >
              <span>{lang === 'ro' ? 'Recitește sinteza teoretică →' : 'Review theory →'}</span>
            </button>
          </div>

          <div className="p-4 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] space-y-1.5">
            <div className="font-semibold text-[#14201C] dark:text-[#E8EFEA]">
              Resurse digitale și experimente virtuale
            </div>
            <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3] leading-relaxed">
              Referința din manual (pag. 62) și instrumentele interactive integrate în această lecție.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onNavigateTab('problems');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#115E4B] dark:text-[#34D399] hover:underline cursor-pointer"
              >
                <span>Calculator echivalent →</span>
              </button>
              <a
                href="https://www.walter-fendt.de/html5/phro/accircuit_ro.htm"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
              >
                <span>Walter Fendt (Circuit c.a.)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
