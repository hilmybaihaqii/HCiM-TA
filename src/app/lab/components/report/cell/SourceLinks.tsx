import React from 'react';
import type { Source } from './cellParts';

/** Baris "Sources: A · B" dengan tautan DOI */
export default function SourceLinks({ sources }: { sources: Source[] }) {
  return (
    <p className="text-xs text-foreground/55 leading-relaxed">
      <span>Sources</span>{': '}
      {sources.map((s, i) => (
        <React.Fragment key={s.href}>
          {i > 0 && ' · '}
          <a
            href={s.href} target="_blank" rel="noopener noreferrer" data-i18n-skip
            className="underline decoration-foreground/25 underline-offset-2 hover:text-foreground"
          >
            {s.label}
          </a>
        </React.Fragment>
      ))}
    </p>
  );
}
