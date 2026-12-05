// 75px question row with hairline rule and accordion answer (animated height/opacity).

import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

interface FaqRowProps {
  question: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export default function FaqRow({ question, children, defaultOpen = false }: FaqRowProps) {
  const [open, setOpen] = useState(defaultOpen);
  const reduce = useReducedMotion();

  return (
    <div className="border-b border-hairline">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full min-h-[75px] py-6 flex items-center justify-between gap-6 text-left"
        aria-expanded={open}
      >
        <span className="type-title text-ink">{question}</span>
        <ChevronDown
          size={20}
          strokeWidth={1.5}
          className={`shrink-0 text-ink-inactive transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {reduce ? (
        open ? (
          <div className="max-w-[590px] pb-9 pt-1 type-body-sm text-ink">{children}</div>
        ) : null
      ) : (
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="max-w-[590px] pb-9 pt-1 type-body-sm text-ink">{children}</div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      )}
    </div>
  );
}
