'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatBlock, type BlockCurrent, type CurrentBlock } from '@/lib/channelBlock';
import type { Series } from '../../pipeline/components/TraceChart';
import { SectionHead } from './ui';
import { CellArt, CellMotion, TissueInset } from './cell/CellArt';
import ChannelFlow, { type TracesState } from './cell/ChannelFlow';
import SourceLinks from './cell/SourceLinks';
import { PARTS, type PartId } from './cell/cellParts';
import styles from './cell/cell.module.css';

/*
 * "Inside the cell": dari jaringan otot jantung ke satu kardiomiosit ventrikel (sel yang disimulasikan),
 * lalu alur sebab-akibat run ini: obat menghambat channel -> bentuk detak berubah -> 11 biomarker diukur.
 * Biomarker sengaja TIDAK dipetakan ke channel tertentu: setiap biomarker diukur dari kurva utuh,
 * jadi setiap channel yang dihambat bisa menggeser semuanya. Simulasi hanya memberi efek gabungan.
 */

/** Blok tiap arus per dosis (kolom = dosis) */
function BlockTable({ blocks, currents }: { blocks: CurrentBlock[]; currents: BlockCurrent[] }) {
  const rows = blocks.filter(b => currents.includes(b.current));
  const doses = rows.find(r => r.doses.length)?.doses.map(d => d.dose) ?? [];
  if (!doses.length) return <p className="mt-2 text-sm text-foreground/60">No IC50 for this drug</p>;
  return (
    <>
      <table className="mt-3 w-full text-sm tabular-nums">
        <thead>
          <tr className="text-xs text-foreground/55">
            <th className="py-1.5 text-left font-normal">Block at</th>
            {doses.map(d => <th key={d} className="py-1.5 text-right font-mono font-normal">{`${d}×`}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.current} className="border-t border-foreground/8">
              <td className="py-2 font-mono text-foreground">{r.current}</td>
              {doses.map((d, i) => (
                <td key={d} className="py-2 text-right text-foreground/80">{r.doses[i] ? formatBlock(r.doses[i].block) : '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-foreground/55">Doses are multiples of Cmax.</p>
    </>
  );
}

export default function CellDiagram({ ratios, control, blocks, apSeries, caSeries, dosesLabel, tracesState = 'ready' }: {
  ratios: (number | null)[];
  control?: Record<string, number | null>;
  /** Blok INa, INaL, ICaL per dosis pada run ini */
  blocks: CurrentBlock[];
  apSeries: Series[];
  caSeries: Series[];
  /** mis. "1–4× Cmax" */
  dosesLabel?: string;
  tracesState?: TracesState;
}) {
  const [selected, setSelected] = useState<PartId>('herg');
  const part = PARTS[selected];

  return (
    <section aria-labelledby="cell-diagram-heading">
      <SectionHead id="cell-diagram-heading" title="Inside the cell" />
      <p className="mt-2 max-w-2xl text-sm text-foreground/70 leading-relaxed">
        The simulation runs one heart muscle cell from the ventricle wall, a ventricular cardiomyocyte. The heart also has fibroblasts, endothelial and smooth muscle cells. CiPA leaves them out because the beat of this cell is what sets the QT interval.
      </p>

      {/* Dari jaringan ke satu sel: ruas yang ditandai di lingkaran = gambar yang diperbesar di bawahnya */}
      <div className="mt-8 flex flex-col items-center">
        <p className="mb-2 text-xs text-foreground/60">Heart muscle tissue, ventricle wall</p>
        <div className="relative z-10"><TissueInset /></div>
        <div className={`-mt-16 h-[6.5rem] w-full max-w-3xl sm:h-28 ${styles.zoom}`} aria-hidden="true" />
        <div className="relative w-full max-w-3xl">
          <span className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-foreground/10 bg-background px-3 py-1 text-[11px] text-foreground/70">
            The marked cell, enlarged
          </span>
          <div className="relative overflow-hidden rounded-2xl bg-foreground/[0.025] pt-3 [contain:paint] sm:pt-0">
            {/* Lapisan gerak harus sejajar persis dengan gambar, jadi keduanya dibungkus tanpa padding */}
            <div className="relative">
              <CellArt selected={selected} onSelect={setSelected} />
              <CellMotion selected={selected} />
            </div>
          </div>
        </div>
        <p className="mt-3 max-w-xl text-center text-xs text-foreground/55 leading-relaxed">
          Select a channel, the membrane or the SR. These are the parts the model simulates. The rest of the cell is drawn for context only.
        </p>
      </div>

      {/* Penjelasan bagian yang dipilih */}
      <div aria-live="polite" className="mx-auto mt-8 max-w-3xl md:min-h-[13rem]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selected}
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-10"
          >
            <div className="min-w-0">
              <p className="text-xs text-foreground/60">{part.kind}</p>
              <h4 className="mt-1 text-xl font-medium tracking-tight text-foreground">{part.title}</h4>
              <p className="mt-0.5 text-sm text-foreground/60">{part.subtitle}</p>
              <p className="mt-3 text-sm text-foreground/80 leading-relaxed">{part.text}</p>
              {part.flow && (
                <p className="mt-3 inline-flex items-center gap-2 text-sm text-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ background: part.flow.color }} aria-hidden="true" />
                  {part.flow.text}
                </p>
              )}
              <div className="mt-4"><SourceLinks sources={part.sources} /></div>
            </div>
            <div className="min-w-0 border-t border-foreground/10 pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
              <p className="text-xs text-foreground/60">In this simulation</p>
              <p className="mt-2 text-sm text-foreground/80 leading-relaxed">{part.note}</p>
              {part.currents && <BlockTable blocks={blocks} currents={part.currents} />}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <ChannelFlow
        ratios={ratios} control={control} blocks={blocks}
        apSeries={apSeries} caSeries={caSeries} dosesLabel={dosesLabel} tracesState={tracesState}
      />
    </section>
  );
}
