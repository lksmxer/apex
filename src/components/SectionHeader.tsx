// Centered section opener: mono eyebrow, Reddit Sans heading, intro.

import type { ReactNode } from 'react';

interface SectionHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  className?: string;
}

export function SectionHeader({ eyebrow, title, intro, className = '' }: SectionHeaderProps) {
  return (
    <div className={`max-w-[660px] mx-auto text-center ${className}`}>
      {eyebrow ? <p className="type-mono text-ink-eyebrow mb-4">{eyebrow}</p> : null}
      <h2 className="type-heading-lg text-ink">{title}</h2>
      {intro ? <p className="type-body-lg text-ink-muted mt-5">{intro}</p> : null}
    </div>
  );
}
