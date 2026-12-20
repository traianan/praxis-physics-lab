import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCw,
  SunMedium,
  Clock,
  FileCheck2,
  Award,
  Sigma,
  FileText,
  SlidersHorizontal,
  Play,
  Pause,
  RotateCcw,
  Minus,
  Plus,
  Orbit,
  Compass,
  MoveHorizontal,
  Globe,
  X,
  ChevronRight,
} from 'lucide-react';
import {
  LabPreferences,
  MainTabId,
  SidebarSubTabId,
  ViewPlaneId,
} from './types/lesson';
import {
  KEY_DATES,
  computeAstronomy,
  formatDegMin,
  formatHoursToHM,
} from './utils/astronomy';
import { soundEngine } from './utils/soundEngine';
import { RELATED_LESSONS } from './data/lessonContent';
import { ActiveModalType, TopBar } from './components/TopBar';
import { LeftSidebar } from './components/LeftSidebar';
import { OrbitCanvas } from './components/OrbitCanvas';
import { InsolationSimulator } from './components/InsolationSimulator';
import { DayLengthExplorer } from './components/DayLengthExplorer';
import { SolvedProblemsTab } from './components/SolvedProblemsTab';
import { QuizTab } from './components/QuizTab';
import { GuideFormulasTab } from './components/GuideFormulasTab';
import { PrintableSheetModal } from './components/PrintableSheetModal';
import { lessonDate, t, translateSubsolarLabel, translateTree, useLessonLanguage } from './i18n';

const DEFAULT_PREFERENCES: LabPreferences = {
  soundEnabled: false,
  ambientSound: true,
  uiSounds: true,
  showLabels: true,
  showSolarRays: true,
  showEquatorAndTropics: true,
  showAxialTiltGuide: true,
  exaggerateOrbitEccentricity: false,
  largeText: false,
  whiteboardMode: false,
};

