// Near-black hero band with signatures, centered headline and scalloped tear.
// Content staggers in on load; respects reduced motion.

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import SignatureField from './SignatureField';
import ScallopEdge from './ScallopEdge';

interface HeroBandProps {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  ctaLabel?: string;
  onCta?: () => void;
  signatures?: number;
}

export default function HeroBand({
  eyebrow,
  title,
  lead,
  ctaLabel,
  onCta,
  signatures = 120,
}: HeroBandProps) {
  const reduce = useReducedMotion();

  const container = {
    hidden: {},
    show: {
      transition: reduce ? { staggerChildren: 0 } : { staggerChildren: 0.1, delayChildren: 0.05 },
    },
  };

  const item = {
    hidden: reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 },
    show: {
      opacity: 1,
      y: 0,
      transition: reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' as const },
    },
  };

  return (
    <section className="relative bg-primary text-on-primary">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative min-h-[567px] flex flex-col items-center justify-center text-center px-4 py-24"
      >
        <SignatureField count={signatures} />
        <motion.p variants={item} className="type-mono text-on-primary-muted relative z-10 mb-6">
          {eyebrow}
        </motion.p>
        <motion.h1 variants={item} className="type-display text-on-primary relative z-10 max-w-[820px]">
          {title}
        </motion.h1>
        {lead ? (
          <motion.p variants={item} className="type-body text-on-primary-muted relative z-10 mt-6 max-w-[560px]">
            {lead}
          </motion.p>
        ) : null}
        {ctaLabel ? (
          <motion.button
            variants={item}
            type="button"
            onClick={onCta}
            className="relative z-10 mt-9 inline-flex items-center gap-2 h-[50px] px-6 rounded-pill bg-smoke text-on-primary type-pill transition-transform hover:scale-[1.03]"
          >
            {ctaLabel}
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2 6h7M6 3l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </motion.button>
        ) : null}
      </motion.div>
      <div className="relative z-10">
        <ScallopEdge />
      </div>
    </section>
  );
}
