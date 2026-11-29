import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Info, X, Zap } from 'lucide-react';
import { Language } from '../types/circuit';

export type ToastVariant = 'measurement' | 'resonance' | 'info';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  lang: Language;
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  lang,
  onDismiss,
}) => {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isResonance = toast.variant === 'resonance';
          const isMeasurement = toast.variant === 'measurement';

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              role="status"
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border p-3.5 shadow-lg backdrop-blur-xs flex items-start gap-3 ${
                isResonance
                  ? 'bg-[#ECFDF5]/95 dark:bg-[#102E25]/95 border-[#10B981] dark:border-[#34D399] text-[#064E3B] dark:text-[#ECFDF5]'
                  : isMeasurement
                  ? 'bg-white/95 dark:bg-[#141F1C]/95 border-[#B6D7C9] dark:border-[#245948] text-[#14201C] dark:text-[#E8EFEA]'
                  : 'bg-white/95 dark:bg-[#141F1C]/95 border-[#DCE3DF] dark:border-[#263832] text-[#14201C] dark:text-[#E8EFEA]'
              }`}
            >
              {/* Left Accent Bar */}
              <span
                aria-hidden="true"
                className={`absolute left-0 top-0 bottom-0 w-1 ${
                  isResonance
                    ? 'bg-gradient-to-b from-[#10B981] to-[#F59E0B]'
                    : isMeasurement
                    ? 'bg-[#115E4B] dark:bg-[#34D399]'
                    : 'bg-[#0284C7] dark:bg-[#38BDF8]'
                }`}
              />

              {/* Icon */}
              <div
                className={`mt-0.5 ml-1 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isResonance
                    ? 'bg-[#D1FAE5] dark:bg-[#154A3A] text-[#047857] dark:text-[#34D399]'
                    : isMeasurement
                    ? 'bg-[#E8F3EE] dark:bg-[#15362C] text-[#115E4B] dark:text-[#34D399]'
                    : 'bg-[#E0F2FE] dark:bg-[#0F2C3D] text-[#0284C7] dark:text-[#38BDF8]'
                }`}
              >
                {isResonance ? (
                  <Zap className="w-4 h-4 fill-current" />
                ) : isMeasurement ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Info className="w-4 h-4" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="font-display font-bold text-xs sm:text-[13px] leading-snug">
                  {toast.title}
                </div>
                {toast.description && (
                  <p
                    className={`mt-0.5 text-[11px] sm:text-xs font-mono leading-relaxed ${
                      isResonance
                        ? 'text-[#065F46] dark:text-[#A7F3D0]'
                        : 'text-[#4C5E57] dark:text-[#98ABA3]'
                    }`}
                  >
                    {toast.description}
                  </p>
                )}
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#5A6C65] dark:text-[#98ABA3] shrink-0 cursor-pointer transition-colors"
                aria-label={lang === 'ro' ? 'Închide notificarea' : 'Dismiss notification'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
