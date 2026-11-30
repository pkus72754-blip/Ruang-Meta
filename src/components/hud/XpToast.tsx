import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, CheckCircle2, Sparkles } from 'lucide-react';
import { XpToastItem } from '../../types/classroom';

interface XpToastProps {
  toasts: XpToastItem[];
}

export const XpToast: React.FC<XpToastProps> = ({ toasts }) => {
  return (
    <div
      className="pointer-events-none fixed top-20 right-4 sm:right-6 z-[60] flex flex-col gap-2.5 max-w-xs w-full"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const isLevelUp = toast.variant === 'levelup';
          const isSync = toast.variant === 'sync';
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className={`rounded-xl px-4 py-3 border shadow-lg backdrop-blur-md flex items-center gap-3 ${
                isLevelUp
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : isSync
                  ? 'bg-emerald-950/95 text-white border-emerald-500/60'
                  : 'bg-slate-900/95 text-white border-sky-500/60 dark:bg-slate-800/95'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  isLevelUp
                    ? 'bg-slate-950/15 text-slate-950'
                    : isSync
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-sky-500/20 text-sky-400'
                }`}
              >
                {isLevelUp ? (
                  <Award className="w-5 h-5" />
                ) : isSync ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <Sparkles className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold truncate">
                    {toast.title}
                  </span>
                  {typeof toast.xpAmount === 'number' && toast.xpAmount > 0 && (
                    <span className="font-mono text-xs font-extrabold tabular-nums text-emerald-400 shrink-0">
                      +{toast.xpAmount} XP
                    </span>
                  )}
                </div>
                {toast.subtitle && (
                  <p
                    className={`text-[11px] truncate mt-0.5 ${
                      isLevelUp ? 'text-slate-900/85 font-medium' : 'text-slate-300'
                    }`}
                  >
                    {toast.subtitle}
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
