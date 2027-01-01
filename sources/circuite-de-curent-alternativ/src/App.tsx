import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, Sun, X } from 'lucide-react';
import { ExperimentTab } from './components/ExperimentTab';
import { Header } from './components/Header';
import { ProblemsTab } from './components/ProblemsTab';
import { QuizTab } from './components/QuizTab';
import { TheoryTab } from './components/TheoryTab';
import { ToastContainer, ToastItem, ToastVariant } from './components/ToastContainer';
import { DEFAULT_SIMULATION_PARAMS, QUIZ_QUESTIONS } from './data/lessonData';
import {
  Language,
  MainTab,
  RecordedMeasurement,
  SimulationParams,
} from './types/circuit';
import { computeCircuitMetrics, formatCurrent, formatOhm } from './utils/physics';
import { soundEngine } from './utils/sound';

type QuizAnswersState = Record<
  string,
  { isCorrect: boolean; selectedIdx?: number; numericInput?: string }
>;

// Keep time across tabs. Only the mounted experiment needs a render per tick.
function createSimulationClock() {
  let seconds = 0;
  const listeners = new Set<() => void>();
  return {
    read: () => seconds,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set(value: number) {
      if (seconds === value) return;
      seconds = value;
      listeners.forEach(listener => listener());
    },
  };
}

