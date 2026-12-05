// Sticky frosted pill tab track. Active option has a sliding primary capsule (layoutId).

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface TabOption {
  id: string;
  label: string;
}

interface StickyTabTrackProps {
  options: TabOption[];
  active: string;
  onChange: (id: string) => void;
}

export default function StickyTabTrack({ options, active, onChange }: StickyTabTrackProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const top = el.getBoundingClientRect().top;
      setStuck(top <= 20);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`sticky top-4 z-50 mx-auto max-w-fit ${stuck ? 'shadow-stuck backdrop-blur' : ''}`}
    >
      <div className="flex items-center gap-1 h-[46px] rounded-full bg-track p-1 overflow-x-auto no-scrollbar max-w-[92vw] border border-black/[0.06]">
        {options.map((o) => {
          const isActive = o.id === active;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onChange(o.id)}
              className={`relative shrink-0 h-[38px] px-4 rounded-full type-tab transition-colors ${
                isActive ? 'text-on-primary' : 'text-ink-inactive hover:text-ink-soft'
              }`}
              aria-pressed={isActive}
            >
              {isActive ? (
                reduce ? (
                  <span className="absolute inset-0 rounded-full bg-primary" aria-hidden="true" />
                ) : (
                  <motion.span
                    layoutId="sticky-tab-pill"
                    className="absolute inset-0 rounded-full bg-primary"
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    aria-hidden="true"
                  />
                )
              ) : null}
              <span className="relative z-10">{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
