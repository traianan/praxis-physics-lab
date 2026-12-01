import React, { useId, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  Eye,
  RotateCcw,
  Award,
  FileSpreadsheet,
  FileJson,
  BookOpen,
  Volume2,
} from 'lucide-react';
import { formulaText } from './formulaText';
import { PRACTICAL_EXAMPLES, QUIZ_QUESTIONS } from '../data/acousticsData';
import { audioEngine } from '../utils/audioEngine';
import { exportAnyObjectToJSON, exportAnyTableToCSV } from '../utils/exportData';

export type PracticeSubTab = 'exemple' | 'test';

interface PracticeAndQuizLabProps {
  subTab: PracticeSubTab;
  onSubTabChange: (sub: PracticeSubTab) => void;
  soundEnabled: boolean;
  onOpenExampleInSimulator: (
    tab: 'unde' | 'intensitate' | 'aplicatii',
    sub?: string,
    preset?: Record<string, number | string>
  ) => void;
}

export const PracticeAndQuizLab: React.FC<PracticeAndQuizLabProps> = ({
  subTab,
  onSubTabChange,
  soundEnabled,
  onOpenExampleInSimulator,
}) => {
  // Worked examples reveal state
  const [revealedSteps, setRevealedSteps] = useState<Record<string, number>>({});

  // Quiz state
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizFinished, setQuizFinished] = useState<boolean>(false);

  const [exampleIndex, setExampleIndex] = useState(0);
  const exampleSelector = useId();
  const currentQuestion = QUIZ_QUESTIONS[currentIdx];
  const selectedOption = answers[currentQuestion.id];
  const isAnswered = selectedOption !== undefined;

  const totalAnswered = Object.keys(answers).length;
  const correctCount = QUIZ_QUESTIONS.filter((q) => answers[q.id] === q.correctIndex).length;

  const handleSelectOption = (optionIndex: number) => {
    if (isAnswered) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIndex }));

    if (soundEnabled) {
      if (optionIndex === currentQuestion.correctIndex) {
        audioEngine.playSuccessChime();
      } else {
        audioEngine.playErrorTone();
      }
    }
  };

  const handleNextQuestion = () => {
    if (currentIdx < QUIZ_QUESTIONS.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      setQuizFinished(true);
      if (soundEnabled && correctCount >= 7) {
        audioEngine.playCompletionFanfare();
      }
    }
  };

  const handleRestartQuiz = () => {
    setAnswers({});
    setCurrentIdx(0);
    setQuizFinished(false);
  };

  const handleExportQuizCSV = () => {
    const headers = ['Nr', 'Categorie', 'Întrebare', 'Răspuns ales', 'Răspuns corect', 'Status'];
    const rows = QUIZ_QUESTIONS.map((q, idx) => {
      const chosen = answers[q.id];
      const isOk = chosen === q.correctIndex;
      return [
        idx + 1,
        q.category,
        q.question,
        chosen !== undefined ? q.options[chosen] : 'Necompletat',
        q.options[q.correctIndex],
        isOk ? 'Corect' : 'Greșit',
      ];
    });
    exportAnyTableToCSV(headers, rows, 'acustica_rezultate_test.csv');
  };

  const handleExportQuizJSON = () => {
    exportAnyObjectToJSON(
      {
        lesson: 'Elemente de acustică',
        completedAt: new Date().toISOString(),
        score: `${correctCount}/${QUIZ_QUESTIONS.length}`,
        percentage: Math.round((correctCount / QUIZ_QUESTIONS.length) * 100),
        details: QUIZ_QUESTIONS.map((q) => ({
          id: q.id,
          category: q.category,
          question: q.question,
          selectedAnswer: answers[q.id] !== undefined ? q.options[answers[q.id]] : null,
          correctAnswer: q.options[q.correctIndex],
          correct: answers[q.id] === q.correctIndex,
        })),
      },
      'acustica_rezultate_test.json'
    );
  };

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-1.5 flex items-center gap-1.5 flex-wrap acoustics-tabs">
        {[
          { id: 'exemple', label: 'Exemple practice rezolvate' },
          { id: 'test', label: `Test de verificare interactiv (${totalAnswered}/${QUIZ_QUESTIONS.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
              aria-pressed={subTab === item.id}
            onClick={() => onSubTabChange(item.id as PracticeSubTab)}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              subTab === item.id
                ? 'border border-[#0f3f31]/40 bg-[#eef5f0] text-[#0f3f31] dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'text-[#4c5e53] dark:text-[#9eb0a5] hover:bg-[#f4f7f4] dark:hover:bg-[#1b2922]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: EXEMPLE PRACTICE REZOLVATE */}
      {subTab === 'exemple' && (
        <div className="space-y-3">
          <label htmlFor={exampleSelector}>Alege problema</label>
          <select id={exampleSelector} className="ml-2 max-w-full" value={exampleIndex} onChange={(event) => setExampleIndex(Number(event.target.value))}>
            {PRACTICAL_EXAMPLES.map((example, index) => <option key={example.id} value={index}>{example.title}</option>)}
          </select>
          {PRACTICAL_EXAMPLES.map((ex, idx) => {
            if (idx !== exampleIndex) return null;
            const shownCount = revealedSteps[ex.id] || 0;
            const allShown = shownCount >= ex.steps.length;

            return (
              <div
                key={ex.id}
                className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-4 sm:p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5c6d63] dark:text-[#96a89e]">
                    <span>
                      0{idx + 1}. {ex.topic}
                    </span>
                  </div>

                  <h2 className="text-base sm:text-lg font-bold text-[#142019] dark:text-white">
                    {ex.title}
                  </h2>

                  <p className="text-sm text-[#2c3c33] dark:text-[#d0ddd5] leading-relaxed">
                    {ex.statement}
                  </p>

                  <div className="rounded-xl bg-[#f6f8f5] dark:bg-[#111a16] border border-[#e2e8e1] dark:border-[#24332b] p-3">
                    <div className="text-xs font-semibold text-[#55675c] dark:text-[#96a89e] mb-1">
                      Date cunoscute
                    </div>
                    <div className="font-mono text-xs text-[#142019] dark:text-[#e9f0eb] space-y-0.5">
                      {ex.given.map((g) => (
                        <div key={g}>• {g}</div>
                      ))}
                    </div>
                  </div>

                  {/* Step-by-step reveal */}
                  {shownCount > 0 && (
                    <div className="space-y-2 pt-1">
                      {ex.steps.slice(0, shownCount).map((step, sIdx) => (
                        <div
                          key={sIdx}
                          className="rounded-lg bg-[#eef5f0] dark:bg-emerald-950/30 border border-[#d4e4d9] dark:border-emerald-900/50 px-3.5 py-2.5 text-xs sm:text-sm text-[#17362b] dark:text-[#d5e8dc]"
                        >
                          <span className="font-mono font-bold mr-1.5">Pasul {sIdx + 1}:</span>
                          {formulaText(step)}
                        </div>
                      ))}

                      {allShown && (
                        <div className="rounded-lg bg-[#0f3f31] text-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold font-mono">
                          Rezultat final: {formulaText(ex.answer)}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#eef2ed] dark:border-[#202d26]">
                  <div className="flex items-center gap-2">
                    {!allShown ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedSteps((prev) => ({ ...prev, [ex.id]: (prev[ex.id] || 0) + 1 }))
                        }
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0f3f31] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#155240]"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{shownCount === 0 ? 'Arată pasul 1' : 'Pasul următor'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRevealedSteps((prev) => ({ ...prev, [ex.id]: 0 }))}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#dce3db] dark:border-[#283930] text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Ascunde rezolvarea</span>
                      </button>
                    )}

                    {!allShown && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedSteps((prev) => ({ ...prev, [ex.id]: ex.steps.length }))
                        }
                        className="min-h-[42px] px-3 py-2 rounded-xl border border-[#dce3db] dark:border-[#283930] text-xs font-medium text-[#3e4e44] dark:text-[#b4c4ba]"
                      >
                        Toată rezolvarea
                      </button>
                    )}
                  </div>

                  {ex.simulatorAction && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenExampleInSimulator(
                          ex.simulatorAction!.targetTab,
                          ex.simulatorAction!.subTab,
                          ex.simulatorAction!.presetData
                        )
                      }
                      className="min-h-[42px] inline-flex items-center gap-1 text-xs font-semibold text-[#0f3f31] dark:text-emerald-400 underline underline-offset-4 hover:opacity-80"
                    >
                      <span>{ex.simulatorAction.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SUB-TAB 2: TEST FINAL INTERACTIV CU FEEDBACK AUDIO */}
      {subTab === 'test' && (
        <div className="max-w-3xl mx-auto">
          {!quizFinished ? (
            <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-5 sm:p-6 space-y-5">
              {/* Progress header */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0f3f31] dark:text-emerald-400 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4" />
                    Întrebarea {currentIdx + 1} din {QUIZ_QUESTIONS.length} · {currentQuestion.category}
                  </span>
                  <span className="text-[#5c6d63] dark:text-[#96a89e] inline-flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" />
                    {soundEnabled ? 'Feedback audio activ' : 'Sunet oprit'}
                  </span>
                </div>

                <div className="h-2 rounded-full bg-[#e8eee8] dark:bg-[#1e2c25] overflow-hidden">
                  <div
                    className="h-full bg-[#0f3f31] dark:bg-emerald-500 transition-all duration-300"
                    style={{ width: `${((currentIdx + (isAnswered ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Question */}
              <h2 className="text-base sm:text-xl font-bold text-[#142019] dark:text-white leading-snug">
                {currentQuestion.question}
              </h2>

              {/* Options */}
              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, oIdx) => {
                  const isThisSelected = selectedOption === oIdx;
                  const isThisCorrect = oIdx === currentQuestion.correctIndex;

                  let styleClass =
                    'border-[#dce3db] dark:border-[#283930] bg-[#fafbf9] dark:bg-[#111a16] hover:bg-[#eef5f0] dark:hover:bg-[#1a2922] text-[#142019] dark:text-[#e9f0eb]';

                  if (isAnswered) {
                    if (isThisCorrect) {
                      styleClass =
                        'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-200';
                    } else if (isThisSelected) {
                      styleClass =
                        'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-400 dark:bg-rose-950/40 dark:text-rose-200';
                    } else {
                      styleClass =
                        'border-[#e5ebe4] dark:border-[#223029] bg-[#fafbf9] dark:bg-[#111a16] opacity-60';
                    }
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(oIdx)}
                      className={`w-full min-h-[54px] px-4 py-3 rounded-xl border text-left text-sm font-medium transition-all flex items-center justify-between gap-3 ${styleClass}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg border border-current/25 flex items-center justify-center font-mono text-xs font-bold shrink-0">
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span>{opt}</span>
                      </div>

                      {isAnswered && isThisCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                      {isAnswered && isThisSelected && !isThisCorrect && (
                        <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Explanation & Next */}
              {isAnswered && (
                <div className="space-y-4 pt-2">
                  <div
                    className={`rounded-xl border p-4 text-sm ${
                      selectedOption === currentQuestion.correctIndex
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                        : 'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
                    }`}
                  >
                    <div className="font-bold mb-1">
                      {selectedOption === currentQuestion.correctIndex
                        ? 'Corect! Răspuns validat.'
                        : 'Răspuns incorect — reține explicația:'}
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed">{currentQuestion.explanation}</p>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-[#5c6d63] dark:text-[#96a89e]">
                      Scor curent: {correctCount} / {totalAnswered}
                    </span>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0f3f31] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#155240]"
                    >
                      <span>
                        {currentIdx < QUIZ_QUESTIONS.length - 1 ? 'Întrebarea următoare' : 'Vezi rezultatul final'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Quiz Summary Card */
            <div className="rounded-2xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e2e8e1] dark:border-[#24332b] pb-5">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#eef5f0] dark:bg-emerald-950/50 text-[#0f3f31] dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Award className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#5c6d63] dark:text-[#96a89e]">
                      Evaluare finală · Elemente de acustică
                    </div>
                    <h2 className="text-2xl font-bold text-[#142019] dark:text-white font-mono tabular-nums">
                      Scor: {correctCount} / {QUIZ_QUESTIONS.length} ({Math.round((correctCount / QUIZ_QUESTIONS.length) * 100)}%)
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportQuizCSV}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#dce3db] dark:border-[#283930] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#eef5f0]"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportQuizJSON}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#dce3db] dark:border-[#283930] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#eef5f0]"
                  >
                    <FileJson className="w-4 h-4" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartQuiz}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0f3f31] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#155240]"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reia testul</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {QUIZ_QUESTIONS.map((q, idx) => {
                  const ok = answers[q.id] === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-[#e5ebe4] dark:border-[#24332b] p-3.5 flex items-start gap-3 bg-[#fafbf9] dark:bg-[#111a16]"
                    >
                      {ok ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1 text-xs">
                        <div className="font-semibold text-[#142019] dark:text-white">
                          {idx + 1}. {q.question}
                        </div>
                        <div className="text-[#4a5d52] dark:text-[#9cb0a4]">
                          Răspuns corect: <strong className="text-[#0f3f31] dark:text-emerald-300">{q.options[q.correctIndex]}</strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
