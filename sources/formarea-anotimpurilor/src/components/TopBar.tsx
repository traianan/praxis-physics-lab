import React from 'react';
import {
  ChevronUp,
  ChevronDown,
  Volume2,
  VolumeX,
  Presentation,
  Type,
  BookMarked,
  LayoutGrid,
  HelpCircle,
} from 'lucide-react';
import { LabPreferences } from '../types/lesson';
import { t, useLessonLanguage } from '../i18n';

export type ActiveModalType =
  | null
  | 'display'
  | 'library'
  | 'lessons'
  | 'guide'
  | 'preferences';

interface TopBarProps {
  headerHidden: boolean;
  onToggleHeader: () => void;
  preferences: LabPreferences;
  onToggleSound: () => void;
  onToggleWhiteboard: () => void;
  onToggleLargeText: () => void;
  onOpenModal: (modal: ActiveModalType) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  headerHidden,
  onToggleHeader,
  preferences,
  onToggleSound,
  onToggleWhiteboard,
  onOpenModal,
}) => {
  const language = useLessonLanguage();
  return (
    <header className="no-print bg-white border-b border-[#E3E7E1] sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 h-14 flex items-center justify-between gap-4">
        {/* Left: Brand Logo + Collapse Hero Header Button */}
        <div className="flex items-center gap-4 shrink-0">
          <a
            href="#top"
            className="flex items-center gap-2 text-[#0F4C3A] whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-7 rounded-lg bg-[#0F4C3A] text-white font-display font-extrabold text-sm flex items-center justify-center">
              p.
            </span>
            <span className="leading-none">
              <span className="block font-display font-bold text-[15px] tracking-tight text-[#0F4C3A]">
                praxis
              </span>
              <span className="block text-[8.5px] font-mono tracking-[0.14em] text-[#556961] uppercase">
                SCIENCE LAB
              </span>
            </span>
          </a>

          <button
            type="button"
            onClick={onToggleHeader}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE1DA] bg-[#FAF9F5] hover:bg-[#EFF3EE] text-xs font-medium text-[#2A3F36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {headerHidden ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                {t('Arată antetul', language)}
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                {t('Ascunde antetul', language)}
              </>
            )}
          </button>
        </div>

        {/* Right: Utility Buttons matching reference UI */}
        <div className="flex items-center gap-1.5 md:gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => onOpenModal('display')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              preferences.largeText
                ? 'bg-[#EAF3EE] text-[#0F4C3A] border border-[#C6DDD1]'
                : 'text-[#31473E] hover:bg-[#F3F5F2]'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('Text / afișare', language)}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('library')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#31473E] hover:bg-[#F3F5F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('Bibliotecă', language)}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('lessons')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#31473E] hover:bg-[#F3F5F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('Toate lecțiile', language)}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('guide')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#31473E] hover:bg-[#F3F5F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{t('Cum folosești laboratorul', language)}</span>
          </button>

          <button
            type="button"
            onClick={onToggleWhiteboard}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              preferences.whiteboardMode
                ? 'bg-[#0F4C3A] text-white border-[#0F4C3A]'
                : 'bg-white border-[#DCE1DA] text-[#2A3F36] hover:bg-[#F3F5F2]'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>{t('Mod tablă', language)}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            title={!preferences.soundEnabled
              ? (language === 'en'
                ? 'Turn on sound for the equinox and solstice harmonies.'
                : 'Activează sunetul pentru acordurile de la echinocții și solstiții.')
              : undefined}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              preferences.soundEnabled
                ? 'bg-[#EAF3EE] text-[#0F4C3A] border-[#9EC7B5]'
                : 'bg-white border-[#DCE1DA] text-[#4D6159] hover:bg-[#F3F5F2]'
            }`}
          >
            {preferences.soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#0F4C3A]" />
                <span>{t('Sunet activ', language)}</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span>{t('Sunet inactiv', language)}</span>
                <span className="hidden 2xl:inline text-[11px] opacity-75">
                  {language === 'en' ? 'Enable to hear seasonal harmonies' : 'Activează pentru acorduri sezoniere'}
                </span>
              </>
            )}
          </button>

          <span className="px-2 py-1.5 rounded-lg border border-[#DCE1DA] bg-[#FAF9F5] text-[11px] font-mono font-semibold text-[#172621] whitespace-nowrap shrink-0">
            {language.toUpperCase()}
          </span>
        </div>
      </div>
    </header>
  );
};
