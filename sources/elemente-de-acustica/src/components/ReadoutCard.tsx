import React from 'react';

interface ReadoutCardProps {
  label: string;
  value: string;
  accent?: 'emerald' | 'blue' | 'amber' | 'rose' | 'slate';
}

const ACCENT_TOP: Record<NonNullable<ReadoutCardProps['accent']>, string> = {
  emerald: 'border-t-[#0f3f31] dark:border-t-emerald-400',
  blue: 'border-t-[#1d6396] dark:border-t-sky-400',
  amber: 'border-t-[#b46914] dark:border-t-amber-400',
  rose: 'border-t-[#b8323c] dark:border-t-rose-400',
  slate: 'border-t-[#6c7c72] dark:border-t-slate-400',
};

export const ReadoutCard: React.FC<ReadoutCardProps> = ({ label, value, accent = 'slate' }) => {
  return (
    <div
      className={`rounded-xl border border-[#d8dfd7] dark:border-[#24332b] border-t-2 ${ACCENT_TOP[accent]} bg-white dark:bg-[#141f1a] px-3.5 py-2.5 min-w-0`}
    >
      <div className="text-[12px] text-[#5c6d63] dark:text-[#96a89e] break-words">{label}</div>
      <div className="mt-0.5 font-mono text-base sm:text-lg font-medium tabular-nums text-[#142019] dark:text-[#eff5f1] break-words">
        {value}
      </div>
    </div>
  );
};
