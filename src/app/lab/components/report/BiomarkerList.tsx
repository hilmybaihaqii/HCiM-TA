'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { FEATURES, formatChange, ratioChange } from '@/lib/pipeline';
import { formatComma } from '@/lib/decimal';
import { BIOMARKERS } from '@/data/compounds';
import { isStrongChange } from '@/lib/biomarkerHighlight';
import { getTierCssVar } from '@/lib/tierColor';
import type { ShapData } from '@/lib/predict';
import { BIOMARKER_INFO, SHORT_DESC } from './biomarkerText';
import { EcgTrace } from './HeartbeatLoader';
import GuideLink from '../GuideLink';
import { SectionHead, TabRail, secondaryBtn } from './ui';

/*
 * 11 biomarker:
 *   1. Main drivers : urutan SHAP, biomarker yang paling menggerakkan model (dari /explain)
 *   2. Drug effect  : perubahan tiap biomarker dari sel tanpa obat. Hanya ada bila hasil simulasi
 *      (nilai sel tanpa obat & dengan obat) dikirim backend, yaitu Full Pipeline. Digital Lab dan
 *      catatan admin hanya menyimpan 11 rasio + SHAP, jadi slide ini tidak ditampilkan di sana.
 * Ketuk satu baris di slide mana pun untuk membaca artinya & angka lengkapnya.
 * Merah hanya untuk perubahan kuat (isStrongChange); warna tier untuk dorongan SHAP ke arah hasil.
 */

type Feature = (typeof FEATURES)[number];

const ZEBRA = 'odd:bg-[color-mix(in_srgb,var(--foreground)_3.5%,var(--background))]';
const numFmt = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4 });
const fmtNum = (v?: number | null) => (typeof v === 'number' && Number.isFinite(v) ? numFmt.format(v) : '—');
/** Nilai Digital Lab seperti saat diketik: koma desimal, maks. 6 angka penting (membuang sisa pembulatan float dari server) */
const fmtEntered = (v?: number | null) =>
  typeof v === 'number' && Number.isFinite(v) ? formatComma(Number(v.toPrecision(6))) : '—';
const fmtShap = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(3)}`;

/** Kalimat pengaruh ke model untuk satu biomarker (dari SHAP) */
function influenceSentence(shap: number | undefined, rank: number, tier?: string): string | null {
  if (typeof shap !== 'number' || !tier) return null;
  if (Math.abs(shap) < 0.005) return 'In this result it had almost no effect on the model.';
  if (rank <= 3) {
    return shap > 0
      ? `In this result it was one of the main reasons the model chose ${tier}.`
      : `In this result it was one of the main things holding the model back from ${tier}.`;
  }
  return shap > 0
    ? `In this result it nudged the model toward ${tier}.`
    : `In this result it nudged the model away from ${tier}.`;
}

/* ---------- Potongan tampilan ---------- */

/** Bar dua arah dari garis tengah. value -1..1. `color` = warna CSS untuk bar yang ditonjolkan. */
function SplitBar({ value, tone, color }: { value: number | null; tone: 'accent' | 'muted' | 'away'; color?: string }) {
  return (
    <span className="relative h-2" aria-hidden="true">
      <span className="absolute left-1/2 -top-1 -bottom-1 w-px bg-foreground/25" />
      {value !== null && (
        <motion.span
          className={`absolute top-0 bottom-0 rounded-full ${color ? '' : tone === 'accent' ? 'bg-accent' : tone === 'away' ? 'bg-foreground/45' : 'bg-foreground/30'}`}
          style={{ ...(value >= 0 ? { left: '50%' } : { right: '50%' }), ...(color ? { background: color } : {}) }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(1, Math.abs(value)) * 50}%` }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        />
      )}
    </span>
  );
}

/** Ponsel: kolom kecil rata tengah (tiga berdampingan). Desktop: baris label kiri, nilai kanan. */
function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="text-center md:text-left md:flex md:items-baseline md:justify-between md:gap-4 md:py-2.5">
      <dt className="text-[11px] md:text-xs text-foreground/70">{label}</dt>
      <dd className={`mt-1 md:mt-0 font-mono text-sm tabular-nums ${accent ? 'text-accent font-semibold' : 'text-foreground'}`}>{value}</dd>
    </div>
  );
}

