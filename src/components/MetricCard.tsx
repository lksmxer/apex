// Compact metric card for results and dashboards. Numeric value counts up on mount.

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface MetricCardProps {
  label: string;
  value: number;
  decimals?: number;
  unit?: string;
  sub?: string;
  tone?: 'default' | 'flag' | 'good';
}

export default function MetricCard({
  label,
  value,
  decimals = 1,
  unit,
  sub,
  tone = 'default',
}: MetricCardProps) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (reduce) {
      setDisplay(value);
      return;
    }
    startRef.current = null;
    let raf = 0;
    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const t = Math.min(1, (now - startRef.current) / 1000);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setDisplay(value * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduce]);

  const toneClass = tone === 'flag' ? 'text-ink' : tone === 'good' ? 'text-ink' : 'text-ink';

  return (
    <div className="rounded-md border border-hairline bg-canvas px-5 py-4">
      <p className="type-mono text-ink-eyebrow mb-2" style={{ textTransform: 'uppercase' }}>
        {label}
      </p>
      <p className={`type-heading-md ${toneClass}`}>
        {display.toFixed(decimals)}
        {unit ? <span className="type-body text-ink-muted ml-1">{unit}</span> : null}
      </p>
      {sub ? <p className="type-body-sm text-ink-muted mt-1">{sub}</p> : null}
    </div>
  );
}
