import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Play,
} from 'lucide-react';
import {
  ActivityKey,
  GLOSSARY_ITEMS,
  GlossaryEntry,
  LessonTopic,
  PRACTICAL_SCENARIOS,
} from '../data/lessonContent';
import { YoungParams } from '../utils/optics';
import { soundEngine } from '../utils/audio';
import { FormulaBox, Frac } from './MathFormula';
import { InteractiveDiagram } from './InteractiveDiagrams';
import { SimulationSnapshot, WaveInterferenceSimulator } from './WaveInterferenceSimulator';
import { OpticsCalculator } from './OpticsCalculator';
import { InteractiveQuiz } from './InteractiveQuiz';

interface TopicWorkspaceProps {
  topic: LessonTopic;
  activeActivity: ActivityKey;
  onChangeActivity: (act: ActivityKey) => void;
  onNavigateTopic: (topicId: string, act?: ActivityKey) => void;
  onOpenGlossary: (entry: GlossaryEntry) => void;
  simParams: YoungParams;
  onChangeSimParams: (next: YoungParams) => void;
  soundEnabled: boolean;
  onEnableSound: () => void;
  animationSpeed: number;
  snapshots: SimulationSnapshot[];
  onAddSnapshot: (snap: SimulationSnapshot) => void;
  onClearSnapshots: () => void;
}

