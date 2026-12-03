'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

export interface SplashContextType {
  pageReady: boolean;
  setPageReady: (v: boolean) => void;
  splashDone: boolean;
  setSplashDone: (v: boolean) => void;
  splashStarted: boolean;
  setSplashStarted: (v: boolean) => void;
  readyReason: 'asset' | 'timeout' | null;
}

const SplashContext = createContext<SplashContextType | undefined>(undefined);

/**
 * Splash diputar sekali setiap kali pengunjung masuk ke web (tab atau jendela baru). Refresh dan
 * kembali ke beranda di tab yang sama tidak memutarnya lagi. Disimpan di sessionStorage (per tab).
 * Skrip di <head> (app/layout.tsx) membaca kunci yang sama sebelum halaman tergambar.
 */
export const SPLASH_SEEN_KEY = 'cardivex-splash-seen';
const SEEN_KEY = SPLASH_SEEN_KEY;

/** Tandai splash sudah ditonton (dipanggil saat intro mulai & saat selesai) */
export function markSplashSeen() {
  try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* storage diblokir: splash tampil lagi lain kali */ }
}

/**
 * Status "sudah pernah melihat splash" dibaca SEKALI per halaman. Kalau dibaca ulang setiap render,
 * menandai splash di tengah intro akan langsung menutupnya.
 */
let seenAtLoad: boolean | null = null;
function readSeenOnce(): boolean {
  if (seenAtLoad !== null) return seenAtLoad;
  // data-splash-seen dipasang skrip di <head>. Splash-nya sudah disembunyikan CSS, jadi harus dianggap
  // selesai juga; kalau tidak, hero di landing menunggu splash yang tak terlihat.
  if (document.documentElement.hasAttribute('data-splash-seen')) return (seenAtLoad = true);
  try { seenAtLoad = sessionStorage.getItem(SEEN_KEY) === '1'; } catch { seenAtLoad = false; }
  return seenAtLoad;
}
const noop = () => () => {};

/**
 * INVARIANT: SPLASH_MIN_DISPLAY_MS < SPLASH_CHECKPOINT_MS < SPLASH_SAFETY_TIMEOUT_MS
 *
 * - SPLASH_CHECKPOINT_MS (1850ms): titik gerbang di timeline SplashScreen; intro berhenti di sini bila halaman belum siap.
 * - SPLASH_MIN_DISPLAY_MS (1400ms): batas bawah sebelum splash boleh terbuka.
 * - SPLASH_SAFETY_TIMEOUT_MS (4000ms): batas tunggu aset 3D. Lewat dari ini splash tetap terbuka dan model
 *   menyusul; orang yang sedang butuh tidak boleh tertahan lama di layar pembuka.
 */
export const SPLASH_SAFETY_TIMEOUT_MS = 4000;
export const SPLASH_MIN_DISPLAY_MS = 1400;
export const SPLASH_CHECKPOINT_MS = 1850;

/** Splash sudah tampil di tab ini (aman saat render server) */
function useSeenSplash() {
  return useSyncExternalStore(noop, readSeenOnce, () => false);
}

export function SplashProvider({ children }: { children: React.ReactNode }) {
  // Splash hanya diputar di halaman utama; di halaman lain dianggap sudah selesai (navbar dll. langsung tampil)
  const offHome = usePathname() !== '/';
  const seen = useSeenSplash();
  const [readyFlag, setPageReady] = useState(false);
  const [doneFlag, setDoneFlag] = useState(false);
  const [splashStarted, setSplashStarted] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  // Pengaman: jangan menahan splash lebih dari SPLASH_SAFETY_TIMEOUT_MS walau aset belum selesai.
  // INVARIANT: SPLASH_SAFETY_TIMEOUT_MS > SPLASH_CHECKPOINT_MS, kalau tidak gerbang aset 3D tidak berfungsi.
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && SPLASH_SAFETY_TIMEOUT_MS <= SPLASH_CHECKPOINT_MS) {
      console.warn(
        `[SplashConfig Warning] SPLASH_SAFETY_TIMEOUT_MS (${SPLASH_SAFETY_TIMEOUT_MS}ms) must be strictly greater than SPLASH_CHECKPOINT_MS (${SPLASH_CHECKPOINT_MS}ms). Otherwise the asset-readiness gate is dead!`
      );
    }
    const t = setTimeout(() => setTimedOut(true), SPLASH_SAFETY_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, []);

  // Selesai: simpan supaya splash tidak diulang di tab yang sama (refresh, kembali ke beranda)
  const setSplashDone = useCallback((v: boolean) => {
    setDoneFlag(v);
    if (v) {
      if (typeof window !== 'undefined') {
        (window as unknown as { __curtainLiftTime?: number }).__curtainLiftTime = performance.now();
      }
      markSplashSeen();
    }
  }, []);

  const readyReason: SplashContextType['readyReason'] = readyFlag
    ? 'asset'
    : timedOut
    ? 'timeout'
    : null;

  useEffect(() => {
    if (readyReason) {
      (window as unknown as { __readyReason?: string }).__readyReason = readyReason;
    }
  }, [readyReason]);

  const value = useMemo<SplashContextType>(() => ({
    pageReady: readyFlag || timedOut,
    setPageReady,
    splashDone: doneFlag || seen || offHome,
    setSplashDone,
    // Tanpa splash (sudah pernah tampil / bukan halaman utama) konten landing langsung boleh mulai
    splashStarted: splashStarted || doneFlag || seen || offHome,
    setSplashStarted,
    readyReason,
  }), [readyFlag, timedOut, doneFlag, seen, offHome, setSplashDone, splashStarted, readyReason]);

  return <SplashContext.Provider value={value}>{children}</SplashContext.Provider>;
}

export function useSplash() {
  const context = useContext(SplashContext);
  if (context === undefined) {
    throw new Error('useSplash must be used within a SplashProvider');
  }
  return context;
}