export function App() {
  const language = useLessonLanguage();
  const relatedLessons = translateTree(RELATED_LESSONS, language);
  const [activeTab, setActiveTab] = useState<MainTabId>('revolutia');
  const [sidebarSubTab, setSidebarSubTab] = useState<SidebarSubTabId>('teorie');
  const [viewPlane, setViewPlane] = useState<ViewPlaneId>('oblique3d');

  // Default to June 21 (Day 172) so students immediately see dramatic summer solstice tilt!
  const [dayOfYear, setDayOfYear] = useState<number>(172);
  const [latitudeDeg, setLatitudeDeg] = useState<number>(45); // Romania 45°N
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simSpeedDaysPerSec, setSimSpeedDaysPerSec] = useState<number>(18);

  const [headerHidden, setHeaderHidden] = useState<boolean>(false);
  const [showPrefsBar, setShowPrefsBar] = useState<boolean>(false);
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);

  const [preferences, setPreferences] = useState<LabPreferences>(() => {
    try {
      const saved = localStorage.getItem('seasons_lab_prefs_v1');
      if (saved) return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_PREFERENCES;
  });

  useEffect(() => {
    try {
      localStorage.setItem('seasons_lab_prefs_v1', JSON.stringify(preferences));
    } catch {
      // ignore
    }
  }, [preferences]);

  useEffect(() => {
    type PraxisSoundApi = { enabled: boolean; setEnabled: (value: boolean, options?: { persist?: boolean; userGesture?: boolean }) => void };
    const praxisSound = (window as Window & { PraxisSound?: PraxisSoundApi }).PraxisSound;
    const syncSound = () => {
      const enabled = praxisSound?.enabled ?? false;
      setPreferences((current) => current.soundEnabled === enabled ? current : { ...current, soundEnabled: enabled });
    };
    const stopAmbientWhenHidden = () => { if (document.hidden) soundEngine.stopAmbient(); };
    syncSound();
    window.addEventListener('praxis-sound-change', syncSound);
    document.addEventListener('visibilitychange', stopAmbientWhenHidden);
    window.addEventListener('pagehide', stopAmbientWhenHidden);
    return () => {
      window.removeEventListener('praxis-sound-change', syncSound);
      document.removeEventListener('visibilitychange', stopAmbientWhenHidden);
      window.removeEventListener('pagehide', stopAmbientWhenHidden);
      soundEngine.stopAmbient();
    };
  }, []);

  const snapshot = useMemo(
    () => computeAstronomy(dayOfYear, latitudeDeg),
    [dayOfYear, latitudeDeg]
  );

  // Track last triggered astronomical milestone chime during playback
  const lastMilestoneRef = useRef<string | null>(null);

  // Orbital animation loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setDayOfYear((prev) => {
        let next = prev + simSpeedDaysPerSec * dt;
        if (next > 365) next -= 365;
        if (next < 1) next += 365;
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, simSpeedDaysPerSec]);

  // Ambient space sound management
  useEffect(() => {
    const shouldPlayAmbient =
      preferences.soundEnabled && preferences.ambientSound && isPlaying;
    soundEngine.setAmbient(shouldPlayAmbient, snapshot.solarDeclinationDeg);
  }, [preferences.soundEnabled, preferences.ambientSound, isPlaying, snapshot.solarDeclinationDeg]);

  // Milestone chime when crossing key dates during animation
  useEffect(() => {
    if (!preferences.soundEnabled || !preferences.uiSounds || !isPlaying) return;
    const ev = snapshot.astronomicalEvent;
    if (ev && ev !== lastMilestoneRef.current) {
      lastMilestoneRef.current = ev;
      if (ev.includes('vară')) soundEngine.playSeasonChime('solstice_summer', true);
      else if (ev.includes('iarnă')) soundEngine.playSeasonChime('solstice_winter', true);
      else if (ev.includes('Echinocțiul')) soundEngine.playSeasonChime('equinox', true);
      else soundEngine.playSeasonChime('apsis', true);
    } else if (!ev) {
      lastMilestoneRef.current = null;
    }
  }, [snapshot.astronomicalEvent, preferences.soundEnabled, preferences.uiSounds, isPlaying]);

  const playUiClick = () => {
    soundEngine.playClick(preferences.soundEnabled && preferences.uiSounds);
  };

  const handleToggleSound = () => {
    const next = !preferences.soundEnabled;
    (window as Window & { PraxisSound?: { setEnabled: (value: boolean, options?: { persist?: boolean; userGesture?: boolean }) => void } }).PraxisSound?.setEnabled(next, { persist: false, userGesture: true });
    if (next) {
      soundEngine.unlock();
      soundEngine.playActivationChime(true);
    } else {
      soundEngine.stopAmbient();
    }
    setPreferences((p) => ({ ...p, soundEnabled: next }));
  };

  const handleSelectDay = (day: number) => {
    setDayOfYear(day);
    if (preferences.soundEnabled && preferences.uiSounds) {
      if (day === 172) soundEngine.playSeasonChime('solstice_summer', true);
      else if (day === 355) soundEngine.playSeasonChime('solstice_winter', true);
      else if (day === 79 || day === 265) soundEngine.playSeasonChime('equinox', true);
      else soundEngine.playSeasonChime('apsis', true);
    }
  };

  const mainTabs: Array<{
    id: MainTabId;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'revolutia', label: t('Revoluția și anotimpurile', language), icon: <RotateCw className="w-4 h-4" /> },
    { id: 'insolatia', label: t('Unghiul de incidență', language), icon: <SunMedium className="w-4 h-4" /> },
    { id: 'durata-zilei', label: t('Solstiții și durata zilei', language), icon: <Clock className="w-4 h-4" /> },
    { id: 'probleme', label: t('Probleme rezolvate', language), icon: <FileCheck2 className="w-4 h-4" /> },
    { id: 'test', label: t('Test final', language), icon: <Award className="w-4 h-4" /> },
    { id: 'ghid', label: t('Ghid și formule', language), icon: <Sigma className="w-4 h-4" /> },
  ];

  const planeTabs: Array<{
    id: ViewPlaneId;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'oblique3d', label: t('Vedere oblică 3D', language), icon: <Orbit className="w-3.5 h-3.5" /> },
    { id: 'topdown', label: t('Plan ecliptic (de sus)', language), icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'sideview', label: t('Plan lateral (axă 23°26′)', language), icon: <MoveHorizontal className="w-3.5 h-3.5" /> },
    { id: 'earthrays', label: t('Plan terestru (raze solare)', language), icon: <Globe className="w-3.5 h-3.5" /> },
  ];

  const isSidebarTab =
    activeTab === 'revolutia' ||
    activeTab === 'insolatia' ||
    activeTab === 'durata-zilei';

  return (
    <div
      id="top"
      data-no-i18n
      className={`min-h-screen bg-[#F8F7F2] text-[#172621] ${
        preferences.whiteboardMode ? 'text-[106%]' : ''
      }`}
    >
      {/* Top Utility Navigation */}
      <TopBar
        headerHidden={headerHidden}
        onToggleHeader={() => {
          playUiClick();
          setHeaderHidden((v) => !v);
        }}
        preferences={preferences}
        onToggleSound={handleToggleSound}
        onToggleWhiteboard={() => {
          playUiClick();
          setPreferences((p) => ({ ...p, whiteboardMode: !p.whiteboardMode }));
        }}
        onToggleLargeText={() => {
          playUiClick();
          setPreferences((p) => ({ ...p, largeText: !p.largeText }));
        }}
        onOpenModal={(m) => {
          playUiClick();
          if (m === 'preferences') {
            setShowPrefsBar((v) => !v);
          } else {
            setActiveModal(m);
          }
        }}
      />

      <main
        className={`mx-auto px-4 md:px-6 pb-12 transition-all ${
          preferences.whiteboardMode ? 'max-w-[1560px]' : 'max-w-[1440px]'
        }`}
      >
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="no-print py-3 flex items-center gap-2 text-xs text-[#4D6159]"
        >
          <button
            type="button"
            onClick={() => setActiveModal('library')}
            className="underline hover:text-[#0F4C3A] cursor-pointer"
          >
            Bibliotecă
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => setActiveModal('lessons')}
            className="underline hover:text-[#0F4C3A] cursor-pointer"
          >
            Mișcare și Astronomie
          </button>
          <span>/</span>
          <span className="font-semibold text-[#10241D]">{t('Formarea anotimpurilor', language)}</span>
        </nav>

        {/* Dark Forest-Teal Hero Banner (collapsible via Ascunde antetul) */}
        {!headerHidden && (
          <section className="rounded-xl bg-[#0F4C3A] text-white px-6 py-4 md:py-5 flex flex-wrap items-center justify-between gap-4 shadow-sm mb-3">
            <div>
              <h1 className="text-2xl md:text-[28px] font-bold tracking-tight leading-tight">
                Formarea anotimpurilor
              </h1>
              <p className="text-xs md:text-sm text-emerald-100/90 mt-1">
                {t('Mișcarea de revoluție, înclinarea axei N–S (23°26′), solstiții, echinocții și variația insolației', language)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 max-w-full text-xs font-mono bg-white/10 border border-white/15 rounded-lg px-3 py-1.5">
              <span className="text-emerald-200">{t('Data simulată:', language)}</span>
              <span className="font-bold text-amber-300">{lessonDate(snapshot.dateLabel, language)}</span>
              <span className="text-white/40">|</span>
              <span>{t(snapshot.seasonNorth, language)} (N)</span>
            </div>
          </section>
        )}

        {/* Quick Preferințe laborator Toggle Row */}
        <div className="no-print flex justify-end mb-2.5">
          <button
            type="button"
            onClick={() => {
              playUiClick();
              setShowPrefsBar((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE1DA] bg-white hover:bg-[#F3F5F2] text-xs font-medium text-[#2A3F36] cursor-pointer"
          >
            <ChevronRight
              className={`w-3.5 h-3.5 transition-transform ${showPrefsBar ? 'rotate-90' : ''}`}
            />
              {t('Preferințe laborator', language)}
          </button>
        </div>

        {/* Expandable Lab Preferences Drawer */}
        {showPrefsBar && (
          <div className="no-print mb-4 bg-white border border-[#DCE1DA] rounded-xl p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            {[
              { key: 'showLabels', label: 'Etichete pe simulare' },
              { key: 'showSolarRays', label: 'Raze solare animate' },
              { key: 'showEquatorAndTropics', label: t('Ecuator și Tropice', language) },
              { key: 'showAxialTiltGuide', label: t('Ghid axă 23°26′', language) },
              { key: 'exaggerateOrbitEccentricity', label: t('Excentricitate accentuată', language) },
              { key: 'ambientSound', label: t('Ambient spațial la redare', language) },
            ].map((item) => {
              const k = item.key as keyof LabPreferences;
              const checked = Boolean(preferences[k]);
              return (
                <label
                  key={item.key}
                  className="flex items-center gap-2 p-2 rounded-lg bg-[#FAF9F5] border border-[#E6EAE3] cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      playUiClick();
                      setPreferences((p) => ({ ...p, [k]: !p[k] }));
                    }}
                    className="accent-[#0F4C3A] w-4 h-4 rounded"
                  />
                  <span className="font-medium text-[#172621]">{item.label}</span>
                </label>
              );
            })}
          </div>
        )}

        {/* Main Horizontal Module Navigation Tabs + Action Buttons */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E3E7E1] mb-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {mainTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setActiveTab(tab.id);
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-[13px] font-medium transition-colors whitespace-normal min-w-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0F4C3A] text-white shadow-xs'
                      : 'bg-white border border-[#DCE1DA] text-[#2A3F36] hover:bg-[#F1F4F0]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
            <button
              type="button"
              onClick={() => {
                playUiClick();
                setShowPrintModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#DCE1DA] text-xs font-medium text-[#2A3F36] hover:bg-[#F1F4F0] whitespace-normal min-w-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              {t('Fișă PDF', language)}
            </button>
            <button
              type="button"
              onClick={() => {
                playUiClick();
                setShowPrefsBar((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#DCE1DA] text-xs font-medium text-[#2A3F36] hover:bg-[#F1F4F0] whitespace-normal min-w-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t('Preferințe', language)}
            </button>
          </div>
        </div>

        {/* Workspace Layout */}
        {isSidebarTab ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Theory & Data Sidebar */}
            <div className="lg:col-span-4 xl:col-span-3">
              <LeftSidebar
                activeSubTab={sidebarSubTab}
                onChangeSubTab={(sub) => {
                  playUiClick();
                  setSidebarSubTab(sub);
                }}
                largeText={preferences.largeText}
              />
            </div>

            {/* Right Interactive Stage */}
            <div className="lg:col-span-8 xl:col-span-9 space-y-4">
              {activeTab === 'revolutia' && (
                <>
                  {/* Stage Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold text-[#10241D]">
                        {t('Mișcarea de revoluție și înclinarea axei', language)}
                      </h2>
                      <p className="text-sm text-[#4D6159]">
                        {t('Pământul orbitează Soarele în sens antiorar, păstrând axa polilor înclinată la 23°26′', language)}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#0F4C3A] bg-[#EAF3EE] px-3 py-1 rounded-full">
                      {t('Modul 1 din 3', language)}
                    </span>
                  </div>

                  {/* 4 Live KPI Summary Cards (matching reference layout) */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
                      <div className="text-xs text-[#556961]">{t('Data și poziția orbitală', language)}</div>
                      <div className="text-xl font-bold text-[#10241D] mt-1">
                        {lessonDate(snapshot.dateLabel, language)}
                      </div>
                      <div className="text-[11px] text-[#A6451A] mt-0.5 truncate">
                        {snapshot.astronomicalEvent
                          ? t(snapshot.astronomicalEvent, language)
                          : `${t(snapshot.seasonNorth, language)} (N) · ${t(snapshot.seasonSouth, language)} (S)`}
                      </div>
                    </div>

                    <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
                      <div className="text-xs text-[#556961]">{t('Declinația solară (δ)', language)}</div>
                      <div className="text-xl font-bold text-[#10241D] font-mono tabular-nums mt-1">
                        {formatDegMin(snapshot.solarDeclinationDeg, true)}
                      </div>
                      <div className="text-[11px] text-[#0F4C3A] mt-0.5 truncate">
                        {language === 'en' ? 'Zenith:' : 'Zenit:'} {translateSubsolarLabel(snapshot.subsolarLabel, language)}
                      </div>
                    </div>

                    <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
                      <div className="text-xs text-[#556961]">{t('Distanța și viteza orbitală', language)}</div>
                      <div className="text-xl font-bold text-[#10241D] font-mono tabular-nums mt-1">
                        {snapshot.distanceMillionKm.toFixed(1)} {language === 'en' ? 'million km' : 'mil. km'}
                      </div>
                      <div className="text-[11px] text-[#556961] font-mono mt-0.5">
                        v = {snapshot.orbitalSpeedKmS.toFixed(2)} km/s
                      </div>
                    </div>

                    <div className="bg-[#F6F7F4] border border-[#E2E6E0] rounded-xl p-3.5">
                      <div className="text-xs text-[#556961]">
                        {t('La 45° N (România)', language).replace('45° N', `${Math.abs(latitudeDeg).toFixed(0)}° ${latitudeDeg >= 0 ? 'N' : 'S'}`)}
                      </div>
                      <div className="text-xl font-bold text-[#10241D] font-mono tabular-nums mt-1">
                        {formatDegMin(snapshot.solarAltitudeDeg)}
                      </div>
                      <div className="text-[11px] text-[#A6451A] font-mono mt-0.5">
                        {t('Ziua:', language)} {formatHoursToHM(snapshot.dayLengthHours)}
                      </div>
                    </div>
                  </div>

                  {/* Multi-Plane Switcher Tabs (4 viewing planes!) */}
                  <div className="praxis-season-view-tabs flex flex-wrap items-center gap-1.5" role="group" aria-label={t('Planuri de vizualizare', language)}>
                    {planeTabs.map((pt) => {
                      const active = viewPlane === pt.id;
                      return (
                        <button
                          key={pt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            playUiClick();
                            setViewPlane(pt.id);
                          }}
                          className={`praxis-season-view-tab inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#0F4C3A] text-white'
                              : 'bg-white border border-[#DCE1DA] text-[#2A3F36] hover:bg-[#F1F4F0]'
                          }`}
                        >
                          {pt.icon}
                          <span>{pt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dark Multi-Plane Interactive Canvas */}
                  <OrbitCanvas
                    snapshot={snapshot}
                    viewPlane={viewPlane}
                    latitudeDeg={latitudeDeg}
                    isPlaying={isPlaying}
                    preferences={preferences}
                    onSelectDay={handleSelectDay}
                    onLatitudeChange={setLatitudeDeg}
                  />
                </>
              )}

              {activeTab === 'insolatia' && (
                <InsolationSimulator
                  snapshot={snapshot}
                  latitudeDeg={latitudeDeg}
                  onLatitudeChange={setLatitudeDeg}
                  onSelectDay={handleSelectDay}
                />
              )}

              {activeTab === 'durata-zilei' && (
                <DayLengthExplorer
                  snapshot={snapshot}
                  latitudeDeg={latitudeDeg}
                  onLatitudeChange={setLatitudeDeg}
                  onSelectDay={handleSelectDay}
                />
              )}

              {/* Shared Playback & Time Controls Strip (matching bottom dark-frame controls in reference screenshot) */}
              <div className="bg-[#081226] text-white rounded-xl border border-[#17253F] p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {/* Play / Pause / Reset */}
                  <div className="md:col-span-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playUiClick();
                        setIsPlaying((p) => !p);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-[#10241D] text-xs font-bold hover:bg-emerald-50 transition-colors cursor-pointer"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          {t('Pauză', language)}
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          {t('Pornește', language)}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playUiClick();
                        setIsPlaying(false);
                        setDayOfYear(172);
                        setLatitudeDeg(45);
                      }}
                      title={t('Resetează la Solstițiul de vară (21 iunie)', language)}
                      className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Speed slider */}
                  <div className="md:col-span-4 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">{t('Viteza simulării', language)}</span>
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {simSpeedDaysPerSec} {language === 'en' ? 'days / s' : 'zile / s'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playUiClick();
                          setSimSpeedDaysPerSec((s) => Math.max(2, s - 4));
                        }}
                        className="w-7 h-7 rounded-md bg-white text-[#10241D] flex items-center justify-center font-bold hover:bg-slate-100 cursor-pointer shrink-0"
                        aria-label={t('Scade viteza', language)}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        id="simulation-speed"
                        name="simulation-speed"
                        type="range"
                        aria-label={t('Viteza simulării, zile pe secundă', language)}
                        min={2}
                        max={60}
                        step={2}
                        value={simSpeedDaysPerSec}
                        onChange={(e) => setSimSpeedDaysPerSec(Number(e.target.value))}
                        className="w-full lab-slider bg-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          playUiClick();
                          setSimSpeedDaysPerSec((s) => Math.min(60, s + 4));
                        }}
                        className="w-7 h-7 rounded-md bg-white text-[#10241D] flex items-center justify-center font-bold hover:bg-slate-100 cursor-pointer shrink-0"
                        aria-label={t('Crește viteza', language)}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Day of year slider */}
                  <div className="md:col-span-5 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">{t('Data în an (Ziua {n} / 365)', language).replace('{n}', String(Math.round(dayOfYear)))}</span>
                      <span className="font-mono font-semibold text-amber-300 tabular-nums">
                        {lessonDate(snapshot.dateLabel, language)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playUiClick();
                          setDayOfYear((d) => (d <= 1 ? 365 : d - 1));
                        }}
                        className="w-7 h-7 rounded-md bg-white text-[#10241D] flex items-center justify-center font-bold hover:bg-slate-100 cursor-pointer shrink-0"
                        aria-label={t('Ziua anterioară', language)}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        id="day-of-year"
                        name="day-of-year"
                        type="range"
                        aria-label={t('Data simulată, ziua anului', language)}
                        min={1}
                        max={365}
                        step={1}
                        value={Math.round(dayOfYear)}
                        onChange={(e) => setDayOfYear(Number(e.target.value))}
                        className="w-full lab-slider bg-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          playUiClick();
                          setDayOfYear((d) => (d >= 365 ? 1 : d + 1));
                        }}
                        className="w-7 h-7 rounded-md bg-white text-[#10241D] flex items-center justify-center font-bold hover:bg-slate-100 cursor-pointer shrink-0"
                        aria-label={t('Ziua următoare', language)}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick Jump Astronomical Dates (matching reference screenshot bottom date pills) */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  {KEY_DATES.map((kd) => {
                    const isNear = Math.abs(snapshot.dayOfYear - kd.day) <= 1.5;
                    return (
                      <button
                        key={kd.id}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          handleSelectDay(kd.day);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isNear
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white text-[#10241D] hover:bg-emerald-50'
                        }`}
                      >
                        {lessonDate(kd.label, language)} · {t(kd.title, language)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {activeTab === 'probleme' && (
              <SolvedProblemsTab onInteractSound={playUiClick} />
            )}
            {activeTab === 'test' && (
              <QuizTab
                onInteractSound={playUiClick}
                onQuizAnswerSound={(correct) =>
                  soundEngine.playQuizFeedback(
                    correct,
                    preferences.soundEnabled && preferences.uiSounds
                  )
                }
              />
            )}
            {activeTab === 'ghid' && <GuideFormulasTab />}
          </div>
        )}
      </main>

      {/* Printable Sheet Modal (Fișă PDF) */}
      <PrintableSheetModal
        open={showPrintModal}
        onClose={() => setShowPrintModal(false)}
      />

      {/* Utility Modals for Top Bar Buttons */}
      {activeModal && (
        <div className="no-print fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE1DA] rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-bold text-[#10241D]">
                {activeModal === 'display' && t('Setări text și afișare', language)}
                {activeModal === 'library' && t('Bibliotecă · Mișcare și Astronomie', language)}
                {activeModal === 'lessons' && t('Toate lecțiile modulului', language)}
                {activeModal === 'guide' && t('Cum folosești laboratorul', language)}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg border border-[#DCE1DA] text-[#4D6159] hover:bg-[#F3F5F2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === 'display' && (
              <div className="space-y-3 text-sm">
                <label className="flex items-center justify-between p-3 rounded-lg border border-[#E2E6E0] bg-[#FAF9F5] cursor-pointer">
                  <span>{t('Text mărit în secțiunile de teorie', language)}</span>
                  <input
                    type="checkbox"
                    checked={preferences.largeText}
                    onChange={() =>
                      setPreferences((p) => ({ ...p, largeText: !p.largeText }))
                    }
                    className="accent-[#0F4C3A] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-lg border border-[#E2E6E0] bg-[#FAF9F5] cursor-pointer">
                  <span>{t('Mod tablă interactivă (ecran lărgit)', language)}</span>
                  <input
                    type="checkbox"
                    checked={preferences.whiteboardMode}
                    onChange={() =>
                      setPreferences((p) => ({
                        ...p,
                        whiteboardMode: !p.whiteboardMode,
                      }))
                    }
                    className="accent-[#0F4C3A] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-lg border border-[#E2E6E0] bg-[#FAF9F5] cursor-pointer">
                  <span>{t('Exagerează excentricitatea orbitei (didactic)', language)}</span>
                  <input
                    type="checkbox"
                    checked={preferences.exaggerateOrbitEccentricity}
                    onChange={() =>
                      setPreferences((p) => ({
                        ...p,
                        exaggerateOrbitEccentricity: !p.exaggerateOrbitEccentricity,
                      }))
                    }
                    className="accent-[#0F4C3A] w-4 h-4"
                  />
                </label>
              </div>
            )}

            {(activeModal === 'library' || activeModal === 'lessons') && (
              <div className="space-y-2.5">
                {relatedLessons.map((l) => {
                  const isCurrent = l.title.includes(language === 'en' ? 'How seasons form' : 'Formarea anotimpurilor');
                  return (
                    <div
                      key={l.title}
                      className={`p-3.5 rounded-xl border ${
                        isCurrent
                          ? 'bg-[#EAF3EE] border-[#9EC7B5]'
                          : 'bg-[#FAF9F5] border-[#E2E6E0]'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-[#0F4C3A]">
                        {l.category}
                      </div>
                      <div className="text-sm font-bold text-[#10241D] mt-0.5">
                        {l.title}
                      </div>
                      <div className="text-xs text-[#4D6159] mt-1">{l.summary}</div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeModal === 'guide' && (
              <ol className="space-y-2.5 text-sm text-[#1F352D] list-decimal pl-5">
                <li>
                  {language === 'en' ? 'Explore the four visualization views in the main tab: Oblique 3D (drag to rotate), Ecliptic top view, Side view (23°26′ axis), and Earth view.' : <>Explorează cele <strong>4 planuri de vizualizare</strong> din tabul principal: Vedere oblică 3D (rotește cu mouse-ul), Plan ecliptic de sus, Plan lateral (axă 23°26′) și Plan terestru.</>}
                </li>
                <li>
                  {language === 'en' ? 'Select an astronomical date (March 20, June 21, September 22, December 21, perihelion, or aphelion), or click a marker in the animation.' : <>Apasă pe <strong>butoanele cu date astronomice</strong> (20 martie, 21 iunie, 22 septembrie, 21 decembrie, Periheliu, Afeliu) sau direct pe reperele din animație.</>}
                </li>
                <li>
                  {language === 'en' ? <>Turn on <strong>Sound on</strong> in the top bar to hear harmonies at equinoxes and solstices, plus ambient space audio.</> : <>Activează butonul <strong>Sunet activ</strong> din bara de sus pentru acorduri armonice la echinocții/solstiții și sunet ambiental spațial.</>}
                </li>
                <li>
                  {language === 'en' ? <>Use <strong>Angle of incidence</strong> and <strong>Solstices and day length</strong> to compare received energy and the annual curve at any latitude.</> : <>Treci la taburile <strong>Unghiul de incidență</strong> și <strong>Solstiții și durata zilei</strong> pentru a analiza cantitativ energia primită și curba anuală la orice latitudine.</>}
                </li>
                <li>
                  {language === 'en' ? <>Check your understanding with <strong>Solved problems</strong> and the <strong>Final quiz</strong>, then download the <strong>PDF summary</strong>.</> : <>Verifică-ți cunoștințele în <strong>Probleme rezolvate</strong> și <strong>Test final</strong>, apoi descarcă sinteza cu <strong>Fișă PDF</strong>.</>}
                </li>
              </ol>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#0B3A2C] cursor-pointer"
              >
                {t('Închide', language)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
