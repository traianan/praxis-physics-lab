import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  Download,
  FileJson,
  HelpCircle,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/lessonContent';
import { soundEngine } from '../utils/audio';
import { exportToCSV, exportToJSON } from '../utils/optics';
import { OpticsCalculator } from './OpticsCalculator';

interface InteractiveQuizProps {
  soundEnabled: boolean;
  onEnableSound: () => void;
}

export const InteractiveQuiz: React.FC<InteractiveQuizProps> = ({ soundEnabled, onEnableSound }) => {
  const translate = (text: string) => window.PraxisI18n?.tr?.(text) ?? text;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showHint, setShowHint] = useState(false);
  const [showCalcDrawer, setShowCalcDrawer] = useState(false);
  const [finished, setFinished] = useState(false);

  const currentQ = QUIZ_QUESTIONS[currentIdx];
  const selectedOption = answers[currentQ.id];
  const hasAnsweredCurrent = selectedOption !== undefined;
  const totalAnswered = Object.keys(answers).length;

  const scoreStats = useMemo(() => {
    let correct = 0;
    const byCategory: Record<string, { total: number; correct: number }> = {};
    for (const q of QUIZ_QUESTIONS) {
      if (!byCategory[q.category]) byCategory[q.category] = { total: 0, correct: 0 };
      byCategory[q.category].total += 1;
      if (answers[q.id] === q.correctIndex) {
        correct += 1;
        byCategory[q.category].correct += 1;
      }
    }
    return {
      correct,
      total: QUIZ_QUESTIONS.length,
      pct: Math.round((correct / QUIZ_QUESTIONS.length) * 100),
      byCategory,
    };
  }, [answers]);

  const handleSelectOption = (optIdx: number) => {
    if (hasAnsweredCurrent) return;
    setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }));
    if (optIdx === currentQ.correctIndex) {
      soundEngine.playSuccess();
    } else {
      soundEngine.playError();
    }
  };

  const handleNext = () => {
    soundEngine.playClick();
    setShowHint(false);
    if (currentIdx < QUIZ_QUESTIONS.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      setFinished(true);
      if (scoreStats.pct >= 70) {
        soundEngine.playSuccess();
      }
    }
  };

  const handleRestart = () => {
    soundEngine.playClick();
    setAnswers({});
    setCurrentIdx(0);
    setShowHint(false);
    setFinished(false);
  };

  const handleExportQuiz = (fmt: 'csv' | 'json') => {
    soundEngine.playExport();
    const details = QUIZ_QUESTIONS.map((q) => ({
      id: q.id,
      category: translate(q.category),
      question: translate(q.question),
      selectedAnswer: answers[q.id] !== undefined ? translate(q.options[answers[q.id]]) : translate('Necompletat'),
      correctAnswer: translate(q.options[q.correctIndex]),
      correct: answers[q.id] === q.correctIndex ? translate('Da') : translate('Nu'),
    }));

    if (fmt === 'json') {
      exportToJSON('rezultate-test-interferenta.json', {
        score: `${scoreStats.correct}/${scoreStats.total}`,
        percentage: `${scoreStats.pct}%`,
        date: new Date().toISOString(),
        details,
      });
    } else {
      exportToCSV(
        'rezultate-test-interferenta.csv',
        ['Item', 'Categorie', 'Întrebare', 'Răspuns ales', 'Răspuns corect', 'Corect'].map(translate),
        details.map((d) => [d.id, d.category, d.question, d.selectedAnswer, d.correctAnswer, d.correct])
      );
    }
  };

  if (finished) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-[#DCE3DE] bg-[#F8FAF8] p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[#55665E]">Evaluare finalizată</div>
              <h3 className="text-2xl font-bold text-[#0D3B2E] mt-1">
                Scor obținut: {scoreStats.correct} / {scoreStats.total} ({scoreStats.pct}%)
              </h3>
              <p className="text-sm text-[#4A5952] mt-1">
                {scoreStats.pct >= 85
                  ? 'Excelent! Stăpânești atât noțiunile teoretice, cât și aplicațiile numerice ale interferenței luminii.'
                  : scoreStats.pct >= 60
                    ? 'Rezultat bun! Recitește observațiile pentru întrebările greșite și exersează în simulator.'
                    : 'Îți recomandăm să parcurgi din nou diagramele interactive și exemplele rezolvate înainte de a relua testul.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#0D3B2E] px-4 py-2 text-xs font-medium text-white hover:bg-[#145341]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reia testul
              </button>
              <button
                type="button"
                onClick={() => handleExportQuiz('csv')}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#DCE3DE] bg-white px-3 py-2 text-xs font-medium text-[#1F2D27] hover:border-[#0D3B2E]"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => handleExportQuiz('json')}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#DCE3DE] bg-white px-3 py-2 text-xs font-medium text-[#1F2D27] hover:border-[#0D3B2E]"
              >
                <FileJson className="w-3.5 h-3.5" />
                JSON
              </button>
            </div>
          </div>

          {/* Competence breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
            {Object.entries(scoreStats.byCategory).map(([cat, stat]) => (
              <div key={cat} className="rounded-xl border border-[#DCE3DE] bg-white p-3">
                <div className="text-[11px] text-[#55665E]">{cat}</div>
                <div className="font-mono-tabular text-base font-bold text-[#111C18] mt-0.5">
                  {stat.correct} / {stat.total}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Review list */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-[#111C18]">Recapitulare răspunsuri</h4>
          {QUIZ_QUESTIONS.map((q) => {
            const isCorrect = answers[q.id] === q.correctIndex;
            return (
              <div
                key={q.id}
                className={`rounded-xl border p-3.5 ${
                  isCorrect ? 'border-emerald-700/25 bg-emerald-50/30' : 'border-red-300 bg-red-50/30'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1 text-xs">
                    <div className="font-semibold text-[#111C18]">
                      {q.id}. {q.question}
                    </div>
                    <div className="text-[#4A5952]">
                      Răspuns corect: <span className="font-semibold text-[#0D3B2E]">{q.options[q.correctIndex]}</span>
                    </div>
                    <div className="text-[#55665E]">{q.explanation}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Quiz Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] px-3.5 py-2.5">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-semibold text-[#0D3B2E]">
            Întrebarea {currentIdx + 1} din {QUIZ_QUESTIONS.length}
          </span>
          <span className="text-[#55665E]">·</span>
          <span className="text-[#4A5952]">{currentQ.category}</span>
          <span className="text-[#55665E]">·</span>
          <span className="font-mono-tabular text-[#4A5952]">
            Răspunse: {totalAnswered}/{QUIZ_QUESTIONS.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!soundEnabled && (
            <button
              type="button"
              onClick={onEnableSound}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Activează feedback audio
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setShowCalcDrawer((v) => !v);
            }}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
              showCalcDrawer
                ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white'
                : 'border-[#DCE3DE] bg-white text-[#1F2D27] hover:border-[#0D3B2E]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            {showCalcDrawer ? 'Ascunde calculatorul' : 'Deschide calculatorul'}
          </button>
        </div>
      </div>

      {/* Progress dots */}
      <div className="flex flex-wrap gap-1.5">
        {QUIZ_QUESTIONS.map((q, idx) => {
          const ans = answers[q.id];
          const isCur = idx === currentIdx;
          const isOk = ans !== undefined && ans === q.correctIndex;
          const isErr = ans !== undefined && ans !== q.correctIndex;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCurrentIdx(idx);
                setShowHint(false);
              }}
              className={`h-8 min-w-[34px] rounded-md border px-2 font-mono-tabular text-xs font-semibold transition-colors ${
                isCur
                  ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white'
                  : isOk
                    ? 'border-emerald-600/40 bg-emerald-50 text-emerald-900'
                    : isErr
                      ? 'border-red-300 bg-red-50 text-red-800'
                      : 'border-[#DCE3DE] bg-white text-[#4A5952] hover:border-[#0D3B2E]'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Embedded Quick Calculator Drawer */}
      {showCalcDrawer && (
        <div className="rounded-xl border border-[#0D3B2E]/25 bg-[#F8FAF8] p-3.5">
          <div className="mb-2 text-xs font-semibold text-[#0D3B2E]">
            Calculator optic auxiliar (pentru itemii numerici)
          </div>
          <OpticsCalculator compact onSendToSimulator={() => {}} />
        </div>
      )}

      {/* Question Card */}
      <div className="rounded-xl border border-[#DCE3DE] bg-white p-4 sm:p-5 space-y-4">
        <div className="text-base sm:text-lg font-semibold text-[#111C18] leading-snug">
          {currentQ.id}. {currentQ.question}
        </div>

        {currentQ.hint && !hasAnsweredCurrent && (
          <div>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D3B2E] underline underline-offset-4"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {showHint ? 'Ascunde indiciul' : 'Arată indiciu de calcul'}
            </button>
            {showHint && (
              <div className="mt-2 rounded-lg border border-[#DCE3DE] bg-[#F8FAF8] px-3 py-2 text-xs text-[#3F4E47]">
                {currentQ.hint}
              </div>
            )}
          </div>
        )}

        <div className="space-y-2.5">
          {currentQ.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectOpt = idx === currentQ.correctIndex;
            let style = 'border-[#DCE3DE] bg-white text-[#111C18] hover:border-[#0D3B2E] hover:bg-[#F8FAF8]';
            if (hasAnsweredCurrent) {
              if (isCorrectOpt) {
                style = 'border-emerald-700 bg-emerald-50 text-[#0D3B2E] font-medium';
              } else if (isSelected && !isCorrectOpt) {
                style = 'border-red-400 bg-red-50 text-red-900';
              } else {
                style = 'border-[#E6ECE8] bg-[#FAFBF9] text-[#6B7A73] opacity-75';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasAnsweredCurrent}
                onClick={() => handleSelectOption(idx)}
                className={`w-full min-h-[48px] rounded-xl border px-4 py-3 text-left text-sm transition-colors flex items-center justify-between gap-3 ${style}`}
              >
                <span className="flex items-start gap-2.5">
                  <span className="font-mono-tabular font-semibold opacity-70">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span>{opt}</span>
                </span>
                {hasAnsweredCurrent && isCorrectOpt && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                {hasAnsweredCurrent && isSelected && !isCorrectOpt && (
                  <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Instant feedback panel */}
        {hasAnsweredCurrent && (
          <div
            className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              selectedOption === currentQ.correctIndex
                ? 'border-emerald-700/30 bg-emerald-50/70'
                : 'border-red-300 bg-red-50/60'
            }`}
          >
            <div className="space-y-1 text-xs sm:text-sm">
              <div
                className={`font-semibold ${
                  selectedOption === currentQ.correctIndex ? 'text-[#0D3B2E]' : 'text-red-800'
                }`}
              >
                {selectedOption === currentQ.correctIndex
                  ? 'Răspuns corect! (Feedback audio redat)'
                  : 'Răspuns incorect — verifică explicația:'}
              </div>
              <div className="text-[#2A3932]">{currentQ.explanation}</div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="min-h-[42px] rounded-lg bg-[#0D3B2E] px-4 py-2 text-xs font-medium text-white hover:bg-[#145341] shrink-0"
            >
              {currentIdx < QUIZ_QUESTIONS.length - 1 ? 'Întrebarea următoare →' : 'Vezi rezultatul final →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
