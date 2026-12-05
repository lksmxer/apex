// Inline key chip with a 1px border and a 2px bottom ledge.

import type { ReactNode } from 'react';

interface KeyChipProps {
  children: ReactNode;
  large?: boolean;
}

export default function KeyChip({ children, large = false }: KeyChipProps) {
  return (
    <kbd
      className={`inline-flex items-center justify-center bg-canvas text-ink border border-key-border type-key ${
        large ? 'rounded-sm h-[31px] px-[9px] shadow-[0_3px_0_#d2d2d2]' : 'rounded-xs h-[24px] px-[6px] shadow-[0_2px_0_#d2d2d2]'
      }`}
    >
      {children}
    </kbd>
  );
}
