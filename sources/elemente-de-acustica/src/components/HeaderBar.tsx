import React, { useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  HelpCircle,
  Type,
  X,
  SlidersHorizontal,
} from 'lucide-react';

interface HeaderBarProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  headerCollapsed: boolean;
  onToggleCollapse: () => void;
  onNavigateTab: (tab: 'unde' | 'intensitate' | 'aplicatii' | 'practica') => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  soundEnabled,
  onToggleSound,
  darkMode,
  onToggleDark,
  largeText,
  onToggleLargeText,
  headerCollapsed,
  onToggleCollapse,
  onNavigateTab,
}) => {
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <>
      {headerCollapsed ? (
        <div className="w-full border-b border-[#dde3dc] dark:border-[#22312a] bg-white/90 dark:bg-[#111a16]/90 backdrop-blur-sm">
          <div className="max-w-[1280px] mx-auto px-4 py-1.5 flex items-center justify-between">
            <span className="text-xs font-medium text-[#4d5f54] dark:text-[#9cb0a4]">
              praxis SCIENCE LAB · Elemente de acustică
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleSound}
                className="min-h-[36px] px-2.5 rounded-lg border border-[#d6ded6] dark:border-[#293a31] text-xs font-medium flex items-center gap-1.5 text-[#17362b] dark:text-[#d5e5dc] hover:bg-[#eef3ee] dark:hover:bg-[#1a2821]"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{soundEnabled ? 'Sunet activ' : 'Sunet oprit'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleCollapse}
                className="min-h-[36px] px-3 rounded-lg border border-[#d6ded6] dark:border-[#293a31] text-xs font-medium flex items-center gap-1 text-[#33453a] dark:text-[#c7d6cd] hover:bg-[#eef3ee] dark:hover:bg-[#1a2821]"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Arată antetul</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <header className="w-full border-b border-[#dde3dc] dark:border-[#22312a] bg-white dark:bg-[#111a16]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
            {/* Brand + Collapse */}
            <div className="flex items-center gap-3 min-w-0">
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateTab('unde');
                }}
                className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0f3f31] rounded-lg"
              >
                <span className="w-8 h-8 rounded-lg bg-[#0f3f31] text-white font-bold text-lg flex items-center justify-center leading-none">
                  p.
                </span>
                <span className="flex flex-col leading-none">
                  <span className="text-[17px] font-bold tracking-tight text-[#0f3f31] dark:text-emerald-400">
                    praxis
                  </span>
                  <span className="text-[9px] font-semibold tracking-[0.14em] text-[#5c6d63] dark:text-[#8fa397] uppercase mt-0.5">
                    SCIENCE LAB
                  </span>
                </span>
              </a>

              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden sm:inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#dce3db] dark:border-[#283930] text-xs font-medium text-[#46584d] dark:text-[#b2c2b8] hover:bg-[#f1f5f0] dark:hover:bg-[#1a2821] whitespace-nowrap shrink-0 transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Ascunde antetul</span>
              </button>
            </div>

            {/* Utility Controls */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={onToggleLargeText}
                title="Comută dimensiunea textului"
                className={`hidden md:inline-flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  largeText
                    ? 'border-[#0f3f31] bg-[#eef5f0] text-[#0f3f31] dark:border-emerald-400 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-[#dce3db] dark:border-[#283930] text-[#35473c] dark:text-[#c7d6cd] hover:bg-[#f1f5f0] dark:hover:bg-[#1a2821]'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                <span>{largeText ? 'Text mărit' : 'Text / afișare'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleDark}
                aria-label={darkMode ? 'Activează tema luminoasă' : 'Activează tema întunecată'}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#dce3db] dark:border-[#283930] text-[#35473c] dark:text-[#c7d6cd] hover:bg-[#f1f5f0] dark:hover:bg-[#1a2821] transition-colors"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#35473c] dark:text-[#c7d6cd] hover:bg-[#f1f5f0] dark:hover:bg-[#1a2821] whitespace-nowrap shrink-0 transition-colors"
              >
                <HelpCircle className="w-4 h-4 text-[#0f3f31] dark:text-emerald-400" />
                <span className="hidden sm:inline">Cum folosești laboratorul</span>
                <span className="sm:hidden">Ghid</span>
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  soundEnabled
                    ? 'border-[#0f3f31]/30 bg-[#e6f0ea] text-[#0f3f31] dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-[#dce3db] bg-[#f5f7f3] text-[#5f7065] dark:border-[#283930] dark:bg-[#18241e] dark:text-[#9cb0a4]'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{soundEnabled ? 'Sunet activ' : 'Sunet oprit'}</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Interactive Guide Modal */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#d6ded6] dark:border-[#293a31] bg-white dark:bg-[#141f1a] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="guide-title" className="text-lg font-bold text-[#142019] dark:text-white">
                  Cum folosești laboratorul de acustică
                </h2>
                <p className="text-xs text-[#5c6d63] dark:text-[#96a89e] mt-1">
                  Flux optimizat de învățare: Teorie vizuală → Simulare audio-vizuală → Practică → Testare
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Închide ghidul"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[#eef3ee] dark:hover:bg-[#1f2e27] text-[#4c5e53] dark:text-[#a6b8ad]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm text-[#2c3c33] dark:text-[#d0ddd5]">
              <div className="p-3 rounded-xl bg-[#f5f7f3] dark:bg-[#1a2821] flex gap-3">
                <SlidersHorizontal className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">1. Controlează parametrii în timp real</div>
                  <p className="text-xs text-[#55675c] dark:text-[#9ab0a3] mt-0.5">
                    Folosește glisoarele sau butoanele + / - optimizate pentru touch pentru a modifica frecvența, amplitudinea, mediul sau nivelul în decibeli.
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#f5f7f3] dark:bg-[#1a2821] flex gap-3">
                <Volume2 className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">2. Ascultă fenomenele acustice reale</div>
                  <p className="text-xs text-[#55675c] dark:text-[#9ab0a3] mt-0.5">
                    Sintetizatorul integrat generează sunete pure, armonice (timbru), bătăi acustice și ecouri. În testul final primești feedback audio la fiecare răspuns corect.
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#f5f7f3] dark:bg-[#1a2821] flex gap-3">
                <HelpCircle className="w-5 h-5 text-[#0f3f31] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">3. Înregistrează și exportă datele</div>
                  <p className="text-xs text-[#55675c] dark:text-[#9ab0a3] mt-0.5">
                    Orice experiment poate fi salvat în jurnalul de măsurători și exportat în format CSV sau JSON pentru fișe de laborator.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0f3f31] text-white text-sm font-semibold hover:bg-[#155240] transition-colors"
              >
                Am înțeles
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
