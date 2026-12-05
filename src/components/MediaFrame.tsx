// Painterly (monochrome) media frame with a cropped browser window.

import type { ReactNode } from 'react';

interface MediaFrameProps {
  variant?: number;
  children?: ReactNode;
  label?: string;
}

const GRADIENTS = [
  'radial-gradient(120% 120% at 15% 10%, #3a3a3a 0%, #0b0b0b 55%, #000 100%)',
  'linear-gradient(160deg, #222 0%, #0d0d0d 40%, #4a4a4a 100%)',
  'radial-gradient(140% 140% at 85% 15%, #555 0%, #161616 60%, #050505 100%)',
  'linear-gradient(200deg, #111 0%, #2e2e2e 55%, #000 100%)',
];

export default function MediaFrame({ variant = 0, children, label }: MediaFrameProps) {
  return (
    <div
      className="relative w-full max-w-[498px] aspect-[498/378] rounded-[32px] overflow-hidden"
      style={{ background: GRADIENTS[variant % GRADIENTS.length] }}
    >
      {label ? (
        <span className="absolute top-5 left-6 type-mono text-white/50 z-10">{label}</span>
      ) : null}
      {children}
      {/* cropped browser window */}
      <div className="absolute -right-10 -bottom-10 w-[320px] h-[220px] rounded-t-[16px] bg-white/95 shadow-2xl p-3 flex flex-col">
        <div className="flex items-center gap-1.5 mb-3">
          <span className="w-2.5 h-2.5 rounded-full bg-[#d2d2d2]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#d2d2d2]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#d2d2d2]" />
        </div>
        <div className="flex-1 flex flex-col gap-2">
          <div className="h-2 rounded bg-[#e9e9e9] w-3/4" />
          <div className="h-2 rounded bg-[#e9e9e9] w-1/2" />
          <div className="h-2 rounded bg-[#f0f0f0] w-2/3" />
          <div className="mt-auto h-8 rounded-md bg-[#0b0b0b] w-2/3" />
        </div>
      </div>
    </div>
  );
}
