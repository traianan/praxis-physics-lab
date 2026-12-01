import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface TouchControlProps {
  label: string;
  symbol?: React.ReactNode;
  unit?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  onChange: (val: number) => void;
}

export const TouchControl: React.FC<TouchControlProps> = ({
  label,
  symbol,
  unit,
  value,
  min,
  max,
  step,
  decimals = 0,
  onChange,
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  const clamp = (v: number) => {
    const clamped = Math.min(max, Math.max(min, v));
    return Number(clamped.toFixed(decimals));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-[#3e4e44] dark:text-[#b4c4ba]">
          {symbol && <span className="font-mono font-medium text-[#0f3f31] dark:text-emerald-400 mr-1.5">{symbol}</span>}
          {label}
          {unit && <span className="text-[#66776c] dark:text-[#86998d] ml-1">({unit})</span>}
        </span>
      </div>

      <div className="acoustics-step-row flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(clamp(value - step))}
          aria-label={`Scade ${label}`}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#d6ded6] dark:border-[#2a3b32] bg-white dark:bg-[#17221d] text-[#22342a] dark:text-[#d7e5dc] hover:bg-[#eef3ee] dark:hover:bg-[#1f2e27] active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#0f3f31]"
        >
          <Minus className="w-4 h-4" />
        </button>

        <div className="min-w-0 flex-1 flex items-center px-1">
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(clamp(parseFloat(e.target.value)))}
            aria-label={label}
            className="praxis-slider praxis-range-stepper w-full"
          />
        </div>

        <button
          type="button"
          onClick={() => onChange(clamp(value + step))}
          aria-label={`Crește ${label}`}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#d6ded6] dark:border-[#2a3b32] bg-white dark:bg-[#17221d] text-[#22342a] dark:text-[#d7e5dc] hover:bg-[#eef3ee] dark:hover:bg-[#1f2e27] active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#0f3f31]"
        >
          <Plus className="w-4 h-4" />
        </button>

        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={draft ?? value}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onBlur={(event) => {
            const parsed = event.currentTarget.valueAsNumber;
            if (Number.isFinite(parsed)) onChange(clamp(parsed));
            setDraft(null);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          aria-label={`${label} valoare numerică`}
          className="w-20 min-h-[44px] px-2.5 text-center font-mono text-sm tabular-nums rounded-lg border border-[#d6ded6] dark:border-[#2a3b32] bg-white dark:bg-[#17221d] text-[#142019] dark:text-[#e9f0eb] focus:outline-none focus:ring-2 focus:ring-[#0f3f31] dark:focus:ring-emerald-400"
        />
      </div>
    </div>
  );
};
