import React from 'react';

interface FormulaBoxProps {
  children: React.ReactNode;
  label?: string;
  highlight?: boolean;
}

export const FormulaBox: React.FC<FormulaBoxProps> = ({ children, label, highlight = false }) => {
  return (
    <div
      className={`rounded-xl border px-4 py-3 text-center transition-colors ${
        highlight
          ? 'border-emerald-700/40 bg-emerald-50/60 text-[#0D3B2E]'
          : 'border-[#DCE3DE] bg-[#F8FAF8] text-[#111C18]'
      }`}
    >
      {label && (
        <div className="mb-1 text-[11px] font-medium tracking-wide text-[#5B6B63]">{label}</div>
      )}
      <div className="font-math text-base sm:text-lg leading-relaxed tracking-normal">
        {children}
      </div>
    </div>
  );
};

interface FracProps {
  num: React.ReactNode;
  den: React.ReactNode;
}

export const Frac: React.FC<FracProps> = ({ num, den }) => (
  <span className="inline-flex flex-col items-center align-middle mx-1 text-[0.9em] leading-tight">
    <span className="px-1 pb-0.5" style={{ borderBottom: '1px solid currentColor' }}>{num}</span>
    <span className="px-1 pt-0.5">{den}</span>
  </span>
);
