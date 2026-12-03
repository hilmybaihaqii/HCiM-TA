import React from 'react';

/*
 * Logo resmi Cardivex, "Gate": huruf c sebagai membran sel, satu molekul obat (titik merah) di mulut kanalnya.
 * Satu sumber untuk seluruh web; favicon (app/icon.svg) memakai geometri yang sama, splash & layar
 * "Please wait" memakai LOGO_RING untuk huruf c-nya.
 */

export const LOGO_RING = 'M43 19.5 A18 18 0 1 0 43 44.5';

export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="7 9 50 46" className={`logo-mark overflow-visible ${className}`} aria-hidden="true">
      <path className="logo-ring" d={LOGO_RING} pathLength={1} fill="none" stroke="currentColor" strokeWidth={10} strokeLinecap="round" />
      <circle className="logo-dot" cx={51} cy={32} r={6} fill="var(--accent-red)" />
    </svg>
  );
}

/** Mark + wordmark "cardivex." (footer & 404). Ukuran mengikuti font-size elemen pembungkus. */
export default function Logo({ periodClassName = 'text-accent', className = '' }: {
  periodClassName?: string;
  className?: string;
}) {
  return (
    <span className={`logo inline-flex items-center gap-[0.3em] ${className}`}>
      <LogoMark className="h-[0.82em] w-[0.89em] shrink-0" />
      <span>
        cardivex<span className={periodClassName}>.</span>
      </span>
    </span>
  );
}
