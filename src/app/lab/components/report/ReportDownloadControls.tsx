'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Download, FileSpreadsheet, FileText, Loader2, X } from 'lucide-react';
import { downloadReportFile, type ReportExportFormat, type ReportKind } from '@/lib/downloadReport';

export interface ReportDownloadControlsProps {
  recordId?: string | null;
  kind: ReportKind;
  disabled?: boolean;
  disabledHint?: string;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export default function ReportDownloadControls({
  recordId,
  kind,
  disabled = false,
  disabledHint = 'Preparing explanation...',
}: ReportDownloadControlsProps) {
  const triggerId = useId();
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [isOpen, setIsOpen] = useState(false);
  const [loadingFormat, setLoadingFormat] = useState<ReportExportFormat | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const isActuallyDisabled = disabled || !recordId;

  // Tutup menu dan bersihkan error saat klik di luar
  useEffect(() => {
    if (!isOpen) return;

    const onPointerDownOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDownOutside);
    document.addEventListener('touchstart', onPointerDownOutside);
    return () => {
      document.removeEventListener('mousedown', onPointerDownOutside);
      document.removeEventListener('touchstart', onPointerDownOutside);
    };
  }, [isOpen]);

  // Keyboard navigation untuk menu
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isActuallyDisabled) return;

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
        setFocusedIndex(0);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex(i => (i + 1) % 2);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex(i => (i - 1 + 2) % 2);
      return;
    }

    if (e.key === 'Home') {
      e.preventDefault();
      setFocusedIndex(0);
      return;
    }

    if (e.key === 'End') {
      e.preventDefault();
      setFocusedIndex(1);
      return;
    }

    if (e.key === 'Tab') {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (isOpen && itemRefs.current[focusedIndex]) {
      itemRefs.current[focusedIndex]?.focus();
    }
  }, [isOpen, focusedIndex]);

  const handleDownload = async (format: ReportExportFormat) => {
    if (loadingFormat !== null || isActuallyDisabled || !recordId) return;

    setLoadingFormat(format);
    setErrorMessage(null);
    setIsOpen(false);

    try {
      await downloadReportFile(recordId, format, kind);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to download the report.';
      setErrorMessage(msg);
    } finally {
      setLoadingFormat(null);
    }
  };

  // Tombol light pill konsisten dengan gaya secondaryBtn
  const triggerButton = (
    <button
      ref={triggerRef}
      id={triggerId}
      type="button"
      onClick={() => {
        if (isActuallyDisabled) return;
        setErrorMessage(null);
        setIsOpen(v => !v);
      }}
      disabled={isActuallyDisabled}
      aria-disabled={isActuallyDisabled}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      aria-controls={isOpen ? menuId : undefined}
      aria-label="Download report"
      className={`group inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-action/25 bg-surface-white text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-[background-color,border-color,color,box-shadow,translate,scale] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px hover:border-foreground/35 hover:shadow-sm active:translate-y-0 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none motion-reduce:translate-none motion-reduce:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action shrink-0`}
    >
      {loadingFormat !== null ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-foreground/70" aria-hidden="true" />
      ) : (
        <Download className="w-3.5 h-3.5 text-foreground/70 group-hover:text-foreground transition-colors" aria-hidden="true" />
      )}
      <span>Download</span>
      <ChevronDown
        className={`w-3 h-3 text-foreground/50 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        aria-hidden="true"
      />
    </button>
  );

  return (
    <div ref={containerRef} onKeyDown={handleKeyDown} className="relative inline-block text-left">
      {isActuallyDisabled ? (
        <span title={disabled ? disabledHint : 'Report record not found.'} className="inline-block">
          {triggerButton}
        </span>
      ) : (
        triggerButton
      )}

      {/* Menu dropdown popover */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={menuId}
            role="menu"
            aria-labelledby={triggerId}
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.16, ease: EASE }}
            className="absolute right-0 top-full mt-1.5 z-40 w-52 rounded-card border border-foreground/12 bg-surface-white p-1.5 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)] focus:outline-none"
          >
            <div className="px-2.5 py-1 mb-1 border-b border-foreground/8 flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-wider text-foreground/50">
                English format
              </span>
            </div>

            <button
              ref={el => { itemRefs.current[0] = el; }}
              role="menuitem"
              type="button"
              tabIndex={focusedIndex === 0 ? 0 : -1}
              onClick={() => void handleDownload('pdf')}
              className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-control text-xs text-foreground/85 hover:text-foreground hover:bg-foreground/5 focus:bg-foreground/5 focus:outline-none transition-colors"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                <span className="font-medium">PDF report</span>
              </div>
              <span className="font-mono text-[11px] text-foreground/45">.pdf</span>
            </button>

            <button
              ref={el => { itemRefs.current[1] = el; }}
              role="menuitem"
              type="button"
              tabIndex={focusedIndex === 1 ? 0 : -1}
              onClick={() => void handleDownload('xlsx')}
              className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-control text-xs text-foreground/85 hover:text-foreground hover:bg-foreground/5 focus:bg-foreground/5 focus:outline-none transition-colors"
            >
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-3.5 h-3.5 text-teal shrink-0" aria-hidden="true" />
                <span className="font-medium">Excel spreadsheet</span>
              </div>
              <span className="font-mono text-[11px] text-foreground/45">.xlsx</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Popover pesan error: posisi absolute di bawah pill, right-aligned, tidak menggeser header */}
      <AnimatePresence>
        {errorMessage && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.18, ease: EASE }}
            className="absolute right-0 top-full mt-2 z-50 w-64 rounded-card border border-accent/25 bg-surface-white p-3 shadow-lg text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-accent-dark leading-relaxed pr-1">{errorMessage}</p>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                aria-label="Dismiss"
                className="shrink-0 p-0.5 rounded text-foreground/40 hover:text-foreground transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
