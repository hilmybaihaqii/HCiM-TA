'use client';

import React, { useMemo } from 'react';
import { FEATURES, formatChange, ratioChange } from '@/lib/pipeline';
import { isStrongChange } from '@/lib/biomarkerHighlight';
import { formatBlock, type BlockCurrent, type CurrentBlock } from '@/lib/channelBlock';
import type { Series } from '../../../pipeline/components/TraceChart';
import { SHORT_DESC } from '../biomarkerText';
import SourceLinks from './SourceLinks';
import { SOURCES } from './cellParts';

/*
 * "From channels to biomarkers": tiga langkah sebab-akibat run ini, tanpa kartu (dipisah garis tipis,
 * sama seperti panel penjelasan di atasnya).
 * 1 blok tiap arus  ->  2 bentuk detak (AP & kalsium)  ->  3 sebelas biomarker yang diukur dari detak itu.
 */

export type TracesState = 'ready' | 'loading' | 'error';

const CURRENT_NAME: Record<BlockCurrent | 'IKr', string> = {
  INa: 'Fast sodium',
  INaL: 'Late sodium',
  ICaL: 'L-type calcium',
  IKr: 'hERG potassium',
};

const MEASURED_FROM: { title: string; keys: (typeof FEATURES)[number][] }[] = [
  { title: 'From the voltage', keys: ['qNet', 'dvdtmax', 'vmax', 'vrest', 'APD50', 'APD90', 'max_dv'] },
  { title: 'From the calcium', keys: ['camax', 'carest', 'CaTD50', 'CaTD90'] },
];

const MINI_DOMAIN: [number, number] = [0, 800];
const NO_DRUG_COLOR = '#7C828D';
const DRUG_COLOR = '#862633';

/** Titik kurva di jendela 0–800 ms, dijarangkan supaya ringan */
function useMiniLines(series: Series[]) {
  return useMemo(() => series.map(s => {
    const pts: [number, number][] = [];
    for (let i = 0; i < s.x.length; i++) {
      if (s.x[i] >= MINI_DOMAIN[0] && s.x[i] <= MINI_DOMAIN[1] && Number.isFinite(s.y[i])) pts.push([s.x[i], s.y[i]]);
    }
    const step = Math.max(1, Math.floor(pts.length / 160));
    return { ...s, pts: pts.filter((_, i) => i % step === 0 || i === pts.length - 1) };
  }).filter(l => l.pts.length > 1), [series]);
}

function MiniTrace({ title, lines }: { title: string; lines: ReturnType<typeof useMiniLines> }) {
  const ys = lines.flatMap(l => l.pts.map(p => p[1]));
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const sx = (x: number) => ((x - MINI_DOMAIN[0]) / (MINI_DOMAIN[1] - MINI_DOMAIN[0])) * 240;
  const sy = (y: number) => 76 - ((y - lo) / (hi - lo || 1)) * 70;
  return (
    <figure className="min-w-0">
      <figcaption className="flex items-baseline justify-between gap-2 text-xs text-foreground/60">
        <span>{title}</span>
        <span className="font-mono text-[11px] text-foreground/45">0–800 ms</span>
      </figcaption>
      <svg viewBox="0 0 240 80" preserveAspectRatio="none" className="mt-1.5 block h-20 w-full" aria-hidden="true">
        {lines.map(l => (
          <polyline
            key={l.label}
            points={l.pts.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ')}
            fill="none" stroke={l.color} strokeWidth={l.dashed ? 1.4 : 1.6} strokeDasharray={l.dashed ? '4 3' : undefined}
            vectorEffect="non-scaling-stroke" strokeLinejoin="round"
          />
        ))}
      </svg>
    </figure>
  );
}

function Swatch({ color, dashed }: { color: string; dashed?: boolean }) {
  return (
    <svg width="18" height="4" className="shrink-0" aria-hidden="true">
      <line x1="0" x2="18" y1="2" y2="2" stroke={color} strokeWidth="2" strokeDasharray={dashed ? '4 3' : undefined} />
    </svg>
  );
}

/** Satu langkah alur: nomor kecil + judul, tanpa kotak. Garis pemisah: atas di ponsel, kiri di layar lebar */
function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col border-t border-foreground/10 pt-6 first:border-t-0 first:pt-0 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0 lg:first:border-l-0 lg:first:pl-0">
      <p className="font-mono text-xs text-foreground/45">{`0${n}`}</p>
      <h5 className="mt-1 text-sm font-medium text-foreground">{title}</h5>
      <div className="mt-4 flex flex-1 flex-col">{children}</div>
    </div>
  );
}

