import React, { useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  FlaskConical,
  Lightbulb,
  PlayCircle,
  XCircle,
} from 'lucide-react';
import { LAB_MISSIONS, NUMERIC_EXERCISES } from '../data/curriculum';
import { CircuitComponent, CircuitSolution } from '../types/circuit';
import { NotationText } from './NotationText';

interface PracticeSectionProps {
  components: CircuitComponent[];
  solution: CircuitSolution;
  onOpenLabPreset: (presetId: string) => void;
}

export const PracticeSection: React.FC<PracticeSectionProps> = ({
  components,
  solution,
  onOpenLabPreset,
}) => {
  const [subTab, setSubTab] = useState<'misiuni' | 'calcul'>('misiuni');
  const [missionFeedback, setMissionFeedback] = useState<
    Record<string, { passed: boolean; feedback: string }>
  >({});
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [numericInputs, setNumericInputs] = useState<Record<string, string>>({});
  const [numericStatus, setNumericStatus] = useState<
    Record<string, { correct: boolean; message: string }>
  >({});
  const [showSteps, setShowSteps] = useState<Record<string, boolean>>({});

  const checkMission = (missionId: string) => {
    const mission = LAB_MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;
    const result = mission.validate(components, solution);
    setMissionFeedback((prev) => ({ ...prev, [missionId]: result }));
  };

  const checkNumeric = (exId: string) => {
    const ex = NUMERIC_EXERCISES.find((e) => e.id === exId);
    if (!ex) return;
    const raw = (numericInputs[exId] ?? '').replace(',', '.').trim();
    const val = Number(raw);
    if (raw === '' || Number.isNaN(val)) {
      setNumericStatus((prev) => ({
        ...prev,
        [exId]: {
          correct: false,
          message: 'Introdu o valoare numerică validă.',
        },
      }));
      return;
    }

    const isOk = Math.abs(val - ex.expectedValue) <= ex.tolerance;
    setNumericStatus((prev) => ({
      ...prev,
      [exId]: isOk
        ? {
            correct: true,
            message: `Corect! Răspunsul este ${ex.expectedValue} ${ex.unit}.`,
          }
        : {
            correct: false,
            message: `Valoarea introdusă (${val} ${ex.unit}) diferă de rezultatul așteptat. Verifică formula sau consultă indiciul.`,
          },
    }));
  };

  const completedMissionsCount = Object.values(missionFeedback).filter(
    (m) => m.passed
  ).length;
  const completedNumericCount = Object.values(numericStatus).filter(
    (n) => n.correct
  ).length;

  return (
    <div className="bg-white border border-[#D9E3DD] rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="bg-[#F3F7F4] border border-[#DCE6E0] rounded-xl p-1.5 inline-flex gap-1">
          <button
            type="button"
            onClick={() => setSubTab('misiuni')}
            aria-pressed={subTab === 'misiuni'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'misiuni'
                ? 'bg-[#0E4D3A] text-white'
                : 'text-[#1E3A32] hover:bg-white/70'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Misiuni în Laborator ({completedMissionsCount}/{LAB_MISSIONS.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('calcul')}
            aria-pressed={subTab === 'calcul'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subTab === 'calcul'
                ? 'bg-[#0E4D3A] text-white'
                : 'text-[#1E3A32] hover:bg-white/70'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            Exerciții de calcul ({completedNumericCount}/{NUMERIC_EXERCISES.length})
          </button>
        </div>

        <span className="text-xs text-[#5A756B]">
          Verificarea misiunilor analizează direct circuitul construit de tine în
          tab-ul Laborator.
        </span>
      </div>

      {subTab === 'misiuni' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LAB_MISSIONS.map((m) => {
            const fb = missionFeedback[m.id];
            const showHint = !!revealedHints[m.id];

            return (
              <div
                key={m.id}
                className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5A756B]">
                    <span className="font-semibold text-[#0E4D3A]">
                      {m.difficulty}
                    </span>
                    {fb?.passed && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Finalizat
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-[#142922]">
                    <NotationText text={m.title} />
                  </h3>
                  <p className="text-xs text-[#39544A] leading-relaxed">
                    <NotationText text={m.goal} />
                  </p>
                </div>

                {showHint && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded-lg p-2.5 text-xs">
                    <strong>Indiciu:</strong> <NotationText text={m.hint} />
                  </div>
                )}

                {fb && (
                  <div
                    className={`rounded-lg p-2.5 text-xs flex items-start gap-2 ${
                      fb.passed
                        ? 'bg-emerald-100/80 text-emerald-950 border border-emerald-300'
                        : 'bg-rose-50 text-rose-950 border border-rose-200'
                    }`}
                  >
                    {fb.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                    )}
                    <span><NotationText text={fb.feedback} /></span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => checkMission(m.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0E4D3A] text-white hover:bg-[#0A3A2B] transition-colors cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    Verifică circuitul meu
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLabPreset(m.suggestedPresetId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-[#1E3A32] border border-[#DCE6E0] hover:bg-[#EAF2ED] cursor-pointer"
                  >
                    Deschide model în Laborator
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedHints((p) => ({ ...p, [m.id]: !p[m.id] }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5A756B] hover:text-[#142922] cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    {showHint ? 'Ascunde indiciu' : 'Indiciu'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3.5">
          {NUMERIC_EXERCISES.map((ex, idx) => {
            const st = numericStatus[ex.id];
            const showHint = !!revealedHints[ex.id];
            const stepsOpen = !!showSteps[ex.id];

            return (
              <div
                key={ex.id}
                className="bg-[#F7FAF8] border border-[#DFE8E2] rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0E4D3A]">
                    Exercițiul {idx + 1} — <NotationText text={ex.topic} />
                  </span>
                  {st?.correct && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Rezolvat
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#142922] leading-relaxed">
                  <NotationText text={ex.statement} />
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center bg-white border border-[#D4E0D9] rounded-lg overflow-hidden">
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="Răspuns..."
                      value={numericInputs[ex.id] ?? ''}
                      onChange={(e) =>
                        setNumericInputs((prev) => ({
                          ...prev,
                          [ex.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') checkNumeric(ex.id);
                      }}
                      className="w-28 px-3 py-1.5 text-xs font-mono tabular-nums focus:outline-none"
                    />
                    <span className="px-2.5 py-1.5 text-xs font-mono bg-[#F3F7F4] text-[#4B665C] border-l border-[#D4E0D9]">
                      {ex.unit}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => checkNumeric(ex.id)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0E4D3A] text-white hover:bg-[#0A3A2B] cursor-pointer"
                  >
                    Verifică
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setRevealedHints((p) => ({ ...p, [ex.id]: !p[ex.id] }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#DCE6E0] text-[#1E3A32] hover:bg-[#EAF2ED] cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" /> Indiciu
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setShowSteps((p) => ({ ...p, [ex.id]: !p[ex.id] }))
                    }
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#4B665C] hover:text-[#142922] cursor-pointer"
                  >
                    {stepsOpen ? 'Ascunde rezolvarea' : 'Arată rezolvarea'}
                  </button>
                </div>

                {showHint && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded-lg p-2.5 text-xs">
                    <strong>Indiciu:</strong> <NotationText text={ex.hint} />
                  </div>
                )}

                {st && (
                  <div
                    className={`rounded-lg p-2.5 text-xs flex items-center gap-2 ${
                      st.correct
                        ? 'bg-emerald-100/80 text-emerald-950'
                        : 'bg-rose-50 text-rose-950 border border-rose-200'
                    }`}
                  >
                    {st.correct ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
                    )}
                    <span><NotationText text={st.message} /></span>
                  </div>
                )}

                {stepsOpen && (
                  <div className="bg-white border border-[#DCE6E0] rounded-lg p-3 space-y-1 text-xs font-mono text-[#1E3A32]">
                    {ex.solutionSteps.map((step, i) => (
                      <div key={i}>• <NotationText text={step} /></div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
