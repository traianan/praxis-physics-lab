import { useEffect, useState } from 'react';
import {
  Waves,
  Gauge,
  Sparkles,
  GraduationCap,
  SlidersHorizontal,
  Download,
  FileSpreadsheet,
  FileJson,
} from 'lucide-react';
import { Guide } from './components/Guide';
import { AcousticWaveLab, WaveSubTab } from './components/AcousticWaveLab';
import { IntensityAndProtectionLab, IntensitySubTab } from './components/IntensityAndProtectionLab';
import {
  UltrasoundsInfrasoundsAndDataLab,
  ApplicationsSubTab,
} from './components/UltrasoundsInfrasoundsAndDataLab';
import { PracticeAndQuizLab, PracticeSubTab } from './components/PracticeAndQuizLab';
import { audioEngine } from './utils/audioEngine';
import {
  SimulationLogEntry,
  exportLogsToCSV,
  exportLogsToJSON,
} from './utils/exportData';

declare global {
  interface Window {
    PraxisSound?: { enabled: boolean; setEnabled(value: boolean, options: { userGesture: boolean }): boolean };
    PraxisCanvasResolution?: { ratio(width: number, height: number): number };
  }
}

type MainTab = 'unde' | 'intensitate' | 'aplicatii' | 'practica';

const MAIN_TABS: { id: MainTab; label: string; icon: typeof Waves }[] = [
  { id: 'unde', label: 'Unde sonore și spectru', icon: Waves },
  { id: 'intensitate', label: 'Intensitate și protecție', icon: Gauge },
  { id: 'aplicatii', label: 'Ultrasunete și date', icon: Sparkles },
  { id: 'practica', label: 'Exemple și test', icon: GraduationCap },
];

