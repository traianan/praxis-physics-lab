import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileSpreadsheet,
  FlaskConical,
  LineChart,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { Language } from '../types/circuit';
import { soundEngine } from '../utils/sound';

export interface TourStep {
  id: string;
  targetId: string;
  titleRo: string;
  titleEn: string;
  descriptionRo: string;
  descriptionEn: string;
  hintRo?: string;
  hintEn?: string;
  icon: 'activity' | 'oscilloscope' | 'phasors' | 'frequency' | 'params' | 'data';
}

export const EXPERIMENT_TOUR_STEPS: TourStep[] = [
  {
    id: 'activity',
    targetId: 'tour-activity',
    icon: 'activity',
    titleRo: '1. Tipul circuitului și vizualizările',
    titleEn: '1. Circuit Topology & Lab Views',
    descriptionRo:
      'Alege configurația circuitului (R, L, C, RLC serie sau paralel) din selectorul „Activitate” și comută rapid între schema animată, diagrama fazorială, răspunsul în frecvență și osciloscopul cu 2 canale.',
    descriptionEn:
      'Choose a circuit configuration (R, L, C, RLC series or parallel) and switch between the animated circuit, phasor diagram, frequency response, and 2-channel oscilloscope.',
    hintRo: 'Încearcă „RLC Serie” pentru a observa fenomenul de rezonanță.',
    hintEn: 'Try "RLC Series" to explore voltage resonance.',
  },
  {
    id: 'oscilloscope',
    targetId: 'tour-stage',
    icon: 'oscilloscope',
    titleRo: '2. Osciloscop cu două canale',
    titleEn: '2. Dual-Channel Oscilloscope',
    descriptionRo:
      'Urmărește formele de undă în timp real pentru tensiunea aplicată u(t) (CH1) și curentul prin circuit i(t) (CH2). Ajustează baza de timp (X), amplificările (Y1, Y2) și cursorul de timp t₀ pentru măsurători precise.',
    descriptionEn:
      'Inspect real-time waveforms for source voltage u(t) (CH1) and circuit current i(t) (CH2). Adjust X timebase, Y1/Y2 gain scales, and the t₀ cursor.',
    hintRo: 'Poți deschide osciloscopul și ca fereastră mărită din butonul „Overlay Osciloscop”.',
    hintEn: 'You can also expand the oscilloscope via "Scope Overlay".',
  },
  {
    id: 'phasors',
    targetId: 'tour-stage',
    icon: 'phasors',
    titleRo: '3. Diagrama fazorială (Vectori Fresnel)',
    titleEn: '3. Real-Time Phasor Diagram',
    descriptionRo:
      'Vizualizează vectorii rotitori pentru tensiunile Uᵣ, Uₗ, U꜀ și curentul I. Unghiul φ arată imediat dacă circuitul este inductiv (u înaintea lui i), capacitiv (i înaintea lui u) sau la rezonanță (φ = 0°).',
    descriptionEn:
      'Observe rotating phasors for Uᵣ, Uₗ, U꜀, and current I. The phase angle φ immediately shows inductive, capacitive, or resonant behavior.',
    hintRo: 'Comută între modul „Static” și „Rotitor (ωt)” pentru a înțelege defazajul.',
    hintEn: 'Toggle between Static and Rotating (ωt) modes.',
  },
  {
    id: 'frequency',
    targetId: 'tour-stage',
    icon: 'frequency',
    titleRo: '4. Răspuns în frecvență și rezonanță',
    titleEn: '4. Frequency Response & Resonance',
    descriptionRo:
      'Graficul I(ν) evidențiază frecvența de rezonanță ν₀ = 1 / (2π√LC). Dă click direct pe curbă sau apasă butonul „Acordă la ν₀” pentru a testa acordarea circuitului.',
    descriptionEn:
      'The I(ν) curve highlights the resonance frequency ν₀ = 1 / (2π√LC). Click anywhere on the curve or press "Tune to ν₀" to adjust the circuit.',
    hintRo: 'La rezonanță serie, XL = XC și curentul atinge valoarea maximă.',
    hintEn: 'At series resonance, XL = XC and current reaches its peak.',
  },
  {
    id: 'params',
    targetId: 'tour-params',
    icon: 'params',
    titleRo: '5. Parametri fizici și comenzi rapide',
    titleEn: '5. Physical Parameters & Quick Controls',
    descriptionRo:
      'Controlează simularea (Pornire, Pas, Reset), alege regimuri rapide (Inductiv, Rezonanță ν₀, Capacitiv) și ajustează U, ν, R, L și C din glisoare sau butoanele + / − optimizate pentru touch.',
    descriptionEn:
      'Control playback (Start, Step, Reset), apply quick regimes (Inductive, Resonance, Capacitive), and fine-tune U, ν, R, L, and C.',
    hintRo: 'Activează „Sondă audio c.a.” pentru a auzi maximul de intensitate la rezonanță.',
    hintEn: 'Enable "Audio probe" to hear the current intensity peak at resonance.',
  },
  {
    id: 'data',
    targetId: 'tour-data',
    icon: 'data',
    titleRo: '6. Bilanț, istoric și export CSV / JSON',
    titleEn: '6. Energy Balance, Sparkline & Export',
    descriptionRo:
      'Înregistrează măsurători în tabelul comparativ (Zcalc vs Zexp), urmărește evoluția curentului I în ultimele 10 înregistrări pe graficul sparkline și descarcă rezultatele în format CSV sau JSON.',
    descriptionEn:
      'Record measurements into the comparative table (Zcalc vs Zexp), track the last 10 current readings on the sparkline, and export CSV or JSON.',
    hintRo: 'După experiment, poți exersa în taburile „Probleme” și „Verificare și surse”.',
    hintEn: 'After experimenting, practice in "Problems & Calc" and "Quiz & Sources".',
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface GuidedTourProps {
  isOpen: boolean;
  stepIndex: number;
  steps: TourStep[];
  lang: Language;
  onChangeStep: (nextIndex: number) => void;
  onClose: (completed: boolean) => void;
}

export const GuidedTour: React.FC<GuidedTourProps> = ({
  isOpen,
  stepIndex,
  steps,
  lang,
  onChangeStep,
  onClose,
}) => {
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const currentStep = steps[stepIndex];

  const measureTarget = useCallback(() => {
    if (!isOpen || !currentStep) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const el = document.querySelector(`[data-tour="${currentStep.targetId}"]`) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 8;
    const left = Math.max(4, r.left - pad);
    const top = Math.max(4, r.top - pad);
    const right = Math.min(window.innerWidth - 4, r.right + pad);
    const bottom = Math.min(window.innerHeight - 4, r.bottom + pad);
    setTargetRect({
      top,
      left,
      width: Math.max(24, right - left),
      height: Math.max(24, bottom - top),
    });
  }, [isOpen, currentStep]);

  // Scroll target into view when step changes & re-measure continuously during smooth scroll
  useEffect(() => {
    if (!isOpen || !currentStep) return;

    let rafId = 0;
    const settleTimer = window.setTimeout(() => {
      const el = document.querySelector(`[data-tour="${currentStep.targetId}"]`) as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        const outOfView =
          rect.top < 72 || rect.bottom > window.innerHeight - 90;
        if (outOfView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      }
      measureTarget();

      // Track smooth scrolling frames briefly
      const start = performance.now();
      const track = () => {
        measureTarget();
        if (performance.now() - start < 520) {
          rafId = requestAnimationFrame(track);
        }
      };
      rafId = requestAnimationFrame(track);
    }, 90);

    return () => {
      window.clearTimeout(settleTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isOpen, currentStep, measureTarget]);

  // Keep rect synced on scroll, resize, and DOM size changes
  useEffect(() => {
    if (!isOpen) return;
    const onUpdate = () => measureTarget();
    window.addEventListener('resize', onUpdate);
    window.addEventListener('scroll', onUpdate, { passive: true });

    const el = currentStep
      ? (document.querySelector(`[data-tour="${currentStep.targetId}"]`) as HTMLElement | null)
      : null;
    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(onUpdate);
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('resize', onUpdate);
      window.removeEventListener('scroll', onUpdate);
      observer?.disconnect();
    };
  }, [isOpen, currentStep, measureTarget]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (stepIndex < steps.length - 1) {
          soundEngine.playClick();
          onChangeStep(stepIndex + 1);
        } else {
          soundEngine.playCorrect();
          onClose(true);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (stepIndex > 0) {
          soundEngine.playClick();
          onChangeStep(stepIndex - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, stepIndex, steps.length, onChangeStep, onClose]);

  const popoverStyle = useMemo((): React.CSSProperties => {
    const margin = 12;
    const maxW = Math.min(390, viewport.w - margin * 2);
    const estHeight = 265;

    if (!targetRect) {
      return {
        width: maxW,
        top: Math.max(margin, (viewport.h - estHeight) / 2),
        left: Math.max(margin, (viewport.w - maxW) / 2),
      };
    }

    // Mobile bottom/top placement for clean readability
    if (viewport.w < 768) {
      const placeTop = targetRect.top > viewport.h * 0.45 && targetRect.top > estHeight + margin;
      return {
        width: viewport.w - margin * 2,
        left: margin,
        ...(placeTop
          ? { top: Math.max(margin, targetRect.top - estHeight - 10) }
          : { bottom: margin }),
      };
    }

    const spaceBelow = viewport.h - (targetRect.top + targetRect.height);
    const spaceAbove = targetRect.top;
    const spaceLeft = targetRect.left;
    const spaceRight = viewport.w - (targetRect.left + targetRect.width);

    // Prefer left or right if target is tall (e.g., right-hand params sidebar or tall stage)
    if (targetRect.height > viewport.h * 0.55) {
      if (spaceLeft >= maxW + margin * 2) {
        return {
          width: maxW,
          left: targetRect.left - maxW - 14,
          top: Math.min(
            viewport.h - estHeight - margin,
            Math.max(margin, targetRect.top + 16)
          ),
        };
      }
      if (spaceRight >= maxW + margin * 2) {
        return {
          width: maxW,
          left: targetRect.left + targetRect.width + 14,
          top: Math.min(
            viewport.h - estHeight - margin,
            Math.max(margin, targetRect.top + 16)
          ),
        };
      }
    }

    // Prefer below or above
    const clampLeft = Math.min(
      viewport.w - maxW - margin,
      Math.max(margin, targetRect.left)
    );

    if (spaceBelow >= estHeight + margin) {
      return {
        width: maxW,
        top: targetRect.top + targetRect.height + 12,
        left: clampLeft,
      };
    }

    if (spaceAbove >= estHeight + margin) {
      return {
        width: maxW,
        top: Math.max(margin, targetRect.top - estHeight - 12),
        left: clampLeft,
      };
    }

    // Fallback: left side or bottom-right corner inside viewport
    if (spaceLeft >= maxW + margin * 2) {
      return {
        width: maxW,
        left: targetRect.left - maxW - 14,
        top: Math.max(margin, Math.min(viewport.h - estHeight - margin, targetRect.top)),
      };
    }

    return {
      width: maxW,
      bottom: margin,
      right: margin,
    };
  }, [targetRect, viewport]);

  if (!isOpen || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  const renderStepIcon = (icon: TourStep['icon']) => {
    const cls = 'w-4 h-4 text-[#115E4B] dark:text-[#34D399]';
    switch (icon) {
      case 'activity':
        return <FlaskConical className={cls} />;
      case 'oscilloscope':
        return <Activity className={cls} />;
      case 'phasors':
        return <Compass className={cls} />;
      case 'frequency':
        return <LineChart className={cls} />;
      case 'params':
        return <SlidersHorizontal className={cls} />;
      case 'data':
        return <FileSpreadsheet className={cls} />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] pointer-events-none"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ro' ? 'Tur ghidat laborator' : 'Guided Lab Tour'}
    >
      {/* 4-quadrant dimmed backdrop leaving highlighted target sharp and interactive */}
      {targetRect ? (
        <>
          <div
            className="fixed left-0 right-0 top-0 bg-[#08120F]/65 backdrop-blur-[1.5px] pointer-events-auto transition-all duration-200"
            style={{ height: Math.max(0, targetRect.top) }}
            onClick={() => onClose(false)}
          />
          <div
            className="fixed left-0 right-0 bottom-0 bg-[#08120F]/65 backdrop-blur-[1.5px] pointer-events-auto transition-all duration-200"
            style={{ top: targetRect.top + targetRect.height }}
            onClick={() => onClose(false)}
          />
          <div
            className="fixed left-0 bg-[#08120F]/65 backdrop-blur-[1.5px] pointer-events-auto transition-all duration-200"
            style={{
              top: targetRect.top,
              height: targetRect.height,
              width: Math.max(0, targetRect.left),
            }}
            onClick={() => onClose(false)}
          />
          <div
            className="fixed right-0 bg-[#08120F]/65 backdrop-blur-[1.5px] pointer-events-auto transition-all duration-200"
            style={{
              top: targetRect.top,
              height: targetRect.height,
              left: targetRect.left + targetRect.width,
            }}
            onClick={() => onClose(false)}
          />
          {/* Spotlight Focus Ring */}
          <div
            className="fixed pointer-events-none rounded-2xl border-2 border-[#34D399] shadow-[0_0_0_4px_rgba(16,185,129,0.24)] transition-all duration-200"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
          />
        </>
      ) : (
        <div
          className="fixed inset-0 bg-[#08120F]/65 backdrop-blur-[1.5px] pointer-events-auto"
          onClick={() => onClose(false)}
        />
      )}

      {/* Floating Guided Tour Card */}
      <div
        className="fixed z-[72] pointer-events-auto bg-white dark:bg-[#141F1C] border border-[#CBE0D6] dark:border-[#245948] rounded-2xl shadow-2xl p-4 sm:p-5 space-y-3 transition-all duration-200"
        style={popoverStyle}
      >
        {/* Header: Badge + Close */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E8F3EE] dark:bg-[#15362C] text-[#0E5443] dark:text-[#6EE7B7] text-[11px] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {lang === 'ro'
                ? `Tur ghidat · Pasul ${stepIndex + 1} din ${steps.length}`
                : `Guided Tour · Step ${stepIndex + 1} of ${steps.length}`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose(false);
            }}
            className="p-1.5 rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#1E2E29] text-[#5A6C65] dark:text-[#98ABA3] cursor-pointer"
            aria-label={lang === 'ro' ? 'Închide turul ghidat' : 'Close tour'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Title & Explanation */}
        <div className="space-y-1.5">
          <h3 className="font-display font-bold text-base text-[#14201C] dark:text-[#E8EFEA] flex items-center gap-2">
            {renderStepIcon(currentStep.icon)}
            <span>{lang === 'ro' ? currentStep.titleRo : currentStep.titleEn}</span>
          </h3>
          <p className="text-xs sm:text-[13px] text-[#3C4E47] dark:text-[#C4D3CC] leading-relaxed">
            {lang === 'ro' ? currentStep.descriptionRo : currentStep.descriptionEn}
          </p>
          {(currentStep.hintRo || currentStep.hintEn) && (
            <div className="rounded-xl bg-[#FAFBF9] dark:bg-[#192622] border border-[#E2E8E5] dark:border-[#263832] px-3 py-2 text-[11px] text-[#0E5443] dark:text-[#6EE7B7] font-medium">
              💡 {lang === 'ro' ? currentStep.hintRo : currentStep.hintEn}
            </div>
          )}
        </div>

        {/* Step Dots + Controls */}
        <div className="pt-2 border-t border-[#ECEFEA] dark:border-[#243630] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Pași tutorial">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeStep(idx);
                }}
                aria-label={`${lang === 'ro' ? 'Pasul' : 'Step'} ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === stepIndex
                    ? 'w-5 bg-[#115E4B] dark:bg-[#34D399]'
                    : 'w-2 bg-[#D4DDD8] dark:bg-[#2F443D] hover:bg-[#9FB3AA] dark:hover:bg-[#49665C]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose(false);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5A6C65] dark:text-[#98ABA3] hover:text-[#14201C] dark:hover:text-[#E8EFEA] cursor-pointer"
            >
              {lang === 'ro' ? 'Sari peste' : 'Skip'}
            </button>

            {!isFirst && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeStep(stepIndex - 1);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#D4DDD8] dark:border-[#2A3C35] bg-white dark:bg-[#192622] hover:bg-[#F3F6F4] dark:hover:bg-[#22332D] text-xs font-semibold text-[#23322D] dark:text-[#E8EFEA] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{lang === 'ro' ? 'Înapoi' : 'Back'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  soundEngine.playCorrect();
                  onClose(true);
                } else {
                  soundEngine.playClick();
                  onChangeStep(stepIndex + 1);
                }
              }}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#115E4B] dark:bg-[#197A60] hover:bg-[#0D4C3C] dark:hover:bg-[#146550] text-white text-xs font-semibold cursor-pointer shadow-xs"
            >
              <span>
                {isLast
                  ? lang === 'ro'
                    ? 'Începe experimentul'
                    : 'Finish tour'
                  : lang === 'ro'
                  ? 'Înainte'
                  : 'Next'}
              </span>
              {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