export default function App() {
  const [lang, setLang] = useState<Language>('ro');
  const [activeTab, setActiveTab] = useState<MainTab>('experiment');
  const [params, setParams] = useState<SimulationParams>(DEFAULT_SIMULATION_PARAMS);

  useEffect(() => {
    const syncLanguage = () => setLang(window.PraxisI18n?.language === 'en' ? 'en' : 'ro');
    syncLanguage();
    window.addEventListener('praxis-language-change', syncLanguage);
    return () => window.removeEventListener('praxis-language-change', syncLanguage);
  }, []);

  // Simulation loop state
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(() => {
    try {
      const saved = parseFloat(localStorage.getItem('praxis_ac_playback_speed') || '');
      if (!Number.isNaN(saved) && saved >= 0.1 && saved <= 2) {
        return Number(saved.toFixed(2));
      }
    } catch {
      // ignore storage errors
    }
    return 1;
  });
  const [clock] = useState(createSimulationClock);

  // Accessibility & UI Preferences
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => Boolean(window.PraxisSound?.enabled));
  const [acAudioProbe, setAcAudioProbe] = useState<boolean>(false);
  const [boardMode, setBoardMode] = useState<boolean>(false);
  useEffect(() => {
    const syncSound = (event?: Event) => {
      const eventEnabled = (event as CustomEvent<{ enabled?: boolean }> | undefined)?.detail?.enabled;
      setSoundEnabled(typeof eventEnabled === 'boolean' ? eventEnabled : Boolean(window.PraxisSound?.enabled));
    };
    syncSound();
    window.addEventListener('praxis-sound-change', syncSound);
    return () => window.removeEventListener('praxis-sound-change', syncSound);
  }, []);
  useEffect(() => {
    const syncKitFrame = () => {
      const frame = document.querySelector<HTMLIFrameElement>('[data-ac-kit-frame]');
      const sharedBoardMode = document.documentElement.dataset.praxisWhiteboard === 'true';
      frame?.contentWindow?.postMessage({ type: 'praxis-kit-state', lang, boardMode: boardMode || sharedBoardMode, soundEnabled }, location.origin);
    };
    syncKitFrame();
    const observer = new MutationObserver(syncKitFrame);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-praxis-whiteboard'] });
    const handleKitLanguage = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.data?.type !== 'praxis-kit-language') return;
      const next = event.data.lang === 'en' ? 'en' : 'ro';
      setLang(next);
      void window.PraxisI18n?.setLanguage(next);
    };
    window.addEventListener('message', handleKitLanguage);
    return () => {
      observer.disconnect();
      window.removeEventListener('message', handleKitLanguage);
    };
  }, [lang, boardMode, soundEnabled]);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('praxis_ac_dark_mode') === 'true';
    } catch {
      return false;
    }
  });
  const [largeText, setLargeText] = useState<boolean>(false);
  const [headerCollapsed, setHeaderCollapsed] = useState<boolean>(false);
  const [labPrefsOpen, setLabPrefsOpen] = useState<boolean>(false);
  const [showFooterModal, setShowFooterModal] = useState<'about' | 'terms' | null>(null);

  // Lab measurements & Quiz state with localStorage persistence
  const [measurements, setMeasurements] = useState<RecordedMeasurement[]>(() => {
    try {
      const saved = localStorage.getItem('praxis_ac_measurements');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [experimentNotes, setExperimentNotes] = useState<string>(() => {
    try {
      return localStorage.getItem('praxis_ac_experiment_notes') || '';
    } catch {
      return '';
    }
  });

  const [quizAnswers, setQuizAnswers] = useState<QuizAnswersState>(() => {
    try {
      const saved = localStorage.getItem('praxis_ac_quiz');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const metrics = useMemo(() => computeCircuitMetrics(params), [params]);

  // Toast notifications state & helpers
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<Record<string, number>>({});
  const lastResonanceToastAtRef = useRef<number>(0);

  const dismissToast = useCallback((id: string) => {
    if (toastTimersRef.current[id]) {
      window.clearTimeout(toastTimersRef.current[id]);
      delete toastTimersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (variant: ToastVariant, title: string, description?: string, durationMs = 3800) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => {
        // Deduplicate rapid resonance updates into the latest single resonance toast
        const base =
          variant === 'resonance'
            ? prev.filter((t) => t.variant !== 'resonance')
            : prev;
        return [...base, { id, variant, title, description }].slice(-3);
      });
      toastTimersRef.current[id] = window.setTimeout(() => {
        dismissToast(id);
      }, durationMs);
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      Object.values(timers).forEach((tId) => window.clearTimeout(tId));
    };
  }, []);

  // Detect reaching resonance frequency (ν ≈ ν₀) in RLC circuits
  const isRlcTopology =
    params.topology === 'rlc-series' || params.topology === 'rlc-parallel';
  const isAtResonance =
    isRlcTopology &&
    !params.isOpenCircuit &&
    (metrics.regime === 'resonance' ||
      Math.abs(params.frequencyHz - metrics.resonanceFreqHz) <=
        Math.max(0.6, metrics.resonanceFreqHz * 0.01));

  const wasAtResonanceRef = useRef<boolean>(isAtResonance);

  useEffect(() => {
    const enteredResonance = isAtResonance && !wasAtResonanceRef.current;
    wasAtResonanceRef.current = isAtResonance;

    if (enteredResonance && activeTab === 'experiment') {
      const now = Date.now();
      if (now - lastResonanceToastAtRef.current > 600) {
        lastResonanceToastAtRef.current = now;
        soundEngine.playResonanceLock();
        pushToast(
          'resonance',
          lang === 'ro'
            ? `Rezonanță atinsă la ν₀ ≈ ${metrics.resonanceFreqHz.toFixed(1)} Hz`
            : `Resonance reached at ν₀ ≈ ${metrics.resonanceFreqHz.toFixed(1)} Hz`,
          lang === 'ro'
            ? `XL = XC | φ = ${metrics.phaseDeg.toFixed(1)}° | I = ${formatCurrent(
                metrics.currentRms
              )}`
            : `XL = XC | φ = ${metrics.phaseDeg.toFixed(1)}° | I = ${formatCurrent(
                metrics.currentRms
              )}`,
          4200
        );
      }
    }
  }, [
    isAtResonance,
    activeTab,
    lang,
    metrics.resonanceFreqHz,
    metrics.phaseDeg,
    metrics.currentRms,
    pushToast,
  ]);

  // Persist measurements, notes and quiz answers
  useEffect(() => {
    try {
      localStorage.setItem('praxis_ac_measurements', JSON.stringify(measurements));
    } catch {
      // ignore storage quota errors
    }
  }, [measurements]);

  useEffect(() => {
    try {
      localStorage.setItem('praxis_ac_experiment_notes', experimentNotes);
    } catch {
      // ignore storage quota errors
    }
  }, [experimentNotes]);

  useEffect(() => {
    try {
      localStorage.setItem('praxis_ac_quiz', JSON.stringify(quizAnswers));
    } catch {
      // ignore
    }
  }, [quizAnswers]);

  // Sync Dark Mode with <html class="dark"> and localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('praxis_ac_dark_mode', String(darkMode));
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('praxis_ac_playback_speed', String(playbackSpeed));
    } catch {
      // ignore
    }
  }, [playbackSpeed]);

  // Sync sound engine enabled state
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    if (!soundEnabled && acAudioProbe) {
      setAcAudioProbe(false);
    }
  }, [soundEnabled, acAudioProbe]);

  // Real-time AC audio probe (responds to resonance peak & frequency)
  useEffect(() => {
    const shouldPlay =
      soundEnabled &&
      acAudioProbe &&
      isRunning &&
      !params.isOpenCircuit &&
      activeTab === 'experiment';
    const maxPossibleI = params.voltageRms / Math.max(1, params.resistanceOhm);
    const relAmp = Math.min(1, metrics.currentRms / Math.max(0.01, maxPossibleI));
    soundEngine.updateAcProbe(shouldPlay, params.frequencyHz, relAmp);

    return () => {
      if (!shouldPlay) {
        soundEngine.stopAcProbe();
      }
    };
  }, [
    soundEnabled,
    acAudioProbe,
    isRunning,
    params.isOpenCircuit,
    params.frequencyHz,
    params.voltageRms,
    params.resistanceOhm,
    metrics.currentRms,
    activeTab,
  ]);

  // Animation loop via requestAnimationFrame
  const lastTsRef = useRef<number | null>(null);
  useEffect(() => {
    if (!isRunning) {
      lastTsRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (ts: number) => {
      if (lastTsRef.current !== null) {
        const dtReal = Math.min(0.05, (ts - lastTsRef.current) / 1000);
        // Slow-motion factor so 50 Hz cycles (20 ms period) are clearly visible to students
        const visualScale = 0.006 * playbackSpeed;
        clock.set(clock.read() + dtReal * visualScale);
      }
      lastTsRef.current = ts;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, playbackSpeed, clock]);

  const handleStep = () => {
    setIsRunning(false);
    const periodSec = 1 / Math.max(0.1, params.frequencyHz);
    clock.set(clock.read() + periodSec / 12);
  };

  const handleReset = () => {
    setIsRunning(false);
    clock.set(0);
    setParams(DEFAULT_SIMULATION_PARAMS);
  };

  const handleRecordMeasurement = () => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('ro-RO', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const zExp =
      metrics.currentRms > 0 ? params.voltageRms / metrics.currentRms : Infinity;
    const entry: RecordedMeasurement = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: timeStr,
      topology: params.topology,
      rOhm: params.resistanceOhm,
      lMh: params.inductanceMh,
      cUf: params.capacitanceUf,
      freqHz: params.frequencyHz,
      uV: params.voltageRms,
      xlOhm: metrics.xl,
      xcOhm: metrics.xc,
      zCalcOhm: metrics.impedance,
      iMa: metrics.currentRms * 1000,
      zExpOhm: zExp,
      phaseDeg: metrics.phaseDeg,
      powerW: metrics.activePowerW,
      cosPhi: metrics.powerFactor,
    };
    setMeasurements((prev) => [entry, ...prev].slice(0, 25));
    pushToast(
      'measurement',
      lang === 'ro'
        ? `Măsurătoare înregistrată (#${Math.min(25, measurements.length + 1)})`
        : `Measurement recorded (#${Math.min(25, measurements.length + 1)})`,
      `ν = ${params.frequencyHz} Hz | I = ${formatCurrent(metrics.currentRms)} | Z = ${formatOhm(
        metrics.impedance
      )}`
    );
  };

  const handleLaunchPreset = (preset: SimulationParams) => {
    soundEngine.playClick();
    setParams(preset);
    setIsRunning(true);
    setActiveTab('experiment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#F4F6F4] dark:bg-[#0D1412] text-[#14201C] dark:text-[#E8EFEA] transition-colors ${
        boardMode ? 'board-mode' : ''
      } ${largeText ? 'text-[17px]' : ''}`}
    >
      <Header
        lang={lang}
        onChangeLang={(language) => {
          setLang(language);
          void window.PraxisI18n?.setLanguage(language);
        }}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((v) => !v)}
        boardMode={boardMode}
        onToggleBoardMode={() => setBoardMode((v) => !v)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((v) => !v)}
        largeText={largeText}
        onToggleLargeText={() => setLargeText((v) => !v)}
        headerCollapsed={headerCollapsed}
        onToggleHeaderCollapsed={() => setHeaderCollapsed((v) => !v)}
        onOpenLabPrefs={() => setLabPrefsOpen(true)}
        quizCompletedCount={Object.keys(quizAnswers).length}
        quizTotalCount={QUIZ_QUESTIONS.length}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'experiment' && (
              <ExperimentTab
                params={params}
                metrics={metrics}
                clock={clock}
                isRunning={isRunning}
                playbackSpeed={playbackSpeed}
                acAudioProbe={acAudioProbe}
                soundEnabled={soundEnabled}
                lang={lang}
                boardMode={boardMode}
                measurements={measurements}
                experimentNotes={experimentNotes}
                onChangeParams={setParams}
                onToggleRun={() => setIsRunning((r) => !r)}
                onStep={handleStep}
                onReset={handleReset}
                onChangeSpeed={setPlaybackSpeed}
                onToggleAcProbe={setAcAudioProbe}
                onRecordMeasurement={handleRecordMeasurement}
                onClearMeasurements={() => setMeasurements([])}
                onChangeExperimentNotes={setExperimentNotes}
              />
            )}

            {activeTab === 'theory' && (
              <TheoryTab
                lang={lang}
                onLaunchPreset={handleLaunchPreset}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'problems' && (
              <ProblemsTab lang={lang} onLaunchPreset={handleLaunchPreset} />
            )}

            {activeTab === 'quiz' && (
              <QuizTab
                lang={lang}
                soundEnabled={soundEnabled}
                answers={quizAnswers}
                onSubmitAnswer={(qId, payload) =>
                  setQuizAnswers((prev) => ({ ...prev, [qId]: payload }))
                }
                onResetQuiz={() => setQuizAnswers({})}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'designer' && (
              <section className="overflow-hidden rounded-xl border border-[#DCE3DF] bg-white shadow-sm">
                <iframe
                  data-ac-kit-frame
                  title={lang === 'ro' ? 'Proiectant interactiv de circuite AC' : 'Interactive AC circuit designer'}
                  src="./kit/index.html"
                  onLoad={(event) => event.currentTarget.contentWindow?.postMessage({ type: 'praxis-kit-state', lang, boardMode, soundEnabled }, location.origin)}
                  className="block h-[min(1500px,calc(100vh-150px))] min-h-[900px] w-full border-0 max-sm:min-h-[1100px]"
                  allow="fullscreen"
                />
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Clean Praxis Footer */}
      <footer className="mt-8 border-t border-[#E2E8E5] dark:border-[#22312B] bg-[#F4F6F4] dark:bg-[#0D1412] py-5 px-4">
        <div className="max-w-[1380px] mx-auto flex flex-wrap items-center justify-center gap-5 text-xs text-[#5A6C65] dark:text-[#98ABA3]">
          <button
            type="button"
            onClick={() => setShowFooterModal('about')}
            className="hover:text-[#115E4B] dark:hover:text-[#34D399] underline underline-offset-4 cursor-pointer"
          >
            {lang === 'ro' ? 'Despre lecție' : 'About'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('theory')}
            className="hover:text-[#115E4B] dark:hover:text-[#34D399] underline underline-offset-4 cursor-pointer"
          >
            {lang === 'ro' ? 'Formule și teorie' : 'Formulas & Theory'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('problems')}
            className="hover:text-[#115E4B] dark:hover:text-[#34D399] underline underline-offset-4 cursor-pointer"
          >
            {lang === 'ro' ? 'Calculator echivalent' : 'Equivalent Calculator'}
          </button>
          <button
            type="button"
            onClick={() => setShowFooterModal('terms')}
            className="hover:text-[#115E4B] dark:hover:text-[#34D399] underline underline-offset-4 cursor-pointer"
          >
            {lang === 'ro' ? 'Bibliografie manual' : 'Textbook Reference'}
          </button>
        </div>
      </footer>

      {/* Lab Preferences Modal */}
      {labPrefsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setLabPrefsOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] max-w-md w-full p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EAEEEC] dark:border-[#24342F]">
              <h2 className="font-display font-bold text-lg text-[#14201C] dark:text-[#E8EFEA]">
                {lang === 'ro' ? 'Setări simulare' : 'Simulation settings'}
              </h2>
              <button
                type="button"
                onClick={() => setLabPrefsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28] text-[#5A6C65] dark:text-[#98ABA3] cursor-pointer"
                aria-label="Închide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              {/* Dark Mode Toggle */}
              <label className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] cursor-pointer">
                <div className="flex items-center gap-2.5">
                  {darkMode ? (
                    <Moon className="w-4 h-4 text-[#34D399]" />
                  ) : (
                    <Sun className="w-4 h-4 text-[#B45309]" />
                  )}
                  <div>
                    <span className="font-medium text-[#14201C] dark:text-[#E8EFEA] block">
                      {lang === 'ro' ? 'Mod întunecat (Dark Mode)' : 'Dark Mode'}
                    </span>
                    <span className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                      {lang === 'ro'
                        ? 'Reduce oboseala ochilor în utilizare prelungită.'
                        : 'Reduces eye strain during extended sessions.'}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={darkMode}
                  onChange={(e) => {
                    soundEngine.playClick();
                    setDarkMode(e.target.checked);
                  }}
                  className="w-5 h-5 accent-[#115E4B]"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] cursor-pointer">
                <span className="font-medium text-[#14201C] dark:text-[#E8EFEA]">
                  {lang === 'ro' ? 'Sunet și feedback audio test' : 'Sound & quiz audio feedback'}
                </span>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  className="w-5 h-5 accent-[#115E4B]"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] cursor-pointer">
                <span className="font-medium text-[#14201C] dark:text-[#E8EFEA]">
                  {lang === 'ro' ? 'Mod tablă (contrast și linii groase)' : 'Board mode'}
                </span>
                <input
                  type="checkbox"
                  checked={boardMode}
                  onChange={(e) => setBoardMode(e.target.checked)}
                  className="w-5 h-5 accent-[#115E4B]"
                />
              </label>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleReset();
                    setIsRunning(true);
                    setLabPrefsOpen(false);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[#D4DDD8] dark:border-[#2D4039] text-xs font-semibold text-[#23322D] dark:text-[#D1DDD7] hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28] cursor-pointer"
                >
                  {lang === 'ro' ? 'Restabilește parametrii manualului' : 'Restore textbook defaults'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuizAnswers({});
                    setMeasurements([]);
                    setExperimentNotes('');
                    setLabPrefsOpen(false);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  {lang === 'ro' ? 'Resetează progresul salvat' : 'Clear saved progress'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Info Modal */}
      {showFooterModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowFooterModal(null)}
        >
          <div
            className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] max-w-md w-full p-6 shadow-xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EAEEEC] dark:border-[#24342F]">
              <h3 className="font-display font-bold text-base text-[#14201C] dark:text-[#E8EFEA]">
                {showFooterModal === 'about'
                  ? 'Circuite de curent alternativ'
                  : 'Bibliografie — Fizică Clasa a XI-a'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFooterModal(null)}
                className="p-1 rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28] text-[#5A6C65] dark:text-[#98ABA3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#3C4E47] dark:text-[#BDCEC7] leading-relaxed">
              {showFooterModal === 'about'
                ? 'Lecție interactivă creată pentru explorarea circuitelor RLC în curent alternativ, cu vizualizare grafică în timp real, diagrame fazoriale, calculator de rezistență/impedanță echivalentă, test de verificare cu feedback audio și export CSV/JSON.'
                : 'Conținut adaptat după manualul de Fizică pentru clasa a XI-a (Mihaela Garabet, Constantin Mantea), Capitolul 2.1: Circuitul RLC în curent alternativ (pag. 58–70).'}
            </p>
          </div>
        </div>
      )}
      {/* Global Toast Notifications */}
      <ToastContainer toasts={toasts} lang={lang} onDismiss={dismissToast} />
    </div>
  );
}
