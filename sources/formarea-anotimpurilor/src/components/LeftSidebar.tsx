import React from 'react';
import {
  BookOpen,
  Compass,
  ShieldCheck,
  Sigma,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import {
  ESSENTIAL_DATA_ROWS,
  EXTERNAL_LINKS,
  FORMULAS_LIST,
  SIDEBAR_CONTENT,
} from '../data/lessonContent';
import { SidebarSubTabId } from '../types/lesson';
import { MathText, t, translateTree, useLessonLanguage } from '../i18n';

interface LeftSidebarProps {
  activeSubTab: SidebarSubTabId;
  onChangeSubTab: (tab: SidebarSubTabId) => void;
  largeText: boolean;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeSubTab,
  onChangeSubTab,
  largeText,
}) => {
  const language = useLessonLanguage();
  const block = translateTree(SIDEBAR_CONTENT[activeSubTab], language);

  return (
    <aside className="space-y-4">
      {/* 3 Sub-tabs: Teorie | Consecinte | Dovezi */}
      <div className="praxis-season-subtabs grid grid-cols-3 gap-1.5 bg-white border border-[#E2E6E0] rounded-xl p-1.5" role="group" aria-label={t('Subsecțiunile teoriei', language)}>
        <button
          type="button"
          aria-pressed={activeSubTab === 'teorie'}
          onClick={() => onChangeSubTab('teorie')}
          className={`praxis-season-subtab flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeSubTab === 'teorie'
              ? 'bg-[#EAF3EE] text-[#0F4C3A] font-semibold'
              : 'text-[#4D6159] hover:bg-[#F5F7F4]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{t('Teorie', language)}</span>
        </button>

        <button
          type="button"
          aria-pressed={activeSubTab === 'consecinte'}
          onClick={() => onChangeSubTab('consecinte')}
          className={`praxis-season-subtab flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeSubTab === 'consecinte'
              ? 'bg-[#EAF3EE] text-[#0F4C3A] font-semibold'
              : 'text-[#4D6159] hover:bg-[#F5F7F4]'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>{t('Consecințe', language)}</span>
        </button>

        <button
          type="button"
          aria-pressed={activeSubTab === 'dovezi'}
          onClick={() => onChangeSubTab('dovezi')}
          className={`praxis-season-subtab flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeSubTab === 'dovezi'
              ? 'bg-[#EAF3EE] text-[#0F4C3A] font-semibold'
              : 'text-[#4D6159] hover:bg-[#F5F7F4]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{t('Dovezi', language)}</span>
        </button>
      </div>

      {/* Main Theory Card */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold text-[#10241D] leading-snug">
            {block.title}
          </h3>
          <span className="text-[11px] font-medium text-[#A6451A] whitespace-nowrap shrink-0 mt-0.5">
            {block.badge}
          </span>
        </div>

        <p className="text-xs font-medium text-[#4D6159] leading-relaxed">
          {block.lead}
        </p>

        <details className="group rounded-lg border border-[#E2E6E0] bg-[#FAFBF9]">
          <summary className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-[#0F4C3A] marker:text-[#0F4C3A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]">
            {t('Dezvoltă explicația', language)}
          </summary>
          <div className={`space-y-2.5 border-t border-[#E2E6E0] p-3 text-[#1F352D] leading-relaxed ${largeText ? 'text-[15px]' : 'text-[13.5px]'}`}>
            {block.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}

            {block.highlightBox && (
              <div className="rounded-lg bg-[#FDF6EE] border border-[#F0D9BE] p-3 text-xs text-[#6B3B12] leading-relaxed flex gap-2">
                <AlertCircle className="w-4 h-4 text-[#A6451A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold mb-0.5">{block.highlightBox.title}</div>
                  <div>{block.highlightBox.body}</div>
                </div>
              </div>
            )}
          </div>
        </details>
      </div>

      {/* Essential Numerical Data Card */}
      <details className="bg-white border border-[#E2E6E0] rounded-xl px-4">
        <summary className="cursor-pointer py-3 text-[11px] font-bold tracking-wider uppercase text-[#4D6159] marker:text-[#0F4C3A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]">
          {t('Date numerice esențiale', language)}
        </summary>
        <div className="divide-y divide-[#EEF1EC] border-t border-[#EEF1EC] text-xs">
          {ESSENTIAL_DATA_ROWS.map((row) => (
            <div key={row.label} className="py-2 flex items-center justify-between gap-2">
              <span className="text-[#4D6159]">{t(row.label, language)}</span>
              <span className="font-mono font-semibold text-[#10241D] tabular-nums text-right">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </details>

      {/* Formulas Card */}
      <details className="bg-white border border-[#E2E6E0] rounded-xl px-4">
        <summary className="cursor-pointer py-3 text-[11px] font-bold tracking-wider uppercase text-[#4D6159] marker:text-[#0F4C3A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]">
          <Sigma className="w-3.5 h-3.5 text-[#0F4C3A]" />
          {t('Formule cheie', language)}
        </summary>
        <div className="space-y-2.5 border-t border-[#EEF1EC] py-3">
          {FORMULAS_LIST.map((f) => (
            <div key={f.name} className="bg-[#FAF9F5] border border-[#E6EAE3] rounded-lg p-2.5">
              <div className="text-[11px] font-medium text-[#556961]">{t(f.name, language)}</div>
              <div className="font-mono text-xs font-bold text-[#0F4C3A] mt-0.5">
                <MathText text={f.formula} language={language} />
              </div>
            </div>
          ))}
        </div>
      </details>

      {/* Useful External Links */}
      <details className="bg-white border border-[#E2E6E0] rounded-xl px-4">
        <summary className="cursor-pointer py-3 text-[11px] font-bold tracking-wider uppercase text-[#4D6159] marker:text-[#0F4C3A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]">
          {t('Resurse & linkuri externe', language)}
        </summary>
        <div className="space-y-2 border-t border-[#EEF1EC] py-3">
          {EXTERNAL_LINKS.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start justify-between gap-2 p-2.5 rounded-lg border border-[#E6EAE3] bg-[#FAF9F5] hover:border-[#0F4C3A] hover:bg-[#EAF3EE]/40 transition-colors group"
            >
              <div>
                <div className="text-xs font-semibold text-[#0F4C3A] group-hover:underline">
                  {t(link.title, language)}
                </div>
                <div className="text-[11px] text-[#556961] mt-0.5">{t(link.source, language)}</div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#0F4C3A] shrink-0 mt-0.5" />
            </a>
          ))}
        </div>
      </details>
    </aside>
  );
};
