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
  const block = SIDEBAR_CONTENT[activeSubTab];

  return (
    <aside className="space-y-4">
      {/* 3 Sub-tabs: Teorie | Consecinte | Dovezi */}
      <div className="praxis-season-subtabs grid grid-cols-3 gap-1.5 bg-white border border-[#E2E6E0] rounded-xl p-1.5" role="group" aria-label="Subsecțiunile teoriei">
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
          <span>Teorie</span>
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
          <span>Consecințe</span>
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
          <span>Dovezi</span>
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

        <div className={`space-y-2.5 text-[#1F352D] leading-relaxed ${largeText ? 'text-[15px]' : 'text-[13.5px]'}`}>
          {block.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>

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

      {/* Essential Numerical Data Card */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 space-y-3">
        <div className="text-[11px] font-bold tracking-wider uppercase text-[#4D6159]">
          Date numerice esențiale
        </div>
        <div className="divide-y divide-[#EEF1EC] text-xs">
          {ESSENTIAL_DATA_ROWS.map((row) => (
            <div key={row.label} className="py-2 flex items-center justify-between gap-2">
              <span className="text-[#4D6159]">{row.label}</span>
              <span className="font-mono font-semibold text-[#10241D] tabular-nums text-right">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Formulas Card */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 space-y-3">
        <div className="text-[11px] font-bold tracking-wider uppercase text-[#4D6159] flex items-center gap-1.5">
          <Sigma className="w-3.5 h-3.5 text-[#0F4C3A]" />
          Formule cheie
        </div>
        <div className="space-y-2.5">
          {FORMULAS_LIST.map((f) => (
            <div key={f.name} className="bg-[#FAF9F5] border border-[#E6EAE3] rounded-lg p-2.5">
              <div className="text-[11px] font-medium text-[#556961]">{f.name}</div>
              <div className="font-mono text-xs font-bold text-[#0F4C3A] mt-0.5">
                {f.formula}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Useful External Links */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 space-y-2.5">
        <div className="text-[11px] font-bold tracking-wider uppercase text-[#4D6159]">
          Resurse & linkuri externe
        </div>
        <div className="space-y-2">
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
                  {link.title}
                </div>
                <div className="text-[11px] text-[#556961] mt-0.5">{link.source}</div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#0F4C3A] shrink-0 mt-0.5" />
            </a>
          ))}
        </div>
      </div>
    </aside>
  );
};
