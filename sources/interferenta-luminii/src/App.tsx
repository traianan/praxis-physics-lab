import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  FileJson,
  HelpCircle,
  LayoutGrid,
  Monitor,
  Play,
  Sliders,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ActivityKey,
  GlossaryEntry,
  LESSON_SECTIONS,
  LESSON_TOPICS,
} from './data/lessonContent';
import { exportToCSV, exportToJSON, YoungParams } from './utils/optics';
import { soundEngine } from './utils/audio';
import { SimulationSnapshot } from './components/WaveInterferenceSimulator';
import { TopicWorkspace } from './components/TopicWorkspace';
import {
  GlossaryModal,
  GuideModal,
  LabPreferences,
  LessonOutlineModal,
  PreferencesModal,
} from './components/LabModals';

export default function App() {
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  const [activeTopicId, setActiveTopicId] = useState<string>(LESSON_TOPICS[0].id);
  const [activeActivity, setActiveActivity] = useState<ActivityKey>('teorie');

  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [soundVolume, setSoundVolume] = useState<number>(0.35);

  const [prefs, setPrefs] = useState<LabPreferences>({
    textScale: 'normal',
    highContrast: false,
    animationSpeed: 1.0,
    boardMode: false,
  });

  const [simParams, setSimParams] = useState<YoungParams>({
    wavelengthNm: 550,
    slitDistanceMm: 0.6,
    screenDistanceM: 1.2,
    mediumIndex: 1.0,
    hasPlate: false,
    plateThicknessUm: 1.2,
    plateIndex: 1.5,
    whiteLight: false,
  });

  const [snapshots, setSnapshots] = useState<SimulationSnapshot[]>([]);

  // Modal states
  const [openModal, setOpenModal] = useState<'prefs' | 'guide' | 'outline' | null>(null);
  const [glossaryEntry, setGlossaryEntry] = useState<GlossaryEntry | null>(null);

  const activeTopic = useMemo(
    () => LESSON_TOPICS.find((t) => t.id === activeTopicId) || LESSON_TOPICS[0],
    [activeTopicId]
  );

  const sectionTopics = useMemo(
    () => LESSON_TOPICS.filter((t) => t.sectionId === activeTopic.sectionId),
    [activeTopic.sectionId]
  );

  const currentIdx = LESSON_TOPICS.findIndex((t) => t.id === activeTopic.id);

  const handleSelectTopic = (topicId: string, act?: ActivityKey) => {
    soundEngine.playClick();
    const target = LESSON_TOPICS.find((t) => t.id === topicId);
    if (!target) return;
    setActiveTopicId(target.id);
    if (act) {
      setActiveActivity(act);
    } else if ((activeActivity === 'exemplu' && !target.example) || (activeActivity === 'diagrama' && !target.diagramType)) {
      setActiveActivity('teorie');
    }
    if (target.simulatorPreset && target.kind === 'lesson') {
      setSimParams((prev) => ({ ...prev, ...target.simulatorPreset }));
    }
  };

  const handleSelectSection = (sectionId: string) => {
    soundEngine.playClick();
    const first = LESSON_TOPICS.find((t) => t.sectionId === sectionId);
    if (first) {
      handleSelectTopic(first.id, 'teorie');
    }
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
    if (next) {
      soundEngine.playClick();
    }
  };

  const handleVolumeChange = (v: number) => {
    setSoundVolume(v);
    soundEngine.setVolume(v);
  };

  const handleQuickExport = (fmt: 'csv' | 'json') => {
    soundEngine.playExport();
    if (fmt === 'json') {
      exportToJSON('interferenta-luminii-laborator.json', {
        lectie: 'Interferența luminii',
        temaCurenta: activeTopic.title,
        parametriSimulare: simParams,
        masuratori: snapshots,
      });
    } else {
      exportToCSV(
        'interferenta-luminii-parametri.csv',
        ['Parametru', 'Valoare'],
        [
          ['Lecție', 'Interferența luminii'],
          ['Lungime de undă (nm)', simParams.whiteLight ? 'Lumină albă' : simParams.wavelengthNm],
          ['Distanță fante a (mm)', simParams.slitDistanceMm],
          ['Distanță ecran D (m)', simParams.screenDistanceM],
          ['Indice mediu n', simParams.mediumIndex],
          ['Lamă activă', simParams.hasPlate ? 'Da' : 'Nu'],
          ['Număr măsurători salvate', snapshots.length],
        ]
      );
    }
  };

  const showTopChrome = !headerCollapsed && !prefs.boardMode;

  return (
    <div
      data-praxis-interference-workspace
      className={`min-h-screen flex flex-col bg-[#F6F8F6] text-[#111C18] ${
        prefs.textScale === 'large' ? 'text-[17px]' : ''
      } ${prefs.boardMode ? 'board-mode-active' : ''}`}
    >
      {/* Top Utility Bar matching reference screenshot */}
      <header className="bg-white border-b border-[#E3E8E4]">
        <div className="mx-auto max-w-[1320px] px-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            {/* Brand + Collapse Header Toggle */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D3B2E] text-white font-display font-bold text-base">
                  p.
                </div>
                <div className="leading-none">
                  <div className="font-display text-sm font-bold tracking-tight text-[#0D3B2E]">
                    praxis
                  </div>
                  <div className="text-[9px] font-semibold tracking-[0.14em] text-[#55665E]">
                    SCIENCE LAB
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setHeaderCollapsed((c) => !c);
                }}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#DCE3DE] bg-white px-2.5 py-1 text-xs font-medium text-[#3F4E47] hover:border-[#0D3B2E] whitespace-nowrap"
              >
                {showTopChrome ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    Ascunde antetul
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    Afișează antetul
                  </>
                )}
              </button>
            </div>

            {/* Right Utility Controls */}
            {showTopChrome && (
              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setOpenModal('prefs');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DCE3DE] bg-white px-2.5 py-1 text-xs font-medium text-[#2A3932] hover:border-[#0D3B2E] whitespace-nowrap shrink-0"
                >
                  <Type className="w-3.5 h-3.5 text-[#55665E]" />
                  Text / afișare
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setOpenModal('outline');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#2A3932] hover:bg-[#F4F7F5] whitespace-nowrap shrink-0"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-[#55665E]" />
                  Toate temele
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setOpenModal('guide');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#2A3932] hover:bg-[#F4F7F5] whitespace-nowrap shrink-0"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-[#55665E]" />
                  Cum folosești laboratorul
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPrefs((p) => ({ ...p, boardMode: !p.boardMode }));
                  }}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                    prefs.boardMode
                      ? 'border-[#0D3B2E] bg-[#0D3B2E] text-white'
                      : 'border-[#DCE3DE] bg-white text-[#2A3932] hover:border-[#0D3B2E]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  Mod tablă
                </button>

                <button
                  type="button"
                  onClick={handleToggleSound}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                    soundEnabled
                      ? 'border-emerald-700/40 bg-emerald-50 text-[#0D3B2E]'
                      : 'border-[#DCE3DE] bg-white text-[#55665E]'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  {soundEnabled ? 'Sunet activ' : 'Sunet inactiv'}
                </button>
              </div>
            )}

            {/* Minimal restore control when Board Mode is active */}
            {prefs.boardMode && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPrefs((p) => ({ ...p, boardMode: false }));
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0D3B2E] px-3 py-1 text-xs font-medium text-white"
              >
                Ieși din Mod tablă
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-[1220px] flex-1 px-3 sm:px-6 py-4 space-y-4">
        {/* Breadcrumb */}
        {showTopChrome && (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A5952]"
          >
            <button
              type="button"
              onClick={() => setOpenModal('outline')}
              className="hover:text-[#0D3B2E] underline underline-offset-2"
            >
              Bibliotecă
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => handleSelectTopic('coerenta', 'teorie')}
              className="hover:text-[#0D3B2E] underline underline-offset-2"
            >
              Optică ondulatorie
            </button>
            <span>/</span>
            <span className="font-medium text-[#111C18]">Interferența luminii</span>
          </nav>
        )}

        {/* Deep Forest Green Lesson Banner */}
        <section className="rounded-2xl bg-[#0D3B2E] px-5 py-4 sm:px-6 sm:py-5 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-white">
              Interferența luminii
            </h1>
            <span className="text-xs sm:text-sm text-emerald-100/80">
              Laborator interactiv de optică ondulatorie
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setOpenModal('prefs');
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#0D3B2E] hover:bg-emerald-50 transition-colors self-start sm:self-center shrink-0"
          >
            <Play className="w-3 h-3 fill-current" />
            Preferințe laborator
          </button>
        </section>

        {/* Section & Topic Tabs Bar (exact pattern from screenshot) */}
        <section className="flex flex-col items-stretch gap-2" aria-label="Navigarea lecției">
          <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <div className="flex min-w-0 max-w-full gap-1.5 overflow-x-auto no-scrollbar py-1 sm:flex-wrap sm:overflow-visible" role="tablist" aria-label="Secțiunile lecției" aria-orientation="horizontal">
              {LESSON_SECTIONS.map((section, index) => {
                const selected = activeTopic.sectionId === section.id;
                return (
                  <button
                    key={section.id}
                    id={"lesson-section-tab-" + section.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls="lesson-topic-tabs"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => handleSelectSection(section.id)}
                    onKeyDown={(event) => {
                      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                      event.preventDefault();
                      const step = event.key === 'ArrowRight' ? 1 : -1;
                      const next = (index + step + LESSON_SECTIONS.length) % LESSON_SECTIONS.length;
                      handleSelectSection(LESSON_SECTIONS[next].id);
                      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
                    }}
                    className={selected ? "min-h-[44px] shrink-0 rounded-lg border border-[#0D3B2E] bg-[#0D3B2E] px-3 py-2 text-sm font-medium text-white" : "min-h-[44px] shrink-0 rounded-lg border border-[#DCE3DE] bg-white px-3 py-2 text-sm font-medium text-[#2A3932]"}
                  >
                    {section.title}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Temă horizontal tabs */}
          <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <div id="lesson-topic-tabs" className="flex min-w-0 items-center gap-1.5 overflow-x-auto no-scrollbar py-1 sm:flex-wrap sm:overflow-visible" role="tablist" aria-label="Temele secțiunii curente" aria-orientation="horizontal">
              {sectionTopics.map((topic, index) => {
                const isActive = topic.id === activeTopic.id;
                return (
                  <button
                    key={topic.id}
                    id={"lesson-topic-tab-" + topic.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls="lesson-active-topic"
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => handleSelectTopic(topic.id)}
                    onKeyDown={(event) => {
                      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                      event.preventDefault();
                      const step = event.key === 'ArrowRight' ? 1 : -1;
                      const next = (index + step + sectionTopics.length) % sectionTopics.length;
                      handleSelectTopic(sectionTopics[next].id);
                      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
                    }}
                    className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#0D3B2E] text-white font-semibold ring-2 ring-[#0D3B2E] ring-offset-2 ring-offset-[#F6F8F6]'
                        : 'border border-[#DCE3DE] bg-white text-[#2A3932] hover:border-[#0D3B2E] hover:text-[#0D3B2E]'
                    }`}
                  >
                    {topic.shortTitle}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Main Workspace Card with subtle smooth transition */}
        <AnimatePresence mode="wait">
          <motion.div
            id="lesson-active-topic"
            role="tabpanel"
            aria-labelledby={"lesson-topic-tab-" + activeTopic.id}
            tabIndex={0}
            key={`${activeTopic.id}-${activeActivity}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <TopicWorkspace
              topic={activeTopic}
              activeActivity={activeActivity}
              onChangeActivity={setActiveActivity}
              onNavigateTopic={handleSelectTopic}
              onOpenGlossary={(entry) => setGlossaryEntry(entry)}
              simParams={simParams}
              onChangeSimParams={setSimParams}
              soundEnabled={soundEnabled}
              onEnableSound={() => {
                setSoundEnabled(true);
                soundEngine.setEnabled(true);
                soundEngine.playClick();
              }}
              animationSpeed={prefs.animationSpeed}
              snapshots={snapshots}
              onAddSnapshot={(snap) => setSnapshots((prev) => [snap, ...prev])}
              onClearSnapshots={() => setSnapshots([])}
            />
          </motion.div>
        </AnimatePresence>

        {/* Bottom Sequential Navigation */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={currentIdx <= 0}
            onClick={() => {
              if (currentIdx > 0) handleSelectTopic(LESSON_TOPICS[currentIdx - 1].id);
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DCE3DE] bg-white px-3.5 py-2 text-xs font-medium text-[#1F2D27] hover:border-[#0D3B2E] disabled:opacity-45 disabled:pointer-events-none"
          >
            <ChevronLeft className="w-4 h-4" />
            Tema anterioară
          </button>

          <button
            type="button"
            onClick={() => setOpenModal('outline')}
            className="font-mono-tabular text-xs font-medium text-[#55665E] hover:text-[#0D3B2E] px-2 py-1"
            title="Vezi toate temele"
          >
            {activeTopic.index} / {LESSON_TOPICS.length}
          </button>

          <button
            type="button"
            disabled={currentIdx >= LESSON_TOPICS.length - 1}
            onClick={() => {
              if (currentIdx < LESSON_TOPICS.length - 1) {
                handleSelectTopic(LESSON_TOPICS[currentIdx + 1].id);
              }
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DCE3DE] bg-white px-3.5 py-2 text-xs font-medium text-[#1F2D27] hover:border-[#0D3B2E] disabled:opacity-45 disabled:pointer-events-none"
          >
            Tema următoare
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </main>

      {/* Clean Footer matching reference aesthetic */}
      <footer className="mt-4 border-t border-[#E6ECE8] bg-white/60 py-4 px-4">
        <div className="mx-auto max-w-[1220px] flex flex-col items-center gap-2 text-center">
          <div className="text-[11px] text-[#55665E]">
            Lecție interactivă, simulări în timp real, calculator optic și evaluare audio · Optimizată pentru desktop, tabletă și mobil
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#3F4E47]">
            <button
              type="button"
              onClick={() => handleQuickExport('csv')}
              className="inline-flex items-center gap-1 hover:text-[#0D3B2E] underline underline-offset-4"
            >
              <Download className="w-3 h-3" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => handleQuickExport('json')}
              className="inline-flex items-center gap-1 hover:text-[#0D3B2E] underline underline-offset-4"
            >
              <FileJson className="w-3 h-3" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => setOpenModal('outline')}
              className="inline-flex items-center gap-1 hover:text-[#0D3B2E] underline underline-offset-4"
            >
              <BookOpen className="w-3 h-3" />
              Cuprins lecție
            </button>
            <button
              type="button"
              onClick={() => setOpenModal('prefs')}
              className="inline-flex items-center gap-1 hover:text-[#0D3B2E] underline underline-offset-4"
            >
              <Sliders className="w-3 h-3" />
              Preferințe
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {openModal === 'prefs' && (
        <PreferencesModal
          prefs={prefs}
          soundEnabled={soundEnabled}
          soundVolume={soundVolume}
          onUpdatePrefs={setPrefs}
          onToggleSound={handleToggleSound}
          onChangeVolume={handleVolumeChange}
          onClose={() => setOpenModal(null)}
        />
      )}
      {openModal === 'guide' && <GuideModal onClose={() => setOpenModal(null)} />}
      {openModal === 'outline' && (
        <LessonOutlineModal
          activeTopicId={activeTopic.id}
          onSelectTopic={(id) => handleSelectTopic(id)}
          onClose={() => setOpenModal(null)}
        />
      )}
      {glossaryEntry && (
        <GlossaryModal
          entry={glossaryEntry}
          onJumpTopic={(id) => handleSelectTopic(id, 'teorie')}
          onClose={() => setGlossaryEntry(null)}
        />
      )}
    </div>
  );
}