export default function App() {
  const [mainTab, setMainTab] = useState<MainTab>('unde');
  const [waveSubTab, setWaveSubTab] = useState<WaveSubTab>('oscilatii');
  const [intensitySubTab, setIntensitySubTab] = useState<IntensitySubTab>('decibeli');
  const [appsSubTab, setAppsSubTab] = useState<ApplicationsSubTab>('ultrasunete');
  const [practiceSubTab, setPracticeSubTab] = useState<PracticeSubTab>('exemple');

  const [presetPayload, setPresetPayload] = useState<Record<string, number | string> | null>(null);

  const [soundEnabled, setSoundEnabled] = useState(() => Boolean(window.PraxisSound?.enabled));
  const [darkMode, setDarkMode] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState<boolean>(false);

  const [logs, setLogs] = useState<SimulationLogEntry[]>([
    {
      id: 'init-1',
      timestamp: '00:00:00',
      experiment: 'Undă sonoră',
      summary: 'Diapazon La4 (440 Hz) în Aer (20 °C)',
      parameters: {
        Frecvență_Hz: 440,
        Mediu: 'Aer (20 °C)',
        Viteză_m_s: 343,
        Lungime_undă_m: 0.7795,
      },
    },
  ]);

  useEffect(() => {
    const sync = () => setSoundEnabled(Boolean(window.PraxisSound?.enabled));
    const pause = () => audioEngine.stopContinuous();
    const onVisibility = () => { if (document.hidden) pause(); };
    window.addEventListener('praxis-sound-change', sync);
    window.addEventListener('pagehide', pause);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('praxis-sound-change', sync);
      window.removeEventListener('pagehide', pause);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    audioEngine.setMuted(!soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.dataset.praxisTheme = darkMode ? 'dark' : 'light';
  }, [darkMode]);

  const handleLogMeasurement = (entry: Omit<SimulationLogEntry, 'id' | 'timestamp'>) => {
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 8);
    setLogs((prev) => [
      {
        ...entry,
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: timeStr,
      },
      ...prev,
    ]);
  };

  const handleGenerateSweep = () => {
    const freqs = [125, 250, 440, 500, 1000, 2000, 4000, 8000];
    const now = new Date().toTimeString().slice(0, 8);
    const sweepRows: SimulationLogEntry[] = freqs.map((f, idx) => {
      const lambda = 343 / f;
      return {
        id: `sweep-${Date.now()}-${idx}`,
        timestamp: now,
        experiment: 'Undă sonoră',
        summary: `Serie calibrare ${f} Hz în Aer`,
        parameters: {
          Frecvență_Hz: f,
          Viteză_m_s: 343,
          Lungime_undă_m: Number(lambda.toFixed(4)),
          Perioadă_ms: Number(((1 / f) * 1000).toFixed(3)),
        },
      };
    });
    setLogs((prev) => [...sweepRows, ...prev]);
  };

  const handleJumpToTab = (
    tab: MainTab,
    sub?: string,
    preset?: Record<string, number | string>
  ) => {
    if (tab !== mainTab) audioEngine.stopContinuous();
    setMainTab(tab);
    setPresetPayload(preset ? { ...preset, _ts: Date.now() } : null);
    if (tab === 'unde' && sub) setWaveSubTab(sub as WaveSubTab);
    if (tab === 'intensitate' && sub) setIntensitySubTab(sub as IntensitySubTab);
    if (tab === 'aplicatii' && sub) setAppsSubTab(sub as ApplicationsSubTab);
    if (tab === 'practica' && sub) setPracticeSubTab(sub as PracticeSubTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div id="top" data-science-owner="react">
      <main className="acoustics-main space-y-3" data-workspace-layout="native">
        {/* Main Navigation Tabs + Preferences button */}
        <div className="rounded-xl border border-[#dce3db] dark:border-[#24332b] bg-white dark:bg-[#141f1a] p-1.5 flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Module" className="acoustics-tabs flex flex-wrap items-center gap-1">
            {MAIN_TABS.map((tab) => {
              const active = mainTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleJumpToTab(tab.id)}
                  className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors ${
                    active
                      ? 'bg-[#0d3b2e] text-white dark:bg-emerald-700'
                      : 'text-[#3d4f44] dark:text-[#b2c2b8] hover:bg-[#f2f6f2] dark:hover:bg-[#1b2922]'
                  }`}
                >
                  <Icon className="w-4 h-4 hidden sm:inline" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative min-w-0">
            <button
              type="button"
              aria-expanded={prefsOpen}
              onClick={() => setPrefsOpen((o) => !o)}
              className="min-h-[40px] max-w-full px-3.5 py-1.5 rounded-lg border border-[#dce3db] dark:border-[#283930] text-xs font-semibold text-[#2d3e34] dark:text-[#d0ddd5] hover:bg-[#f2f6f2] dark:hover:bg-[#1b2922] inline-flex items-center gap-1.5 whitespace-normal"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Preferințe și export</span>
            </button>

            {prefsOpen && (
              <div className="acoustics-preferences absolute right-0 mt-2 w-64 rounded-xl border border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#141f1a] shadow-lg p-3 z-40 space-y-2">
                <div className="text-xs font-semibold text-[#5c6d63] dark:text-[#96a89e] pb-1 border-b border-[#eef2ed] dark:border-[#202d26]">
                  Export rapid date simulate
                </div>
                <button type="button" className="px-3 text-sm" aria-pressed={darkMode} onClick={() => setDarkMode(value => !value)}>
                  Temă întunecată
                </button>
                <button type="button" className="px-3 text-sm" aria-pressed={soundEnabled} onClick={() => window.PraxisSound?.setEnabled(!soundEnabled, { userGesture: true })}>
                  Sunet
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportLogsToCSV(logs);
                    setPrefsOpen(false);
                  }}
                  className="w-full min-h-[38px] px-3 rounded-lg hover:bg-[#eef5f0] dark:hover:bg-[#1b2922] text-xs font-medium flex items-center gap-2"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#0f3f31] dark:text-emerald-400" />
                  <span>Descarcă CSV ({logs.length} înregistrări)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportLogsToJSON(logs);
                    setPrefsOpen(false);
                  }}
                  className="w-full min-h-[38px] px-3 rounded-lg hover:bg-[#eef5f0] dark:hover:bg-[#1b2922] text-xs font-medium flex items-center gap-2"
                >
                  <FileJson className="w-4 h-4 text-[#0f3f31] dark:text-emerald-400" />
                  <span>Descarcă JSON ({logs.length} înregistrări)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleJumpToTab('aplicatii', 'export');
                    setPrefsOpen(false);
                  }}
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#f6f8f5] dark:bg-[#18241e] text-xs font-semibold text-[#0f3f31] dark:text-emerald-300 flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Deschide jurnalul complet</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Active Module Content */}
        {mainTab === 'unde' && (
          <AcousticWaveLab
            subTab={waveSubTab}
            onSubTabChange={setWaveSubTab}
            presetPayload={presetPayload}
            soundEnabled={soundEnabled}
            onLogMeasurement={handleLogMeasurement}
            onJumpToTab={handleJumpToTab}
          />
        )}

        {mainTab === 'intensitate' && (
          <IntensityAndProtectionLab
            subTab={intensitySubTab}
            onSubTabChange={setIntensitySubTab}
            presetPayload={presetPayload}
            soundEnabled={soundEnabled}
            onLogMeasurement={handleLogMeasurement}
            onJumpToTab={handleJumpToTab}
          />
        )}

        {mainTab === 'aplicatii' && (
          <UltrasoundsInfrasoundsAndDataLab
            subTab={appsSubTab}
            onSubTabChange={setAppsSubTab}
            presetPayload={presetPayload}
            logs={logs}
            onClearLogs={() => setLogs([])}
            onGenerateSweep={handleGenerateSweep}
          />
        )}

        {mainTab === 'practica' && (
          <PracticeAndQuizLab
            subTab={practiceSubTab}
            onSubTabChange={setPracticeSubTab}
            soundEnabled={soundEnabled}
            onOpenExampleInSimulator={handleJumpToTab}
          />
        )}
        <Guide />
      </main>

      {/* Footer matching Praxis Science Lab */}
      <footer className="hidden md:block border-t border-[#dde3dc] dark:border-[#22312a] bg-white/70 dark:bg-[#111a16]/70 mt-auto">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5c6d63] dark:text-[#96a89e]">
          <span>Elemente de acustică · Laborator interactiv de fizică</span>
          <div className="flex items-center gap-3">
            <span>Exportă datele simulate:</span>
            <button
              type="button"
              onClick={() => exportLogsToCSV(logs)}
              className="px-3 py-1.5 rounded-lg border border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] font-medium text-[#142019] dark:text-[#e9f0eb] hover:bg-[#eef5f0] inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportLogsToJSON(logs)}
              className="px-3 py-1.5 rounded-lg border border-[#dce3db] dark:border-[#283930] bg-white dark:bg-[#17221d] font-medium text-[#142019] dark:text-[#e9f0eb] hover:bg-[#eef5f0] inline-flex items-center gap-1.5"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