/** Baris yang bisa dibuka; isi ringkas mengikuti `grid`, detail selebar penuh di bawahnya */
function Row({ grid, open, onToggle, panelId, cells, detail }: {
  grid: string; open: boolean; onToggle: () => void; panelId: string; cells: React.ReactNode; detail: React.ReactNode;
}) {
  return (
    <li className={`rounded-chip ${ZEBRA}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId} className={`${grid} w-full px-2 sm:px-3 py-3 text-left group`}>
        {cells}
        <ChevronDown className={`w-4 h-4 text-foreground/60 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            {detail}
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Name({ k, mark, open, markColor }: { k: Feature; mark?: boolean; open: boolean; markColor?: string }) {
  return (
    <span className="min-w-0 truncate text-sm">
      <span className={`font-medium transition-colors ${open ? 'text-action' : 'text-foreground group-hover:text-action'}`}>{k}</span>
      {mark && <span className="ml-1.5 text-foreground/70" style={markColor ? { color: markColor } : undefined} aria-label="main driver">●</span>}
      <span className="hidden sm:inline ml-2 text-xs text-foreground/60">{SHORT_DESC[k]}</span>
    </span>
  );
}

function ColumnHead({ grid, children }: { grid: string; children: React.ReactNode }) {
  return <div className={`${grid} px-2 sm:px-3 pb-2 text-[11px] text-foreground/60 border-b border-foreground/10`}>{children}</div>;
}

/* ---------- Kolom tiap slide ---------- */

// Slide 1: nama | bar SHAP | angka SHAP | panah
const DRIVER_GRID = 'grid grid-cols-[6.25rem_1fr_3.75rem_1rem] sm:grid-cols-[14rem_1fr_5rem_1rem] items-center gap-3 sm:gap-5';
// Slide 2 (dengan nilai mentah): nama | bar | tanpa obat | dengan obat | % | panah. Ponsel: nama | bar | % | panah.
const CHANGE_GRID_RAW = 'grid grid-cols-[6.25rem_1fr_3.25rem_1rem] sm:grid-cols-[12rem_1fr_5rem_5rem_4rem_1rem] items-center gap-3 sm:gap-4';

const SLIDES = [
  { id: 'drivers', label: 'Main drivers' },
  { id: 'change', label: 'Drug effect' },
] as const;
/** Digital Lab (hasil & riwayat): slide kedua berisi 11 nilai yang dimasukkan */
const INPUT_SLIDES = [
  { id: 'drivers', label: 'Main drivers' },
  { id: 'values', label: 'Values entered' },
] as const;
/** Daftar nilai: biomarker | kategori (layar lebar) | nilai */
const VALUES_GRID = 'grid grid-cols-[1fr_auto] sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_8rem] items-center gap-x-4 sm:gap-x-6';
const CATEGORY = Object.fromEntries(BIOMARKERS.map(b => [b.id, b.cat])) as Record<string, string>;

export default function BiomarkerList({ ratios, control, drug, tier, shap, explaining = false, shapError, onExplain, driversNote, meta, emptyDriversMessage, showInputs = false }: {
  ratios: (number | null)[];
  /** Nilai mentah sel tanpa obat (Full Pipeline) */
  control?: Record<string, number | null>;
  /** Nilai mentah dengan obat (Full Pipeline) */
  drug?: Record<string, number | null>;
  /** Tier yang diprediksi */
  tier?: string;
  shap?: ShapData | null;
  explaining?: boolean;
  shapError?: string;
  /** Muat ulang SHAP (dipakai kalau gagal atau belum ada) */
  onExplain?: () => void;
  /** Catatan khusus asal SHAP (mis. Full Pipeline yang berbasis mean) */
  driversNote?: React.ReactNode;
  /** Teks meta pada judul bagian */
  meta?: React.ReactNode;
  /** Pesan statis jika SHAP kosong/tidak tersedia (mis. Full Pipeline tanpa retry client-side) */
  emptyDriversMessage?: React.ReactNode;
  /** Tanpa data simulasi: tambahkan tab "Values entered" (riwayat Digital Lab) */
  showInputs?: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [slide, setSlide] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  /** Slide tujuan saat berpindah lewat tab (scroll halus); selama itu index tidak diubah oleh scroll */
  const target = useRef<number | null>(null);
  const settle = useRef(0);
  useEffect(() => () => window.clearTimeout(settle.current), []);
  const hasRaw = !!(control || drug);
  // Dengan data simulasi: SHAP + efek obat. Riwayat Digital Lab: SHAP + nilai yang dimasukkan. Selain itu cukup SHAP.
  const tabbed = hasRaw || showInputs;
  const slides = hasRaw ? SLIDES : INPUT_SLIDES;
  const knownTier = tier && tier !== 'unknown' ? tier : undefined;
  const tierColor = knownTier ? getTierCssVar(knownTier) : undefined;

  /* ---------- data ---------- */
  const base = useMemo(() => {
    const influence = new Map((shap?.contributions ?? []).map(c => [c.biomarker, c.shap]));
    return FEATURES.map((key, i) => ({ key, ratio: ratios[i], change: ratioChange(ratios[i], control?.[key]), shap: influence.get(key) }));
  }, [ratios, control, shap]);

  const drivers = useMemo(() => [...base].sort((a, b) => Math.abs(b.shap ?? 0) - Math.abs(a.shap ?? 0)), [base]);
  const rankOf = useMemo(() => new Map(drivers.map((r, i) => [r.key, shap ? i + 1 : 0])), [drivers, shap]);
  const changes = useMemo(() => [...base].sort((a, b) => Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0)), [base]);

  const maxShap = Math.max(1e-9, ...base.map(r => Math.abs(r.shap ?? 0)));
  const maxDev = Math.max(0.1, ...base.map(r => Math.abs(r.change ?? 0)));

  /* ---------- slide ----------
     Garis aktif di rel tab mengikuti posisi scroll setiap frame (CSS var, tanpa render ulang React),
     jadi geseran jari dan klik tab sama-sama mulus. Index tab hanya berubah sekali per perpindahan. */
  const goTo = (i: number) => {
    const el = scroller.current;
    setSlide(i);
    if (!el) return;
    target.current = i;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  };
  const onScroll = () => {
    const el = scroller.current;
    if (!el || !el.clientWidth) return;
    const pos = el.scrollLeft / el.clientWidth;
    rail.current?.style.setProperty('--rail-pos', String(pos));
    // Scroll berhenti ±120 ms: anggap selesai, sinkronkan index dengan posisi akhir
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      target.current = null;
      setSlide(Math.round(el.scrollLeft / el.clientWidth));
    }, 120);
    if (target.current === null) {
      const i = Math.round(pos);
      setSlide(s => (s === i ? s : i));
    }
  };

  const toggle = (id: string) => setOpen(open === id ? null : id);

  /** Detail satu biomarker: penjelasan + angka (sama di kedua slide) */
  const detail = (r: (typeof base)[number]) => {
    const rank = rankOf.get(r.key) ?? 0;
    const strong = isStrongChange(r.key, r.ratio);
    const influence = influenceSentence(r.shap, rank, knownTier);
    return (
      <div className="px-2 sm:px-3 pb-5 pt-1 grid grid-cols-1 md:grid-cols-[1fr_16rem] gap-5 md:gap-10 items-start">
        <p className="text-sm text-foreground/80 leading-relaxed">
          <span className="font-medium text-foreground">{SHORT_DESC[r.key]}.</span>{' '}
          {BIOMARKER_INFO[r.key]}
          {influence && <> <span className="text-foreground">{influence}</span></>}
          {/* Di sinilah orang bertanya "biomarker ini apa?", jadi tombolnya ke daftar definisi */}
          <span className="mt-4 flex"><GuideLink topic="biomarkers" /></span>
        </p>
        <dl className={`grid ${hasRaw ? 'grid-cols-3' : 'grid-cols-2'} md:grid-cols-1 gap-2 md:gap-0 py-3 md:py-1 md:px-4 rounded-card bg-surface-white/70 md:divide-y md:divide-foreground/10`}>
          {hasRaw ? (
            <>
              <Stat label="Without drug" value={fmtNum(control?.[r.key])} />
              <Stat label="With drug" value={fmtNum(drug?.[r.key])} />
            </>
          ) : (
            <Stat label="Ratio entered" value={fmtEntered(r.ratio)} accent={strong} />
          )}
          <Stat label="Influence" value={rank > 0 ? `#${rank} of 11` : '—'} />
        </dl>
      </div>
    );
  };

  /* ---------- isi slide 1: SHAP ---------- */
  let driversBody: React.ReactNode;
  if (shap) {
    driversBody = (
      <>
        <ColumnHead grid={DRIVER_GRID}>
          <span>Biomarker</span>
          <span className="flex justify-between"><span>← away</span><span>toward →</span></span>
          <span className="text-right">SHAP</span>
          <span />
        </ColumnHead>
        <ul>
          {drivers.map((r, i) => {
            const id = `drivers-${r.key}`;
            const value = typeof r.shap === 'number' ? r.shap / maxShap : null;
            return (
              <Row
                key={r.key}
                grid={DRIVER_GRID}
                open={open === id}
                onToggle={() => toggle(id)}
                panelId={`bm-${id}`}
                cells={
                  <>
                    <Name k={r.key} mark={i < 3} open={open === id} markColor={tierColor} />
                    <SplitBar value={value} tone={(r.shap ?? 0) > 0 ? 'accent' : 'away'} color={(r.shap ?? 0) > 0 ? tierColor : undefined} />
                    <span className={`text-right font-mono text-sm tabular-nums ${i < 3 ? 'text-foreground font-semibold' : 'text-foreground/70'}`}>
                      {typeof r.shap === 'number' ? fmtShap(r.shap) : '—'}
                    </span>
                  </>
                }
                detail={detail(r)}
              />
            );
          })}
        </ul>
      </>
    );
  } else if (explaining) {
    driversBody = (
      <div className="py-10 flex flex-col items-center gap-4 text-center">
        <EcgTrace className="w-full max-w-sm h-14" />
        <p className="text-sm text-foreground/70">Working out which biomarkers moved the model most…</p>
      </div>
    );
  } else {
    driversBody = (
      <div className="py-12 flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-foreground/70 max-w-md text-balance">
          {emptyDriversMessage ?? (
            shapError
              ? `Could not load the main drivers. ${shapError}`
              : onExplain
              ? 'The main drivers for this result are not loaded yet.'
              : 'The driver analysis is not available for this simulation run.'
          )}
        </p>
        {onExplain && knownTier && (
          <button type="button" onClick={onExplain} className={secondaryBtn}>{shapError ? 'Try again' : 'Load main drivers'}</button>
        )}
      </div>
    );
  }

  /* ---------- isi slide 2 (dengan data simulasi): efek obat ---------- */
  const changeGrid = CHANGE_GRID_RAW;
  const changeBody = (
    <>
      <ColumnHead grid={changeGrid}>
        <span>Biomarker</span>
        <span className="flex justify-between"><span>lower</span><span>same</span><span>higher</span></span>
        <span className="hidden sm:block text-right">Without drug</span>
        <span className="hidden sm:block text-right">With drug</span>
        <span className="text-right">Change</span>
        <span />
      </ColumnHead>
      <ul>
        {changes.map(r => {
          const id = `change-${r.key}`;
          const strong = isStrongChange(r.key, r.ratio);
          const rank = rankOf.get(r.key) ?? 0;
          return (
            <Row
              key={r.key}
              grid={changeGrid}
              open={open === id}
              onToggle={() => toggle(id)}
              panelId={`bm-${id}`}
              cells={
                <>
                  <Name k={r.key} mark={rank > 0 && rank <= 3} open={open === id} markColor={tierColor} />
                  <SplitBar value={r.change === null ? null : r.change / maxDev} tone={strong ? 'accent' : 'muted'} />
                  <span className="hidden sm:block text-right font-mono text-sm tabular-nums text-foreground/70">{fmtNum(control?.[r.key])}</span>
                  <span className="hidden sm:block text-right font-mono text-sm tabular-nums text-foreground">{fmtNum(drug?.[r.key])}</span>
                  <span className={`text-right font-mono text-sm tabular-nums ${strong ? 'text-accent font-semibold' : 'text-foreground/70'}`}>
                    {formatChange(r.change)}
                  </span>
                </>
              }
              detail={detail(r)}
            />
          );
        })}
      </ul>
    </>
  );

  /* ---------- isi slide 2 (Digital Lab): nilai yang dimasukkan, urutan input ---------- */
  const valuesBody = (
    <div className="overflow-hidden rounded-card border border-foreground/10 bg-surface-white/70">
      <div className={`${VALUES_GRID} border-b border-foreground/10 bg-foreground/[0.03] px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-foreground/50`}>
        <span>Biomarker</span>
        <span className="hidden sm:block">Category</span>
        <span className="text-right">Value</span>
      </div>
      <ul className="divide-y divide-foreground/8">
        {base.map(r => (
            <li key={r.key} className={`${VALUES_GRID} px-4 py-3`}>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground" data-i18n-skip>{r.key}</span>
                <span className="block truncate text-xs text-foreground/55">{SHORT_DESC[r.key]}</span>
              </span>
              <span className="hidden truncate text-sm text-foreground/65 sm:block">{CATEGORY[r.key]}</span>
              <span className="text-right font-mono text-sm tabular-nums text-foreground" data-i18n-skip>
                {fmtEntered(r.ratio)}
              </span>
            </li>
        ))}
      </ul>
    </div>
  );

  const driversIntro = (
    <p className="mb-4 text-sm text-foreground/70 leading-relaxed">
      Which biomarkers moved the risk model most, from SHAP. Bars to the right pushed it toward this result.{' '}
      <span className="text-foreground/70" style={tierColor ? { color: tierColor } : undefined}>●</span> marks the top three.{' '}
      {driversNote && <span className="block mt-1 text-xs text-foreground/60">{driversNote}</span>}
    </p>
  );

  if (!tabbed) {
    return (
      <section aria-labelledby="biomarkers-heading">
        <SectionHead id="biomarkers-heading" title="11 biomarkers" guideTopic="shap" meta={meta} />
        <div className="mt-5">
          {driversIntro}
          {driversBody}
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="biomarkers-heading">
      <SectionHead id="biomarkers-heading" title="11 biomarkers" guideTopic={slide === 0 ? "shap" : "ratios"} meta={meta ?? <span className="sm:hidden">Swipe to switch</span>} />

      <div className="mt-5">
        <TabRail
          tabs={slides}
          value={slides[slide].id}
          onChange={id => goTo(slides.findIndex(s => s.id === id))}
          label="Biomarker view"
          railRef={rail}
          panelPrefix="slide"
        />
      </div>

      {/* Dua slide berdampingan; geser horizontal dengan snap. Keterangan ikut di dalam slide,
          jadi tidak ada teks di luar yang berganti (dan menggeser tata letak) saat berpindah. */}
      <div
        ref={scroller}
        onScroll={onScroll}
        className="mt-5 flex items-start overflow-x-auto snap-x snap-mandatory overscroll-x-contain scrollbar-hide [scrollbar-width:none] [-webkit-overflow-scrolling:touch]"
      >
        <div id="slide-drivers" role="tabpanel" inert={slide !== 0} className="w-full shrink-0 snap-start snap-always">
          {driversIntro}
          {driversBody}
        </div>
        <div id={`slide-${slides[1].id}`} role="tabpanel" inert={slide !== 1} className="w-full shrink-0 snap-start snap-always">
          {hasRaw ? (
            <>
              <p className="mb-4 text-sm text-foreground/70 leading-relaxed">
                How far each biomarker moved from the drug-free cell, largest first. <span className="text-accent">Red</span>: qNet
                below 0.9, APD50 or APD90 above 1.1, or any other biomarker that moved more than 10%.
              </p>
              {changeBody}
            </>
          ) : (
            <>
              <p className="mb-4 text-sm text-foreground/70 leading-relaxed">
                {'The 11 values entered for this run, in input order.'}
              </p>
              {valuesBody}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