export default function ChannelFlow({ ratios, control, blocks, apSeries, caSeries, dosesLabel, tracesState }: {
  ratios: (number | null)[];
  control?: Record<string, number | null>;
  blocks: CurrentBlock[];
  apSeries: Series[];
  caSeries: Series[];
  dosesLabel?: string;
  tracesState: TracesState;
}) {
  const apLines = useMiniLines(apSeries);
  const caLines = useMiniLines(caSeries);
  const hasCurves = tracesState === 'ready' && (apLines.length > 0 || caLines.length > 0);
  const topDose = Math.max(0, ...blocks.flatMap(b => b.doses.map(d => d.dose)));

  return (
    <div className="mt-14 border-t border-foreground/10 pt-10">
      <h4 className="text-base font-medium tracking-tight text-foreground">From channels to biomarkers</h4>
      <p className="mt-1 max-w-2xl text-sm text-foreground/70 leading-relaxed">
        How the drug in this run reaches the 11 biomarkers the model reads.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-8">
        <Step n={1} title="The drug blocks channels">
          <ul className="divide-y divide-foreground/8">
            {blocks.map(b => {
              const max = b.doses.length ? Math.max(...b.doses.map(d => d.block)) : null;
              return (
                <li key={b.current} className="py-2.5 first:pt-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate">
                      <span className="font-mono text-sm text-foreground">{b.current}</span>
                      <span className="ml-2 text-xs text-foreground/55">{CURRENT_NAME[b.current]}</span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums text-foreground">
                      {max === null ? <span className="text-xs text-foreground/50">No IC50</span> : formatBlock(max)}
                    </span>
                  </div>
                  {max !== null && (
                    <div className="mt-2 h-1 rounded-full bg-foreground/8" aria-hidden="true">
                      <div className="h-full rounded-full bg-foreground/55" style={{ width: `${Math.max(1.5, max * 100)}%` }} />
                    </div>
                  )}
                </li>
              );
            })}
            <li className="flex items-baseline justify-between gap-3 py-2.5">
              <span className="min-w-0 truncate">
                <span className="font-mono text-sm text-foreground">IKr</span>
                <span className="ml-2 text-xs text-foreground/55">{CURRENT_NAME.IKr}</span>
              </span>
              <span className="shrink-0 text-xs text-foreground/60">Dynamic</span>
            </li>
          </ul>
          <div className="mt-auto space-y-1 pt-4 text-xs text-foreground/55 leading-relaxed">
            {topDose > 0 && (
              <p><span>Block at the highest dose</span> <span className="font-mono">{`${topDose}× Cmax`}</span></p>
            )}
            <p>hERG uses a dynamic model, so it has no single percentage.</p>
          </div>
        </Step>

        <Step n={2} title="Each beat changes shape">
          {hasCurves ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {apLines.length > 0 && <MiniTrace title="Action potential" lines={apLines} />}
                {caLines.length > 0 && <MiniTrace title="Calcium transient" lines={caLines} />}
              </div>
              <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs text-foreground/55">
                <span className="inline-flex items-center gap-1.5"><Swatch color={NO_DRUG_COLOR} dashed /><span>No drug</span></span>
                <span className="inline-flex items-center gap-1.5">
                  <Swatch color={DRUG_COLOR} /><span>With drug</span>
                  {dosesLabel && <span className="font-mono">{dosesLabel}</span>}
                </span>
              </div>
            </>
          ) : (
            <p className="text-sm text-foreground/55 leading-relaxed">
              {tracesState === 'loading' ? 'Loading the curves...' : 'The curves are not available for this run.'}
            </p>
          )}
        </Step>

        <Step n={3} title="11 biomarkers are measured">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            {MEASURED_FROM.map(group => (
              <div key={group.title} className="min-w-0">
                <p className="text-xs text-foreground/55">{group.title}</p>
                <ul className="mt-1.5">
                  {group.keys.map(key => {
                    const i = FEATURES.indexOf(key);
                    const strong = isStrongChange(key, ratios[i]);
                    return (
                      <li key={key} className="flex items-baseline justify-between gap-2 py-1 text-[13px]" title={SHORT_DESC[key]}>
                        <span className="truncate font-mono text-foreground">{key}</span>
                        <span className={`shrink-0 font-mono tabular-nums ${strong ? 'text-accent font-semibold' : 'text-foreground/70'}`}>
                          {formatChange(ratioChange(ratios[i], control?.[key]))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-auto pt-4 text-xs text-foreground/55">Change from the cell without the drug. Large changes are in red.</p>
        </Step>
      </div>

      <div className="mt-10 max-w-3xl space-y-3 border-t border-foreground/10 pt-6">
        <p className="text-sm text-foreground/70 leading-relaxed">
          Every biomarker is measured from the whole beat, so each blocked channel can move all 11 at once, and they usually move together. The simulation gives their combined effect. It does not split a biomarker change by channel.
        </p>
        <SourceLinks sources={[SOURCES.ohara2011, SOURCES.dutta2017, SOURCES.li2017, SOURCES.li2019]} />
      </div>
    </div>
  );
}