export const TopicWorkspace: React.FC<TopicWorkspaceProps> = ({
  topic,
  activeActivity,
  onChangeActivity,
  onNavigateTopic,
  onOpenGlossary,
  simParams,
  onChangeSimParams,
  soundEnabled,
  onEnableSound,
  animationSpeed,
  snapshots,
  onAddSnapshot,
  onClearSnapshots,
}) => {
  const [revealedSteps, setRevealedSteps] = useState<number>(3);
  const [expandedScenario, setExpandedScenario] = useState<string>(PRACTICAL_SCENARIOS[0].id);

  const renderTopicFormulaBlock = () => {
    switch (topic.id) {
      case 'coerenta':
        return (
          <FormulaBox label="Ecuațiile a două unde coerente (E₁, E₂)">
            <i>E</i>₁(<i>t</i>) = <i>E</i>₀ · sin(<i>ωt</i> −{' '}
            <Frac num="2π" den="λ₀" /> · <i>δ</i>₁) &nbsp;;&nbsp; <i>E</i>₂(<i>t</i>) = <i>E</i>₀ · sin(<i>ωt</i> −{' '}
            <Frac num="2π" den="λ₀" /> · <i>δ</i>₂)
          </FormulaBox>
        );
      case 'superpozitie':
        return (
          <FormulaBox label="Principiul superpoziției și amplitudinea rezultantă" highlight>
            <i>E</i>(<i>t</i>) = <i>E</i>₁(<i>t</i>) + <i>E</i>₂(<i>t</i>) &nbsp;⇒&nbsp; <i>A</i> = 2<i>E</i>₀ · |cos[
            <Frac num="π" den="λ₀" /> · (<i>δ</i>₂ − <i>δ</i>₁)]|
          </FormulaBox>
        );
      case 'maxime-minime':
        return (
          <FormulaBox label="Distribuția intensității luminoase" highlight>
            <i>I</i> ~ 4<i>E</i>₀² · cos²[
            <Frac num="π · δ" den="λ₀" />] &nbsp;|&nbsp; Maxim: <i>δ</i> = 2<i>k</i> · <Frac num="λ₀" den="2" />
            &nbsp;;&nbsp; Minim: <i>δ</i> = (2<i>k</i> + 1) · <Frac num="λ₀" den="2" />
          </FormulaBox>
        );
      case 'young-geometrie':
        return (
          <FormulaBox label="Poziția maximului de ordin k și interfranja i" highlight>
            <i>x</i><sub>k</sub> = <i>k</i> · <Frac num="D" den="a" /> · <i>λ</i> &nbsp;;&nbsp; <i>i</i> ={' '}
            <Frac num="λ₀ · D" den="n · a" />
          </FormulaBox>
        );
      case 'young-avansat':
        return (
          <FormulaBox label="Deplasarea franjelor produsă de o lamă (grosime e, indice n)" highlight>
            Δ<sub>k</sub> = (<i>n</i> − 1) · <i>e</i> · <Frac num="D" den="a" /> &nbsp;;&nbsp; <i>i</i>′ ={' '}
            <Frac num="i" den="n" />
          </FormulaBox>
        );
      case 'fresnel-irizatii':
        return (
          <FormulaBox label="Condiția de interferență constructivă în reflexie pe pelicule">
            <i>δ</i> = 2 · <i>d</i> · <i>n</i> · cos(<i>r</i>) + <Frac num="λ₀" den="2" /> = <i>k</i> · <i>λ</i>₀
          </FormulaBox>
        );
      case 'lama-plan-paralela':
        return (
          <FormulaBox label="Diferența de drum optic pe lama cu fețe plane și paralele" highlight>
            <i>δ</i> = 2 · <i>d</i> · <i>n</i> · cos(<i>r</i>) + <Frac num="λ₀" den="2" /> &nbsp;&nbsp;(pentru{' '}
            <i>i</i> = 0°: <i>δ</i> = 2<i>dn</i> + <Frac num="λ₀" den="2" />)
          </FormulaBox>
        );
      case 'pana-newton':
        return (
          <FormulaBox label="Pană optică și inelele lui Newton" highlight>
            Pană: <i>i</i> = <Frac num="λ₀" den="2 · α · n" /> &nbsp;&nbsp;|&nbsp;&nbsp; Newton: <i>δ</i> = <i>n</i>₁ ·{' '}
            <Frac num="r_k²" den="R" /> + <Frac num="λ₀" den="2" />
          </FormulaBox>
        );
      default:
        return null;
    }
  };

  const handleLinkClick = (link: LessonTopic['interactiveLinks'][number]) => {
    soundEngine.playClick();
    if (link.glossaryId && GLOSSARY_ITEMS[link.glossaryId]) {
      onOpenGlossary(GLOSSARY_ITEMS[link.glossaryId]);
      return;
    }
    if (link.targetTopicId) {
      onNavigateTopic(link.targetTopicId, link.targetActivity);
    }
  };

  const handleLoadPresetToSimulator = (preset?: Partial<YoungParams>) => {
    soundEngine.playCalculate();
    if (preset) {
      onChangeSimParams({ ...simParams, ...preset });
    }
    onNavigateTopic('simulator-export');
  };

  const topicFormulaBlock = renderTopicFormulaBlock();
  const activeSimulationDiagram = topic.diagramType && topic.id !== 'young-geometrie'
    ? topic.diagramType
    : null;

  const activityTabs: { id: ActivityKey; label: string }[] = [
    { id: 'teorie', label: 'Teorie și definiții' },
    { id: 'diagrama', label: 'Explorează diagrama' },
    { id: 'simulare', label: 'Simulare în timp real' },
    { id: 'exemplu', label: 'Exemplu practic' },
  ].filter((tab) => tab.id !== 'diagrama' || Boolean(topic.diagramType))
    .filter((tab) => tab.id !== 'exemplu' || Boolean(topic.example));

  return (
    <div className="rounded-2xl border border-[#DCE3DE] bg-white p-4 sm:p-6 shadow-[0_1px_4px_rgba(13,59,46,0.03)]">
      {/* Card Top Row: Topic Title + Activity Sub-tabs (matching reference screenshot) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#EEF2EF] pb-4 mb-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <BookOpen className="w-5 h-5 text-[#0D3B2E] shrink-0" />
          <h2 className="text-lg sm:text-xl font-bold text-[#111C18] tracking-tight truncate">
            {topic.title}
          </h2>
        </div>

        {topic.kind === 'lesson' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-xs font-medium text-[#55665E] whitespace-nowrap shrink-0">
              Activitate
            </span>
            <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="Activitatea lecției">
              {activityTabs.map((tab) => {
                const isActive = activeActivity === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeActivity(tab.id);
                    }}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white font-semibold shadow-sm'
                        : 'border-[#DCE3DE] bg-white text-[#3F4E47] hover:border-[#9EB0A6] hover:text-[#111C18]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Special Topic Views */}
      {topic.kind === 'simulator' && (
        <div className="space-y-4">
          <p className="text-sm text-[#3F4E47] max-w-3xl">{topic.summary}</p>
          <WaveInterferenceSimulator
            params={simParams}
            onChangeParams={onChangeSimParams}
            soundEnabled={soundEnabled}
            animationSpeed={animationSpeed}
            snapshots={snapshots}
            onAddSnapshot={onAddSnapshot}
            onClearSnapshots={onClearSnapshots}
          />
        </div>
      )}

      {topic.kind === 'calculator' && (
        <div className="space-y-4">
          <p className="text-sm text-[#3F4E47] max-w-3xl">{topic.summary}</p>
          <OpticsCalculator
            onSendToSimulator={(preset) => handleLoadPresetToSimulator(preset)}
          />
        </div>
      )}

      {topic.kind === 'quiz' && (
        <div className="space-y-4">
          <p className="text-sm text-[#3F4E47] max-w-3xl">{topic.summary}</p>
          <InteractiveQuiz soundEnabled={soundEnabled} onEnableSound={onEnableSound} />
        </div>
      )}

      {topic.kind === 'practice' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {topic.keyDefinitions.map((def) => (
              <div key={def.label} className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3.5">
                <div className="text-xs font-bold text-[#0D3B2E] mb-1">{def.label}</div>
                <p className="text-xs text-[#3F4E47] leading-relaxed">{def.text}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-[#111C18]">
              Probleme ghidate și aplicații practice
            </h3>
            {PRACTICAL_SCENARIOS.map((sc) => {
              const isOpen = expandedScenario === sc.id;
              return (
                <div key={sc.id} className="rounded-xl border border-[#DCE3DE] bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setExpandedScenario(isOpen ? '' : sc.id);
                    }}
                    className="w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#F8FAF8] transition-colors"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-xs font-semibold text-[#0D3B2E]">{sc.category}</span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="font-semibold text-[#111C18]">{sc.title}</span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#4A5952] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#4A5952] shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#EEF2EF] bg-[#FAFBF9] p-4 space-y-3 text-xs sm:text-sm">
                      <p className="text-[#2A3932] leading-relaxed">{sc.description}</p>

                      <div className="rounded-lg border border-[#DCE3DE] bg-white px-3.5 py-2 font-math font-semibold text-[#0D3B2E]">
                        {sc.formulaLabel}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="rounded-lg border border-[#DCE3DE] bg-white p-3">
                          <div className="text-xs font-semibold text-[#4A5952] mb-1.5">Date cunoscute</div>
                          <ul className="space-y-1 text-xs font-mono-tabular text-[#111C18]">
                            {sc.given.map((g) => (
                              <li key={g}>• {g}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-lg border border-[#DCE3DE] bg-white p-3">
                          <div className="text-xs font-semibold text-[#4A5952] mb-1.5">Pași de rezolvare</div>
                          <ol className="space-y-1 text-xs text-[#2A3932]">
                            {sc.solutionSteps.map((st, idx) => (
                              <li key={idx}>
                                <span className="font-semibold text-[#0D3B2E]">{idx + 1}.</span> {st}
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="text-xs font-semibold text-[#0D3B2E]">
                          Rezultat: {sc.result}
                        </div>
                        {sc.preset && (
                          <button
                            type="button"
                            onClick={() => handleLoadPresetToSimulator(sc.preset)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0D3B2E] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#145341]"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Încarcă parametrii în Simulator
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Standard Lesson Topic Views */}
      {topic.kind === 'lesson' && (
        <>
          {activeActivity === 'teorie' && (
            <div className="space-y-4">
              <p className="max-w-5xl text-sm sm:text-[15px] text-[#22302A] leading-relaxed">
                {topic.summary}
              </p>

              {topicFormulaBlock && (
                <div className="max-w-4xl">
                  {topicFormulaBlock}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {topic.keyDefinitions.map((def) => (
                  <div
                    key={def.label}
                    className="rounded-xl border border-[#E2E8E4] bg-[#F8FAF8] p-3.5"
                  >
                    <div className="text-xs font-bold text-[#0D3B2E] mb-1">{def.label}</div>
                    <p className="text-xs sm:text-sm text-[#32423A] leading-relaxed">
                      {def.text}
                    </p>
                  </div>
                ))}
              </div>

              {topic.interactiveLinks.length > 0 && (
                <div className="pt-1">
                  <div className="text-[11px] font-semibold text-[#55665E] mb-2">
                    Linkuri interactive și concepte asociate
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {topic.interactiveLinks.map((lnk) => (
                      <button
                        key={lnk.label}
                        type="button"
                        onClick={() => handleLinkClick(lnk)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCE3DE] bg-white px-2.5 py-1 text-xs font-medium text-[#0D3B2E] hover:border-[#0D3B2E] hover:bg-emerald-50/40 transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {lnk.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeActivity === 'diagrama' && topic.diagramType && (
            <div className="space-y-4">
              <p className="rounded-lg border border-[#DCE3DE] bg-[#F8FAF8] px-3.5 py-2.5 text-sm leading-relaxed text-[#3F4E47]">
                Explorează reprezentarea: activează controalele diagramei și urmărește cum se schimbă desenul optic și rezultatele. Definițiile și formulele sunt în „Teorie și definiții”.
              </p>
              <InteractiveDiagram
                type={topic.diagramType}
                onQuickAction={(action) =>
                  onNavigateTopic(action === 'simulator' ? 'simulator-export' : 'calculator')
                }
              />
              {topic.figureObservations.length > 0 && (
                <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-3.5 space-y-1.5">
                  <div className="text-xs font-bold text-[#0D3B2E]">Observații cheie</div>
                  {topic.figureObservations.map((obs, idx) => (
                    <p key={idx} className="text-xs sm:text-sm text-[#2A3932]">
                      • {obs}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeActivity === 'simulare' && (
            <div className="space-y-3">
              {activeSimulationDiagram ? (
                <>
                  <p className="text-xs sm:text-sm text-[#3F4E47]">
                    Simulare interactivă pentru <strong>{topic.title}</strong>. Modifică parametrii și urmărește efectul asupra dispozitivului și franjelor.
                  </p>
                  <InteractiveDiagram type={activeSimulationDiagram} />
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm text-[#3F4E47]">
                      Simulare cu dispozitivul Young. Trage sonda P pe ecran pentru a observa modificarea intensității I(x) în timp real.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigateTopic('simulator-export')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D3B2E] hover:underline"
                    >
                      Deschide modulul complet cu jurnal &amp; export →
                    </button>
                  </div>
                  <WaveInterferenceSimulator
                    compact
                    params={simParams}
                    onChangeParams={onChangeSimParams}
                    soundEnabled={soundEnabled}
                    animationSpeed={animationSpeed}
                    snapshots={snapshots}
                    onAddSnapshot={onAddSnapshot}
                    onClearSnapshots={onClearSnapshots}
                  />
                </>
              )}
            </div>
          )}

          {activeActivity === 'exemplu' && topic.example && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#DCE3DE] bg-[#F8FAF8] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#0D3B2E]">{topic.example.title}</h3>
                  {topic.example.simulatorPreset && (
                    <button
                      type="button"
                      onClick={() => handleLoadPresetToSimulator(topic.example?.simulatorPreset)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0D3B2E] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#145341]"
                    >
                      Testează în Simulator
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-sm text-[#22302A] leading-relaxed">{topic.example.scenario}</p>

                <div className="rounded-lg border border-[#DCE3DE] bg-white p-3">
                  <div className="text-xs font-semibold text-[#55665E] mb-1">Datele problemei</div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono-tabular text-xs text-[#111C18]">
                    {topic.example.given.map((g) => (
                      <span key={g}>• {g}</span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#55665E]">Rezolvare pas cu pas</span>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedSteps((s) =>
                          s >= topic.example!.steps.length ? 1 : s + 1
                        )
                      }
                      className="text-xs font-medium text-[#0D3B2E] underline underline-offset-4"
                    >
                      {revealedSteps >= topic.example.steps.length
                        ? 'Reia pas cu pas'
                        : 'Afișează următorul pas'}
                    </button>
                  </div>

                  {topic.example.steps.slice(0, revealedSteps).map((step, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-[#DCE3DE] bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#0D3B2E]">{step.label}</div>
                        <div className="text-xs sm:text-sm text-[#2A3932] mt-0.5">{step.detail}</div>
                      </div>
                      <div className="font-mono-tabular text-xs font-semibold text-[#111C18] bg-[#F4F7F5] border border-[#DCE3DE] rounded-md px-2.5 py-1.5 shrink-0">
                        {step.result}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-emerald-700/30 bg-emerald-50/70 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#0D3B2E]">
                  Concluzie: {topic.example.finalAnswer}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
