'use client';

import React, { useState, useEffect, useRef } from 'react';
import { commaDecimal, formatComma, parseDecimal } from '@/lib/decimal';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { BIOMARKERS, COMPOUND_LIBRARY, DATA_SOURCES, type DataSource, type DrugSet } from '@/data/compounds';
import { getTierColor } from '@/lib/tierColor';

const RISK_LABEL = { low: 'Low risk', intermediate: 'Intermediate risk', high: 'High risk' } as const;
const SOURCE_LABEL = Object.fromEntries(DATA_SOURCES.map(s => [s.id, s.label])) as Record<DataSource, string>;

/** Pilihan bersegmen (rel abu-abu, pil putih untuk yang aktif) */
function Segmented({ label, options, value, onChange }: {
  label: string;
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex w-full sm:w-auto rounded-full border border-foreground/8 bg-foreground/[0.04] p-1">
      {options.map(o => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={`flex-1 sm:flex-none whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-[background-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none focus-visible:ring-2 focus-visible:ring-action/40
              ${active ? 'bg-surface-white text-foreground shadow-[0_1px_3px_rgba(0,0,0,0.12)]' : 'text-foreground/60 hover:text-foreground'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const GROUP_LABEL: Record<DrugSet, string> = { training: 'Training', testing: 'Testing' };

/** Ponsel: satu tombol kecil "Manual · Testing" yang membuka pilihan sumber data & kelompok obat */
function DrugFilter({ source, group, counts, onSource, onGroup }: {
  source: DataSource;
  group: DrugSet;
  counts: Record<DrugSet, number>;
  onSource: (s: DataSource) => void;
  onGroup: (g: DrugSet) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const option = (active: boolean, label: React.ReactNode, onClick: () => void, key: string) => (
    <button
      key={key}
      type="button"
      role="menuitemradio"
      aria-checked={active}
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-3 rounded-control px-3 py-2 text-left text-sm transition-colors ${active ? 'bg-foreground/5 font-medium text-foreground' : 'text-foreground/70 hover:bg-foreground/5'}`}
    >
      <span>{label}</span>
      {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
    </button>
  );

  return (
    <div ref={root} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-full border bg-surface-white py-1.5 pl-2.5 pr-3 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-[border-color,scale] duration-200 active:scale-[0.97] ${open ? 'border-action' : 'border-foreground/15'}`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-foreground/60" aria-hidden="true" />
        <span>{SOURCE_LABEL[source]}</span>
        <span className="text-foreground/35" aria-hidden="true">·</span>
        <span>{GROUP_LABEL[group]}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            className="absolute right-0 top-full z-30 mt-2 w-60 origin-top-right rounded-card border border-foreground/10 bg-surface-white p-1.5 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.18)]"
          >
            <p className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Data source</p>
            {DATA_SOURCES.map(d => option(d.id === source, d.label, () => onSource(d.id), d.id))}
            <div className="my-1.5 h-px bg-foreground/8" />
            <p className="px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Drug group</p>
            {(['training', 'testing'] as const).map(g =>
              option(g === group, `${GROUP_LABEL[g]} (${counts[g]})`, () => { onGroup(g); setOpen(false); }, g))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Sama dengan breakpoint md Tailwind (768px) */
const MOBILE_QUERY = '(max-width: 767.98px)';

export default function LabForm({ onSubmit, initial }: {
  onSubmit: (data: number[]) => void;
  /** Nilai awal (mis. setelah prediksi gagal, supaya isian tidak hilang) */
  initial?: number[];
}) {
  const [values, setValues] = useState<string[]>(() => (initial?.length === 11 ? initial.map(String) : Array(11).fill('')));
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [source, setSource] = useState<DataSource>('manual');
  const [group, setGroup] = useState<DrugSet>('testing');
  const [page, setPage] = useState(0);
  // Nilai awal langsung dari media query (area lab hanya dirender di client), supaya render pertama
  // di ponsel sudah 4 obat, tidak 12 lalu melompat.
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);

  // Ikuti perubahan ukuran layar (rotasi, resize) & reset page langsung di callback event
  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const onChange = () => {
      setIsMobile(mql.matches);
      if (!mql.matches) setPage(0);
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const injectPreset = (presetId: string, presetValues: number[]) => {
    setValues(presetValues.map(formatComma));
    setActivePreset(presetId);
  };

  /** Kosongkan ke-11 kolom (mis. setelah tidak sengaja memilih obat) */
  const clearValues = () => {
    setValues(Array(11).fill(''));
    setActivePreset(null);
  };

  /** Ganti sumber data; obat yang sedang dipilih ikut diisi ulang dari sampel sumber baru */
  const changeSource = (next: DataSource) => {
    setSource(next);
    const drug = COMPOUND_LIBRARY.find(d => d.id === activePreset);
    if (drug) setValues(drug.values[next].map(formatComma));
  };

  const handleManualInput = (idx: number, val: string) => {
    const newVals = [...values];
    // Desimal ditulis dengan koma (titik yang diketik ikut jadi koma); saat dikirim diubah ke angka
    newVals[idx] = commaDecimal(val);
    setValues(newVals);
    setActivePreset(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = values.map(parseDecimal);
    // Jangan pernah mengirim 0 diam-diam untuk nilai yang tidak terbaca
    if (parsed.some(v => v === null)) return;
    onSubmit(parsed as number[]);
  };

  const filledCount = values.filter(v => v !== '').length;
  const invalid = values.map(v => v !== '' && parseDecimal(v) === null);
  const isReady = filledCount === BIOMARKERS.length && !invalid.some(Boolean);

  // Obat di kelompok yang dipilih; di ponsel 4 per halaman, di layar lebar semua sekaligus
  const counts = {
    training: COMPOUND_LIBRARY.filter(d => d.set === 'training').length,
    testing: COMPOUND_LIBRARY.filter(d => d.set === 'testing').length,
  };
  const groupDrugs = COMPOUND_LIBRARY.filter(d => d.set === group);
  const itemsPerPage = isMobile ? 4 : groupDrugs.length;
  const totalPages = Math.max(1, Math.ceil(groupDrugs.length / itemsPerPage));
  const pageDrugs = groupDrugs.slice(page * itemsPerPage, (page + 1) * itemsPerPage);
  const selectedDrug = COMPOUND_LIBRARY.find(d => d.id === activePreset);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="w-full mb-16"
    >
      {/* ID TOUR DITAMBAHKAN DI SINI */}
      <div id="tour-lab-form" className="bg-surface-white/80 backdrop-blur-md border border-foreground/4 shadow-[0_24px_60px_rgba(0,0,0,0.02)] rounded-sheet p-5 md:p-8 relative overflow-hidden">
        
        {/* =========================================================
            1. HEADER MATRIX
            ========================================================= */}
        <div className="pb-6 border-b border-foreground/4 mb-8 relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted font-medium">
              Biomarkers
            </span>
          </div>
          <h3 className="text-xl md:text-2xl font-medium text-foreground tracking-tight mb-2">
            Your 11 biomarker ratios
          </h3>
          <p className="text-[11px] md:text-xs text-muted max-w-2xl leading-relaxed">
            Enter each value as a ratio to the drug-free cell, or fill them all from a known drug below.
          </p>
        </div>

        {/* =========================================================
            2. INPUT GRID (BIOMARKERS)
            ========================================================= */}
        <form onSubmit={handleSubmit} className="relative z-10">
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
            {BIOMARKERS.map((marker, idx) => {
              const hasValue = values[idx] !== '';
              
              return (
                <div 
                  key={marker.id} 
                  className={`relative flex flex-col justify-between bg-foreground/1 border p-4 rounded-card transition-all duration-300 group
                    ${invalid[idx] ? 'border-rose-400/60 bg-surface-white/50' : hasValue ? 'border-foreground/8 bg-surface-white/50' : 'border-foreground/4 hover:bg-surface-white/80'}
                    focus-within:bg-surface-white focus-within:border-action/40 focus-within:ring-4 focus-within:ring-action/5 focus-within:shadow-[0_8px_20px_rgba(0,0,0,0.02)]
                  `}
                >
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-[11px] font-mono font-bold tracking-widest text-muted group-focus-within:text-action transition-colors uppercase cursor-text">
                      {marker.name}
                    </label>
                    <span className="text-[9px] font-mono text-muted/50 bg-foreground/2 px-1.5 py-0.5 rounded-chip border border-foreground/4">
                      {marker.unit}
                    </span>
                  </div>
                  
                  <div className="relative flex items-center">
                    <input
                      type="text" inputMode="decimal" autoComplete="off" spellCheck={false} required placeholder="1,000"
                      aria-invalid={invalid[idx] || undefined}
                      value={values[idx]}
                      onChange={(e) => handleManualInput(idx, e.target.value)}
                      className="w-full bg-transparent border-none p-0 text-lg font-mono text-foreground font-medium placeholder:text-foreground/10 focus:outline-none focus:ring-0 transition-colors"
                    />

                  </div>

                  <div className="mt-4 pt-3 border-t border-foreground/4 flex items-center justify-between">
                    {invalid[idx] ? (
                      <span className="text-[10px] text-rose-600 line-clamp-1">Not a number</span>
                    ) : (
                      <span className="text-[9px] font-mono text-muted/40 tracking-widest uppercase line-clamp-1">
                        {marker.cat}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* =========================================================
              3. PILIH OBAT: sumber data, kelompok training/testing, lalu obatnya
              ========================================================= */}
          <div id="tour-preset-drugs" className="mt-8 pt-8 border-t border-foreground/4">

            <div className="mb-5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 text-[10px] font-bold uppercase tracking-[0.15em] text-foreground">
                  {/* Di ponsel judul dipendekkan supaya muat satu baris dengan tombol filter */}
                  <span className="md:hidden">Known drugs</span>
                  <span className="hidden md:inline">Start from a known drug</span>
                </span>
                {/* Ponsel: pilihan diringkas jadi satu tombol filter di pojok kanan atas */}
                <div className="md:hidden">
                  <DrugFilter
                    source={source}
                    group={group}
                    counts={counts}
                    onSource={changeSource}
                    onGroup={g => { setGroup(g); setPage(0); }}
                  />
                </div>
              </div>
              <p className="text-[11px] md:text-xs text-muted leading-relaxed max-w-2xl">
                Fills in all 11 values with one sample from the CiPA dataset. Pick the data source, then a drug.
              </p>
            </div>

            {/* Layar lebar: sumber data & kelompok obat sebagai pilihan bersegmen */}
            <div className="mb-4 hidden items-center justify-between gap-3 md:flex">
              <Segmented
                label="Data source"
                options={DATA_SOURCES.map(s => ({ id: s.id, label: s.label }))}
                value={source}
                onChange={id => changeSource(id as DataSource)}
              />
              <Segmented
                label="Drug group"
                options={[
                  { id: 'training', label: `Training Set` },
                  { id: 'testing', label: `Testing Set` },
                ]}
                value={group}
                onChange={id => { setGroup(id as DrugSet); setPage(0); }}
              />
            </div>

            {/* Catatan jujur tentang kelompok yang sedang dilihat */}
            <p className="mb-4 text-[11px] md:text-xs leading-relaxed text-foreground/60">
              {group === 'training'
                ? 'The model was trained on these drugs, so its result for them is expected to match the CiPA label.'
                : 'The model never saw these drugs during training, so they show how it handles new compounds.'}
            </p>

            {/* Kartu obat */}
            <div className="relative">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${group}-${page}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
                >
                  {pageDrugs.map(drug => {
                    const isSelected = activePreset === drug.id;
                    const tier = getTierColor(drug.risk);
                    return (
                      <button
                        key={drug.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => injectPreset(drug.id, drug.values[source])}
                        className={`group flex w-full flex-col rounded-card border bg-surface-white text-left text-foreground transition-[border-color,box-shadow,translate,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] motion-reduce:active:scale-100 motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action
                          ${isSelected
                            ? 'border-action ring-1 ring-action shadow-[0_10px_24px_-16px_rgba(0,0,0,0.35)]'
                            : 'border-foreground/10 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-[0_12px_24px_-18px_rgba(0,0,0,0.35)]'}`}
                      >
                        <span className="flex flex-col px-3.5 pt-3 pb-2.5">
                          <span className="flex items-center justify-between gap-2">
                            <span className="min-w-0 truncate text-[15px] font-medium tracking-tight">{drug.name}</span>
                            {isSelected && <Check className="h-4 w-4 shrink-0 text-action" aria-hidden="true" />}
                          </span>
                          {/* Kelas obat & label risiko CiPA dari dataset */}
                          <span className="mt-0.5 flex items-baseline justify-between gap-3 text-xs">
                            <span className="min-w-0 truncate text-foreground/55">{drug.type}</span>
                            <span className={`shrink-0 font-medium ${tier.text}`}>{RISK_LABEL[drug.risk]}</span>
                          </span>
                        </span>
                        {/* Asal nilai yang akan diisi: satu sampel nyata dari sumber yang dipilih */}
                        <span className={`truncate rounded-b-[inherit] border-t px-3.5 py-2 text-[11px] ${isSelected ? 'border-foreground/12 bg-foreground/[0.03] text-foreground/70' : 'border-foreground/8 bg-foreground/[0.015] text-foreground/55'}`}>
                          {`1 sample from ${SOURCE_LABEL[source]} data`}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Halaman (hanya di ponsel) */}
            {totalPages > 1 && (
              <div className="mt-5 flex items-center justify-between gap-3 md:hidden">
                {/* Nomor halaman di kiri, panah di kanan: sejajar dengan tepi kartu */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Page ${idx + 1}`}
                      aria-current={page === idx ? 'page' : undefined}
                      onClick={() => setPage(idx)}
                      className={`w-8 h-8 rounded-full text-[11px] font-mono transition-colors flex items-center justify-center
                        ${page === idx ? 'bg-action text-surface-white' : 'bg-foreground/5 text-muted hover:text-action'}`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous drugs"
                    disabled={page === 0}
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    className="w-8 h-8 rounded-full flex items-center justify-center border border-foreground/10 text-muted transition-colors hover:text-action disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next drugs"
                    disabled={page === totalPages - 1}
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    className="w-8 h-8 rounded-full flex items-center justify-center border border-foreground/10 text-muted transition-colors hover:text-action disabled:opacity-30"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* =========================================================
              4. ACTION FOOTER
              ========================================================= */}
          <div className="mt-10 pt-6 border-t border-foreground/4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-5 sm:gap-6">
            <div className="flex items-center gap-3">
              <div className="flex flex-col">
                <span className="text-[10px] font-mono text-muted uppercase tracking-widest">Filled in</span>
                <span className={`text-sm font-medium ${isReady ? 'text-foreground' : 'text-muted'}`}>
                  {filledCount} of 11 values
                </span>
                {selectedDrug && (
                  <span className="mt-0.5 text-[11px] text-foreground/55">
                    <span data-i18n-skip>{selectedDrug.name}</span>
                    {' · '}
                    <span>{`1 sample from ${SOURCE_LABEL[source]} data`}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex w-full items-center gap-3 sm:w-auto">
            {filledCount > 0 && (
              <button
                type="button"
                onClick={clearValues}
                className="bubble bubble-ink shrink-0 rounded-full border border-foreground/15 bg-surface-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-foreground/75 transition-[border-color,color,scale] duration-200 hover:border-action active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
              >
                Clear
              </button>
            )}
            {/* ID TOUR DITAMBAHKAN DI SINI */}
            <button 
              id="tour-start-button"
              type="submit"
              disabled={!isReady}
              className={`bubble group flex flex-1 sm:flex-none items-center justify-center gap-3 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] transition-all duration-300 rounded-full shadow-lg 
                ${isReady
                  ? 'bg-accent text-surface-white hover:bg-accent-dark hover:shadow-accent/25 hover:scale-[1.02] active:scale-95 cursor-pointer'
                  : 'bg-foreground/10 text-muted/50 shadow-none cursor-not-allowed'
                }
              `}
            >
              Predict risk
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </button>
            </div>
          </div>
        </form>

      </div>
    </motion.div>
  );
}
