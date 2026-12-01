'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Loader2 } from 'lucide-react';
import { downloadReportFile, type ReportExportFormat, type ReportKind } from '@/lib/downloadReport';

export interface ReportDownloadControlsProps {
  recordId?: string | null;
  kind: ReportKind;
  disabled?: boolean;
  disabledHint?: string;
  /** Tanggal run (riwayat), baris atas */
  when?: React.ReactNode;
  /** Tombol tambahan di samping, mis. "New prediction" */
  action?: React.ReactNode;
}

const FORMATS: { id: ReportExportFormat; label: string; ext: string }[] = [
  { id: 'pdf', label: 'PDF', ext: '.pdf' },
  { id: 'xlsx', label: 'Excel', ext: '.xlsx' },
];

const EASE = [0.23, 1, 0.32, 1] as const;

/*
 * Blok unduh laporan di header hasil, dua baris:
 *   tanggal
 *   Download full report [ikon]  -> menu PDF / Excel
 * Sama di hasil Digital Lab, Full Pipeline, riwayat pengguna, dan riwayat admin.
 */
export default function ReportDownloadControls({
  recordId,
  kind,
  disabled = false,
  disabledHint = 'Preparing explanation...',
  when,
  action,
}: ReportDownloadControlsProps) {
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [open, setOpen] = useState(false);
  const [loadingFormat, setLoadingFormat] = useState<ReportExportFormat | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const unavailable = disabled || !recordId;
  const hint = disabled ? disabledHint : 'Report record not found.';

  // Tutup menu saat klik di luar
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // Fokus ke pilihan pertama saat menu terbuka (navigasi keyboard)
  useEffect(() => {
    if (open) itemRefs.current[0]?.focus();
  }, [open]);

  // Pesan gagal hilang sendiri
  useEffect(() => {
    if (!errorMessage) return;
    const t = window.setTimeout(() => setErrorMessage(null), 6000);
    return () => window.clearTimeout(t);
  }, [errorMessage]);

  const onMenuKey = (e: React.KeyboardEvent) => {
    const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const handleDownload = async (format: ReportExportFormat) => {
    if (loadingFormat !== null || unavailable || !recordId) return;
    setOpen(false);
    setLoadingFormat(format);
    setErrorMessage(null);
    try {
      await downloadReportFile(recordId, format, kind);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to download the report.');
    } finally {
      setLoadingFormat(null);
    }
  };

  const busy = loadingFormat !== null;

  return (
    <div ref={rootRef} className="relative flex shrink-0 flex-col items-end gap-2 text-right">
      {/* Ponsel: tanggal ditampilkan pemanggil di bawah judul, di sini hanya tombol */}
      {when && <div className="hidden leading-tight sm:block sm:pr-1">{when}</div>}

      <div className="flex items-center gap-2.5">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => { setErrorMessage(null); setOpen(v => !v); }}
          disabled={unavailable || busy}
          title={unavailable ? hint : undefined}
          aria-label={busy ? 'Preparing report...' : 'Download full report'}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          className={`bubble bubble-ink inline-flex items-center gap-2 rounded-full border bg-surface-white py-2 pl-3.5 pr-4 text-[13px] font-medium text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-[border-color,color,box-shadow,translate,scale] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px hover:border-action hover:shadow-sm active:translate-y-0 active:scale-[0.97] disabled:pointer-events-none disabled:text-foreground/40 disabled:shadow-none motion-reduce:translate-none motion-reduce:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action max-sm:h-9 max-sm:w-9 max-sm:justify-center max-sm:gap-0 max-sm:p-0
            ${open ? 'border-action' : 'border-foreground/15'}`}
        >
          {busy
            ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            : <Download className="h-4 w-4 shrink-0" aria-hidden="true" />}
          <span className="max-sm:sr-only">{busy ? 'Preparing report...' : unavailable && disabled ? hint : 'Download full report'}</span>
        </button>
        {action}
      </div>

      {/* Pilihan format */}
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="Report format"
            onKeyDown={onMenuKey}
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: EASE }}
            className="absolute right-0 top-full z-40 mt-2 w-48 origin-top-right rounded-card border border-foreground/10 bg-surface-white p-1.5 text-left shadow-[0_12px_28px_-8px_rgba(0,0,0,0.18)]"
          >
            {FORMATS.map((f, i) => (
              <button
                key={f.id}
                ref={el => { itemRefs.current[i] = el; }}
                type="button"
                role="menuitem"
                onClick={() => void handleDownload(f.id)}
                className="flex w-full items-center justify-between gap-3 rounded-control px-3 py-2 text-sm text-foreground transition-colors hover:bg-foreground/5 focus:bg-foreground/5 focus:outline-none"
              >
                <span className="font-medium">{f.label}</span>
                <span className="font-mono text-xs text-foreground/45">{f.ext}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pesan gagal */}
      <AnimatePresence>
        {errorMessage && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE }}
            className="absolute right-0 top-full z-40 mt-2 w-64 rounded-card border border-accent/25 bg-surface-white px-3 py-2.5 text-left text-xs leading-relaxed text-accent-dark shadow-lg"
          >
            {errorMessage}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
