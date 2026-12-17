// Sticky bottom action bar: title + subline left, ghost + outlined actions right.
// Mobile (≤640px): stacks title above the buttons and hides the subline so nothing truncates.

import { HelpCircle, Play } from 'lucide-react';

interface BottomActionBarProps {
  title: string;
  subline?: string;
  ghostLabel?: string;
  onGhost?: () => void;
  primaryLabel?: string;
  onPrimary?: () => void;
  show?: boolean;
}

export default function BottomActionBar({
  title,
  subline,
  ghostLabel,
  onGhost,
  primaryLabel,
  onPrimary,
  show = true,
}: BottomActionBarProps) {
  if (!show) return null;
  return (
    <div className="fixed bottom-0 inset-x-0 z-50 bg-canvas border-t border-hairline-bar shadow-up-bar px-4 sm:px-8 pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-[1280px] mx-auto flex flex-col gap-3 py-3 sm:min-h-[96px] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-0">
        <div className="min-w-0">
          <p className="type-subtitle text-ink truncate">{title}</p>
          {subline ? (
            <p className="type-body-sm text-ink-subtle truncate hidden sm:block">{subline}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2 sm:shrink-0">
          {ghostLabel && onGhost ? (
            <button
              type="button"
              onClick={onGhost}
              className="inline-flex items-center justify-center gap-2 flex-1 sm:flex-none h-[44px] sm:h-[48px] px-4 sm:px-6 rounded-full type-button-link text-ink-inactive hover:text-ink transition-colors whitespace-nowrap"
            >
              <HelpCircle size={20} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
              {ghostLabel}
            </button>
          ) : null}
          {primaryLabel && onPrimary ? (
            <button
              type="button"
              onClick={onPrimary}
              className="inline-flex items-center justify-center gap-2 flex-1 sm:flex-none h-[44px] sm:h-[48px] px-5 sm:px-6 rounded-full type-button bg-primary text-on-primary border border-primary hover:brightness-95 transition whitespace-nowrap"
            >
              <Play size={20} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
              {primaryLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
