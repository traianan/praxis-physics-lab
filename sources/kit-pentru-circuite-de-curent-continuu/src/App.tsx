import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  ClipboardCheck,
  FlaskConical,
  HelpCircle,
  PenTool,
  X,
} from 'lucide-react';
import {
  CircuitComponent,
  LessonTab,
  TelemetrySample,
} from './types/circuit';
import { CIRCUIT_PRESETS } from './data/presets';
import { solveCircuit } from './utils/circuitSolver';
import { CircuitCanvas } from './components/CircuitCanvas';
import { RealtimeCharts } from './components/RealtimeCharts';
import { TheorySection } from './components/TheorySection';
import { PracticeSection } from './components/PracticeSection';
import { SolvedProblemsSection } from './components/SolvedProblemsSection';
import { EvaluationSection } from './components/EvaluationSection';
import { NotationText } from './components/NotationText';

const PRIMARY_TABS: {
  id: LessonTab;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: 'laborator', label: 'Laborator', icon: <FlaskConical className="w-4 h-4" /> },
  { id: 'teorie', label: 'Teorie', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'grafice', label: 'Grafice în timp real', icon: <Activity className="w-4 h-4" /> },
  { id: 'exercitii', label: 'Exerciții practice', icon: <ClipboardCheck className="w-4 h-4" /> },
  { id: 'probleme', label: 'Probleme rezolvate', icon: <PenTool className="w-4 h-4" /> },
  { id: 'evaluare', label: 'Evaluare', icon: <Award className="w-4 h-4" /> },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<LessonTab>('laborator');
  const [activePresetId, setActivePresetId] = useState<string>('ohm-simplu');
  const [components, setComponents] = useState<CircuitComponent[]>(
    () => CIRCUIT_PRESETS[0].components
  );
  const [history, setHistory] = useState<CircuitComponent[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>('res-1');
  const [showGuide, setShowGuide] = useState(false);

  // Real-time telemetry buffer
  const [samples, setSamples] = useState<TelemetrySample[]>([]);
  const [isRecording, setIsRecording] = useState(true);
  const timeRef = useRef(0);

  // Solve circuit automatically on every change
  const solution = useMemo(() => solveCircuit(components), [components]);

  // Keep latest values in ref for interval sampler
  const latestTelemetryRef = useRef({
    totalCurrent: 0,
    totalVoltage: 0,
    totalPower: 0,
    selectedCurrent: 0,
    selectedVoltage: 0,
    selectedPower: 0,
  });

  useEffect(() => {
    const firstSource = components.find((c) => c.type === 'source');
    const sourceV = firstSource
      ? solution.components[firstSource.id]?.voltageAbs ?? 0
      : 0;
    const selRes = selectedId ? solution.components[selectedId] : undefined;

    latestTelemetryRef.current = {
      totalCurrent: solution.shortCircuit ? 0 : solution.totalCurrent,
      totalVoltage: solution.shortCircuit ? 0 : sourceV,
      totalPower: solution.shortCircuit ? 0 : solution.totalLoadPower,
      selectedCurrent:
        selRes && !solution.shortCircuit ? selRes.currentAbs : 0,
      selectedVoltage:
        selRes && !solution.shortCircuit ? selRes.voltageAbs : 0,
      selectedPower: selRes && !solution.shortCircuit ? selRes.power : 0,
    };
  }, [components, solution, selectedId]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      timeRef.current += 0.25;
      const snap = latestTelemetryRef.current;
      setSamples((prev) => {
        const next: TelemetrySample[] = [
          ...prev,
          { t: timeRef.current, ...snap },
        ];
        return next.length > 100 ? next.slice(next.length - 100) : next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const handleUpdateComponents = useCallback(
    (next: CircuitComponent[], pushHistory = true) => {
      if (pushHistory) {
        setHistory((prev) => [...prev.slice(-20), components]);
      }
      setComponents(next);
    },
    [components]
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setComponents(previous);
      return prev.slice(0, -1);
    });
  }, []);

  const handleLoadPreset = useCallback(
    (presetId: string) => {
      const preset = CIRCUIT_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setHistory((prev) => [...prev.slice(-20), components]);
      setActivePresetId(preset.id);
      setComponents(preset.components.map((c) => ({ ...c })));
      const defaultSelect =
        preset.components.find(
          (c) => c.type === 'resistor' || c.type === 'bulb'
        )?.id ??
        preset.components[0]?.id ??
        null;
      setSelectedId(defaultSelect);
    },
    [components]
  );

  const handleOpenLabPreset = useCallback(
    (presetId: string) => {
      handleLoadPreset(presetId);
      setActiveTab('laborator');
    },
    [handleLoadPreset]
  );

  const handleClearSamples = useCallback(() => {
    timeRef.current = 0;
    setSamples([]);
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F8F5] text-[#142922]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 space-y-4">
        {/* Subtle Breadcrumb matching Praxis Science Lab */}
        <nav
          aria-label="Navigare lecție"
          className="flex items-center gap-2 text-xs text-[#4B665C]"
        >
          <span className="hover:underline cursor-default">Bibliotecă</span>
          <span aria-hidden="true">/</span>
          <span className="hover:underline cursor-default">
            Electricitate și electrocinetică
          </span>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-[#142922]">
            Kit pentru circuite de curent continuu
          </span>
        </nav>

        {/* Deep Forest Emerald Lesson Banner */}
        <header data-praxis-course-hero className="bg-[#0D4B39] text-white rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Kit pentru circuite de curent continuu
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/85 mt-0.5">
              Laborator interactiv de electrocinetică · Legile lui Ohm și
              Kirchhoff · Măsurători automate în timp real
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowGuide((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/12 hover:bg-white/20 text-white border border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            Cum folosești trusa
          </button>
        </header>

        {/* Optional Quick Guide Drawer */}
        {showGuide && (
          <div className="bg-white border border-[#C6DDD0] rounded-xl p-4 flex items-start justify-between gap-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#39544A] flex-1">
              <div>
                <div className="font-bold text-[#0E4D3A] mb-1">
                  1. Construiește din Trusa de scule
                </div>
                <p>
                  Selectează o piesă (Sursă CC, Rezistor, Bec, Întrerupător,
                  Ampermetru, Voltmetru sau Conductor) și apasă pe două puncte
                  ale rețelei pentru a o conecta.
                </p>
              </div>
              <div>
                <div className="font-bold text-[#0E4D3A] mb-1">
                  2. Măsurători și calcule automate
                </div>
                <p>
                  Ampermetrele (în serie) și voltmetrele (în paralel) calculează
                  instantaneu valorile prin analiză nodală exactă. Apasă pe
                  orice piesă pentru a-i schimba valorile R, E sau r.
                </p>
              </div>
              <div>
                <div className="font-bold text-[#0E4D3A] mb-1">
                  3. Grafice, Teorie și Misiuni
                </div>
                <p>
                  Urmărește graficele în timp real sub tablă sau în tab-ul
                  dedicat, consultă teoria (Ohm și Kirchhoff) și testează-ți
                  circuitele în Misiunile practice!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="p-1.5 rounded-lg text-[#4B665C] hover:bg-[#F3F7F4] cursor-pointer"
              aria-label="Închide ghidul"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Primary Segmented Tab Bar */}
        <div data-praxis-course-toolbar className="bg-white border border-[#D9E3DD] rounded-xl p-1.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
          <div className="flex flex-wrap items-center gap-1">
            {PRIMARY_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0E4D3A] text-white'
                      : 'text-[#1E3A32] hover:bg-[#EEF5F0]'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-3 pr-2 text-xs font-mono tabular-nums text-[#4B665C]">
            <span>
              <NotationText text="I_tot:" textEn="I_total:" />{' '}
              <strong className="text-[#0E4D3A]">
                {solution.shortCircuit
                  ? 'SCURTCIRCUIT'
                  : `${solution.totalCurrent.toFixed(2)} A`}
              </strong>
            </span>
            <span className="w-px h-4 bg-[#D9E3DD]" aria-hidden="true" />
            <span>
              <NotationText text="P_sarcină:" textEn="P_load:" />{' '}
              <strong className="text-amber-700">
                {solution.shortCircuit
                  ? '—'
                  : `${solution.totalLoadPower.toFixed(2)} W`}
              </strong>
            </span>
          </div>
        </div>

        {/* Active View Content */}
        <main>
          {activeTab === 'laborator' && (
            <div className="space-y-4">
              <CircuitCanvas
                components={components}
                solution={solution}
                selectedId={selectedId}
                onSelectComponent={setSelectedId}
                onUpdateComponents={handleUpdateComponents}
                onUndo={handleUndo}
                canUndo={history.length > 0}
                onLoadPreset={handleLoadPreset}
                activePresetId={activePresetId}
                belowDiagram={
                  <RealtimeCharts
                    components={components}
                    solution={solution}
                    selectedId={selectedId}
                    samples={samples}
                    isRecording={isRecording}
                    onToggleRecording={() => setIsRecording((r) => !r)}
                    onClearSamples={handleClearSamples}
                    compact
                  />
                }
              />
            </div>
          )}

          {activeTab === 'teorie' && (
            <TheorySection onOpenLabPreset={handleOpenLabPreset} />
          )}

          {activeTab === 'grafice' && (
            <RealtimeCharts
              components={components}
              solution={solution}
              selectedId={selectedId}
              samples={samples}
              isRecording={isRecording}
              onToggleRecording={() => setIsRecording((r) => !r)}
              onClearSamples={handleClearSamples}
              compact={false}
            />
          )}

          {activeTab === 'exercitii' && (
            <PracticeSection
              components={components}
              solution={solution}
              onOpenLabPreset={handleOpenLabPreset}
            />
          )}

          {activeTab === 'probleme' && (
            <SolvedProblemsSection onOpenLabPreset={handleOpenLabPreset} />
          )}

          {activeTab === 'evaluare' && <EvaluationSection />}
        </main>
      </div>
    </div>
  );
}
