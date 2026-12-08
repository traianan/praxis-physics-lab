import React, { useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckSquare,
  CircuitBoard,
  ChevronDown,
  ChevronUp,
  Eye,
  FlaskConical,
  HelpCircle,
  Layers,
  Menu,
  Monitor,
  Moon,
  Play,
  Sigma,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Language, MainTab } from '../types/circuit';
import { soundEngine } from '../utils/sound';

interface HeaderProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  boardMode: boolean;
  onToggleBoardMode: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  headerCollapsed: boolean;
  onToggleHeaderCollapsed: () => void;
  onOpenLabPrefs: () => void;
  quizCompletedCount: number;
  quizTotalCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onChangeLang,
  activeTab,
  onSelectTab,
  soundEnabled,
  onToggleSound,
  boardMode,
  onToggleBoardMode,
  darkMode,
  onToggleDarkMode,
  largeText,
  onToggleLargeText,
  headerCollapsed,
  onToggleHeaderCollapsed,
  onOpenLabPrefs,
  quizCompletedCount,
  quizTotalCount,
}) => {
  const [modal, setModal] = useState<'guide' | 'library' | 'display' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const tabs: Array<{ id: MainTab; labelRo: string; labelEn: string; icon: React.ReactNode }> = [
    {
      id: 'experiment',
      labelRo: 'Experiment',
      labelEn: 'Experiment',
      icon: <FlaskConical className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'theory',
      labelRo: 'Explicații și formule',
      labelEn: 'Theory & Formulas',
      icon: <Sigma className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'problems',
      labelRo: 'Probleme',
      labelEn: 'Problems & Calc',
      icon: <Calculator className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'quiz',
      labelRo: 'Verificare și surse',
      labelEn: 'Quiz & Sources',
      icon: <CheckSquare className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'designer',
      labelRo: 'Proiectant AC',
      labelEn: 'AC Designer',
      icon: <CircuitBoard className="w-4 h-4 shrink-0" />,
    },
  ];

  const handleTabClick = (tab: MainTab) => {
    soundEngine.playClick();
    onSelectTab(tab);
  };

  return (
    <>
      {/* Top Praxis Utility Bar */}
      {!headerCollapsed ? (
        <header className="bg-white dark:bg-[#131D1A] border-b border-[#DFE5E1] dark:border-[#24342E] transition-colors">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            {/* Left Brand + Collapse Toggle */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleTabClick('experiment')}
                className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#115E4B] rounded-lg"
              >
                <span className="w-8 h-8 rounded-lg bg-[#115E4B] text-white font-display font-bold text-lg flex items-center justify-center shadow-xs">
                  p.
                </span>
                <span className="flex flex-col leading-none">
                  <span className="font-display font-bold text-[15px] text-[#14201C] dark:text-[#E8EFEA] tracking-tight">
                    praxis
                  </span>
                  <span className="text-[9px] font-semibold tracking-[0.14em] text-[#5C6E67] dark:text-[#98ABA3]">
                    SCIENCE LAB
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleHeaderCollapsed();
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D7E0DB] dark:border-[#2A3C35] text-xs font-medium text-[#3C4E47] dark:text-[#C4D3CC] hover:bg-[#F3F6F4] dark:hover:bg-[#1B2A25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Ascunde antetul' : 'Hide header'}</span>
              </button>
            </div>

            {/* Right Navigation Links & Controls */}
            <div className="hidden lg:flex items-center gap-5 text-[13px] font-medium text-[#3C4E47] dark:text-[#C4D3CC]">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setModal(modal === 'display' ? null : 'display');
                }}
                className="hover:text-[#115E4B] dark:hover:text-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ro' ? 'Text / afișare' : 'Text / display'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setModal('library');
                }}
                className="hover:text-[#115E4B] dark:hover:text-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ro' ? 'Bibliotecă' : 'Library'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setModal('library');
                }}
                className="hover:text-[#115E4B] dark:hover:text-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ro' ? 'Toate lecțiile' : 'All lessons'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setModal('guide');
                }}
                className="hover:text-[#115E4B] dark:hover:text-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ro' ? 'Cum folosești laboratorul' : 'How to use lab'}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleBoardMode();
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  boardMode
                    ? 'bg-[#115E4B] text-white border-[#115E4B]'
                    : 'bg-white dark:bg-[#182521] text-[#23322D] dark:text-[#D5E1DC] border-[#D7E0DB] dark:border-[#2A3C35] hover:bg-[#F3F6F4] dark:hover:bg-[#1E2E29]'
                }`}
              >
                {lang === 'ro' ? 'Mod tablă' : 'Board mode'}
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  soundEnabled
                    ? 'bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] border-[#B6D7C9] dark:border-[#245948]'
                    : 'bg-white dark:bg-[#182521] text-[#5C6E67] dark:text-[#98ABA3] border-[#D7E0DB] dark:border-[#2A3C35] hover:bg-[#F3F6F4] dark:hover:bg-[#1E2E29]'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>
                  {soundEnabled
                    ? lang === 'ro'
                      ? 'Sunet activ'
                      : 'Sound on'
                    : lang === 'ro'
                    ? 'Sunet oprit'
                    : 'Sound off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeLang(lang === 'ro' ? 'en' : 'ro');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D7E0DB] dark:border-[#2A3C35] text-xs font-semibold text-[#23322D] dark:text-[#D5E1DC] hover:bg-[#F3F6F4] dark:hover:bg-[#1E2E29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Switch language"
              >
                <span>{lang.toUpperCase()}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>

            {/* Mobile compact actions */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                type="button"
                onClick={onToggleSound}
                className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors ${
                  soundEnabled
                    ? 'bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] border-[#B6D7C9] dark:border-[#245948]'
                    : 'bg-white dark:bg-[#182521] text-[#5C6E67] dark:text-[#98ABA3] border-[#D7E0DB] dark:border-[#2A3C35]'
                }`}
                aria-label={soundEnabled ? 'Oprește sunetul' : 'Activează sunetul'}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#D7E0DB] dark:border-[#2A3C35] bg-white dark:bg-[#182521] text-[#23322D] dark:text-[#D5E1DC]"
                aria-label="Meniu"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Dropdown Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-[#E6ECE8] dark:border-[#24342E] bg-[#FAFBF9] dark:bg-[#101916] px-4 py-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onToggleDarkMode();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-white dark:bg-[#182521] border border-[#DCE3DF] dark:border-[#2A3C35] text-xs font-medium text-[#23322D] dark:text-[#D5E1DC]"
                >
                  {darkMode ? (
                    <Sun className="w-4 h-4 text-[#FBBF24]" />
                  ) : (
                    <Moon className="w-4 h-4 text-[#115E4B]" />
                  )}
                  <span>{darkMode ? 'Mod luminos' : 'Mod întunecat'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleLargeText();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-white dark:bg-[#182521] border border-[#DCE3DF] dark:border-[#2A3C35] text-xs font-medium text-[#23322D] dark:text-[#D5E1DC]"
                >
                  <Eye className="w-4 h-4 text-[#115E4B] dark:text-[#34D399]" />
                  <span>{largeText ? 'Text normal' : 'Text mărit'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleBoardMode();
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium ${
                    boardMode
                      ? 'bg-[#115E4B] text-white border-[#115E4B]'
                      : 'bg-white dark:bg-[#182521] border-[#DCE3DF] dark:border-[#2A3C35] text-[#23322D] dark:text-[#D5E1DC]'
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                  <span>{lang === 'ro' ? 'Mod tablă' : 'Board mode'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModal('library');
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-white dark:bg-[#182521] border border-[#DCE3DF] dark:border-[#2A3C35] text-xs font-medium text-[#23322D] dark:text-[#D5E1DC]"
                >
                  <BookOpen className="w-4 h-4 text-[#115E4B] dark:text-[#34D399]" />
                  <span>{lang === 'ro' ? 'Flux lecție' : 'Lesson flow'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModal('guide');
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-white dark:bg-[#182521] border border-[#DCE3DF] dark:border-[#2A3C35] text-xs font-medium text-[#23322D] dark:text-[#D5E1DC] col-span-2"
                >
                  <HelpCircle className="w-4 h-4 text-[#115E4B] dark:text-[#34D399]" />
                  <span>{lang === 'ro' ? 'Cum folosești laboratorul' : 'Quick guide'}</span>
                </button>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-[#5C6E67] dark:text-[#98ABA3]">
                  {lang === 'ro' ? 'Limbă interfață' : 'Interface language'}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeLang(lang === 'ro' ? 'en' : 'ro')}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#182521] border border-[#DCE3DF] dark:border-[#2A3C35] text-xs font-semibold text-[#115E4B] dark:text-[#34D399]"
                >
                  {lang === 'ro' ? 'Română (RO) → EN' : 'English (EN) → RO'}
                </button>
              </div>
            </div>
          )}
        </header>
      ) : (
        <div className="bg-white dark:bg-[#131D1A] border-b border-[#DFE5E1] dark:border-[#24342E] px-4 py-1.5 flex items-center justify-between max-w-[1380px] mx-auto">
          <span className="text-xs font-semibold text-[#115E4B] dark:text-[#34D399]">
            praxis SCIENCE LAB · Circuite de curent alternativ
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleHeaderCollapsed();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#D7E0DB] dark:border-[#2A3C35] text-xs font-medium text-[#3C4E47] dark:text-[#C4D3CC] hover:bg-[#F3F6F4] dark:hover:bg-[#1B2A25] cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            <span>{lang === 'ro' ? 'Afișează antetul' : 'Show header'}</span>
          </button>
        </div>
      )}

      {/* Breadcrumb & Hero Banner Section */}
      <div className="max-w-[1380px] mx-auto w-full px-4 sm:px-6 pt-3">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#5A6C65] dark:text-[#8DA199] mb-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setModal('library');
            }}
            className="text-[#115E4B] dark:text-[#34D399] hover:underline font-medium cursor-pointer"
          >
            {lang === 'ro' ? 'Bibliotecă' : 'Library'}
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => handleTabClick('theory')}
            className="text-[#115E4B] dark:text-[#34D399] hover:underline font-medium cursor-pointer"
          >
            {lang === 'ro' ? 'Electricitate, magnetism și circuite' : 'Electricity, Magnetism & Circuits'}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#263530] dark:text-[#D5E1DC] font-medium">
            {lang === 'ro' ? 'Circuite de curent alternativ' : 'Alternating Current Circuits'}
          </span>
        </nav>

        {/* Dark Forest-Green Hero Banner (Praxis signature style) */}
        <div className="bg-gradient-to-r from-[#103D33] via-[#124B3E] to-[#165748] dark:from-[#0C2C25] dark:via-[#0F382E] dark:to-[#13463A] text-white rounded-2xl px-5 sm:px-7 py-4 sm:py-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-3 border border-transparent dark:border-[#214B40]">
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-4">
            <h1 className="font-display font-bold text-2xl sm:text-[28px] tracking-tight leading-tight text-balance">
              {lang === 'ro' ? 'Circuite de curent alternativ' : 'Alternating Current Circuits'}
            </h1>
            <p className="text-sm text-[#CDE3DB] font-normal">
              {lang === 'ro'
                ? 'Rezistor, bobină, condensator, impedanță, rezonanță și putere în c.a.'
                : 'Resistor, inductor, capacitor, impedance, resonance, and AC power'}
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#CBE2DA] shrink-0">
            <span className="tabular-nums">
              {lang === 'ro' ? 'Clasa a XI-a · Fizică' : 'Grade 11 · Physics'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-medium text-white">
              {lang === 'ro'
                ? `Test: ${quizCompletedCount}/${quizTotalCount}`
                : `Quiz: ${quizCompletedCount}/${quizTotalCount}`}
            </span>
          </div>
        </div>

        {/* Main Navigation Tabs + Preferences Button */}
        <div role="region" aria-label={lang === 'ro' ? 'Selectorul secțiunilor lecției' : 'Lesson section selector'} className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div
            role="tablist"
            aria-label={lang === 'ro' ? 'Secțiuni lecție' : 'Lesson sections'}
            className="flex w-full flex-wrap items-center gap-1 p-1 bg-[#E9EEEB] dark:bg-[#17231F] rounded-xl max-w-full"
          >
            {tabs.map((t) => {
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => handleTabClick(t.id)}
                  className={`inline-flex flex-1 basis-[145px] min-w-0 items-center gap-2 px-3.5 sm:px-4 py-2.5 sm:py-2 rounded-lg text-[13px] font-semibold transition-all whitespace-normal text-left cursor-pointer min-h-[44px] ${
                    isActive
                      ? 'bg-[#115E4B] text-white shadow-xs'
                      : 'text-[#31433C] dark:text-[#B9CBC4] hover:text-[#115E4B] dark:hover:text-white hover:bg-white/70 dark:hover:bg-[#22342E]'
                  }`}
                >
                  {t.icon}
                  <span>{lang === 'ro' ? t.labelRo : t.labelEn}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenLabPrefs();
            }}
            className="inline-flex self-start sm:self-auto items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#141F1C] border border-[#D7E0DB] dark:border-[#263832] text-xs font-semibold text-[#23322D] dark:text-[#D5E1DC] hover:bg-[#F3F6F4] dark:hover:bg-[#1B2A25] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Play className="w-3 h-3 fill-current text-[#115E4B] dark:text-[#34D399]" />
            <span>{lang === 'ro' ? 'Preferințe laborator' : 'Lab preferences'}</span>
          </button>
        </div>
      </div>

      {/* Modals for Display / Library / Guide */}
      {modal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setModal(null)}
        >
          <div
            className="bg-white dark:bg-[#141F1C] rounded-2xl border border-[#DCE3DF] dark:border-[#263832] max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EAEEEC] dark:border-[#24342F]">
              <h2 className="font-display font-bold text-lg text-[#14201C] dark:text-[#E8EFEA] flex items-center gap-2">
                {modal === 'display' && <Eye className="w-5 h-5 text-[#115E4B] dark:text-[#34D399]" />}
                {modal === 'library' && <Layers className="w-5 h-5 text-[#115E4B] dark:text-[#34D399]" />}
                {modal === 'guide' && <HelpCircle className="w-5 h-5 text-[#115E4B] dark:text-[#34D399]" />}
                <span>
                  {modal === 'display' && (lang === 'ro' ? 'Text și afișare' : 'Text & Display')}
                  {modal === 'library' &&
                    (lang === 'ro' ? 'Flux optimizat de învățare' : 'Optimized Learning Flow')}
                  {modal === 'guide' &&
                    (lang === 'ro' ? 'Cum folosești laboratorul' : 'How to use the lab')}
                </span>
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-1.5 rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#1D2D28] text-[#5A6C65] dark:text-[#98ABA3] cursor-pointer"
                aria-label="Închide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modal === 'display' && (
              <div className="mt-4 space-y-3">
                <label className="flex items-center justify-between p-3.5 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] cursor-pointer">
                  <div>
                    <div className="font-semibold text-sm text-[#14201C] dark:text-[#E8EFEA]">
                      {lang === 'ro' ? 'Mod întunecat (Dark Mode)' : 'Dark Mode'}
                    </div>
                    <div className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                      {lang === 'ro'
                        ? 'Protejează ochii în utilizare prelungită.'
                        : 'Reduces eye strain in low-light environments.'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={darkMode}
                    onChange={() => {
                      soundEngine.playClick();
                      onToggleDarkMode();
                    }}
                    className="w-5 h-5 accent-[#115E4B]"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] cursor-pointer">
                  <div>
                    <div className="font-semibold text-sm text-[#14201C] dark:text-[#E8EFEA]">
                      {lang === 'ro' ? 'Text mărit pentru lectură și mobil' : 'Enlarged text'}
                    </div>
                    <div className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                      {lang === 'ro'
                        ? 'Crește lizibilitatea formulelor și a explicațiilor.'
                        : 'Improves formula and text legibility.'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={largeText}
                    onChange={onToggleLargeText}
                    className="w-5 h-5 accent-[#115E4B]"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl border border-[#E2E8E5] dark:border-[#263832] bg-[#FAFBF9] dark:bg-[#192622] cursor-pointer">
                  <div>
                    <div className="font-semibold text-sm text-[#14201C] dark:text-[#E8EFEA]">
                      {lang === 'ro' ? 'Mod tablă interactivă' : 'Interactive board mode'}
                    </div>
                    <div className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">
                      {lang === 'ro'
                        ? 'Optimizează contrastul și dimensiunea pentru proiector.'
                        : 'Optimizes contrast and scale for classroom projectors.'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={boardMode}
                    onChange={onToggleBoardMode}
                    className="w-5 h-5 accent-[#115E4B]"
                  />
                </label>
              </div>
            )}

            {modal === 'library' && (
              <div className="mt-4 space-y-2.5 text-sm">
                <p className="text-xs text-[#5A6C65] dark:text-[#98ABA3] mb-3">
                  {lang === 'ro'
                    ? 'Parcurge cele 4 etape ale lecției pentru o însușire completă a noțiunilor teoretice și practice:'
                    : 'Follow the 4 stages of this lesson for complete theoretical and practical mastery:'}
                </p>
                {[
                  {
                    step: '01',
                    tab: 'theory' as MainTab,
                    title: lang === 'ro' ? 'Explicații și formule (R, L, C, Rezonanță)' : 'Theory & Formulas',
                    desc: lang === 'ro' ? 'Diagrame interactive și legătura cu manualul.' : 'Interactive diagrams.',
                  },
                  {
                    step: '02',
                    tab: 'experiment' as MainTab,
                    title: lang === 'ro' ? 'Experiment în timp real & Osciloscop' : 'Live Experiment & Scope',
                    desc: lang === 'ro' ? 'Simulează defazajul, rezonanța și exportă CSV/JSON.' : 'Simulate phase & export.',
                  },
                  {
                    step: '03',
                    tab: 'problems' as MainTab,
                    title: lang === 'ro' ? 'Calculator echivalent & Probleme rezolvate' : 'Equivalent Calc & Exercises',
                    desc: lang === 'ro' ? 'Rezistență/impedanță echivalentă + exerciții pas cu pas.' : 'Step-by-step practice.',
                  },
                  {
                    step: '04',
                    tab: 'quiz' as MainTab,
                    title: lang === 'ro' ? 'Test final de verificare cu feedback audio' : 'Final Quiz with Audio',
                    desc: lang === 'ro' ? '10 itemi grilă și calcul numeric cu explicații.' : '10 interactive questions.',
                  },
                ].map((item) => (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => {
                      handleTabClick(item.tab);
                      setModal(null);
                    }}
                    className="w-full text-left flex items-center gap-3 p-3 rounded-xl border border-[#E2E8E5] dark:border-[#263832] hover:border-[#115E4B] dark:hover:border-[#34D399] hover:bg-[#F3F8F5] dark:hover:bg-[#192923] transition-colors cursor-pointer"
                  >
                    <span className="font-mono font-bold text-xs px-2 py-1 rounded-md bg-[#E8F3EE] dark:bg-[#15362C] text-[#115E4B] dark:text-[#6EE7B7]">
                      {item.step}
                    </span>
                    <div>
                      <div className="font-semibold text-[#14201C] dark:text-[#E8EFEA]">{item.title}</div>
                      <div className="text-xs text-[#5A6C65] dark:text-[#98ABA3]">{item.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {modal === 'guide' && (
              <div className="mt-4 space-y-3 text-sm text-[#2E3E38] dark:text-[#C4D3CC] leading-relaxed">
                <p>
                  {lang === 'ro'
                    ? '1. Alege tipul de circuit din selectorul „Activitate” (R, C, L, RLC serie sau RLC paralel).'
                    : '1. Select the circuit topology from the Activity dropdown.'}
                </p>
                <p>
                  {lang === 'ro'
                    ? '2. Ajustează frecvența ν, rezistența R, inductanța L și capacitatea C cu glisoarele sau butoanele + / − (optimizate pentru touch).'
                    : '2. Adjust frequency, resistance, inductance, and capacitance using sliders or touch steppers.'}
                </p>
                <p>
                  {lang === 'ro'
                    ? '3. Observă în timp real osciloscopul, circulația sarcinilor electrice, diagrama fazorială și curba de rezonanță. Apasă „Înregistrează măsurătoare” și exportă datele în format CSV sau JSON.'
                    : '3. Observe live waveforms, electron oscillation, phasor diagram, and export simulated data as CSV or JSON.'}
                </p>
                <p>
                  {lang === 'ro'
                    ? '4. Rezolvă problemele folosind Calculatorul de rezistență și impedanță echivalentă, apoi verifică-ți cunoștințele la testul final cu feedback audio.'
                    : '4. Practice with the Equivalent Resistance/Impedance Calculator and complete the audio-assisted final quiz.'}
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-lg bg-[#115E4B] text-white text-sm font-semibold hover:bg-[#0E4D3D] cursor-pointer"
              >
                {lang === 'ro' ? 'Am înțeles' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
