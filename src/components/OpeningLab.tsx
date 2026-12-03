'use client';

import { LOGO_RING } from '@/components/brand/Logo';
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CYCLE_MS, C_H, C_W, DOT, DOT_COUNT, LOADER_H, LOADER_W, cState, dotState } from '@/components/brand/loaderMotion';
import { motion } from 'framer-motion';

/*
 * Layar "Please wait" tepat setelah login, saat lab dibuka. Ditandai lewat sessionStorage oleh halaman
 * login (markOpeningLab) dan dibaca SessionGuard: tampil minimal MIN_MS sambil sesi dicek, lalu lab muncul.
 * Membuka /lab dengan cara lain (reload, link) tidak memunculkannya.
 */

const KEY = 'cardivex-opening-lab';
const MIN_MS = 2000;
const EASE = [0.16, 1, 0.3, 1] as const;

export function markOpeningLab() {
  try { sessionStorage.setItem(KEY, '1'); } catch { /* storage diblokir: lewati layar ini */ }
}

const noop = () => () => {};

/** true selama layar "Please wait" perlu tampil (baru login & belum lewat MIN_MS) */
export function useOpeningLab(): boolean {
  const flagged = useSyncExternalStore(
    noop,
    () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } },
    () => false,
  );
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    if (!flagged) return;
    const t = setTimeout(() => {
      try { sessionStorage.removeItem(KEY); } catch { /* abaikan */ }
      setElapsed(true);
    }, MIN_MS);
    return () => clearTimeout(t);
  }, [flagged]);
  return flagged && !elapsed;
}

export default function OpeningLab() {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background px-6 text-foreground
        pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      role="status"
      aria-live="polite"
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        <CannonLoader />
      </motion.div>

      <motion.p
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
        className="mt-10 text-sm text-foreground/60"
      >
        Please wait, opening your lab
      </motion.p>

      {/* Garis tipis terisi selama layar ini tampil */}
      <div className="mt-5 h-[2px] w-52 overflow-hidden rounded-full bg-foreground/10">
        <motion.div
          className="h-full origin-left rounded-full bg-foreground"
          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
          transition={{ duration: MIN_MS / 1000, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
        />
      </div>
    </motion.div>
  );
}

/** Cuplik fungsi gerak menjadi keyframe 60 fps untuk satu siklus */
function sample(frame: (t: number) => Keyframe): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let t = 0; t < CYCLE_MS; t += 1000 / 60) frames.push({ ...frame(t), offset: t / CYCLE_MS });
  frames.push({ ...frame(CYCLE_MS), offset: 1 });
  return frames;
}

/**
 * Huruf c dari logo menembakkan tiga titik (tiap tembakan beda sudut & jarak), lalu ketiganya memantul
 * bergiliran seperti indikator "sedang mengetik", memudar, dan berulang selama lab dibuka.
 * Gerak ada di brand/loaderMotion.ts; Web Animations, hanya transform & opacity, jadi tetap mulus
 * walau halaman lab sedang dimuat di belakang.
 */
function CannonLoader() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const c = el.querySelector<SVGSVGElement>('.ol-c');
    const dots = Array.from(el.querySelectorAll<HTMLElement>('.ol-dot'));
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) {
      // Tanpa gerak: tiga titik diam di tempat mendaratnya
      dots.forEach((d, k) => {
        const s = dotState(CYCLE_MS * 0.7, k);
        d.style.transform = `translate(${s.x - DOT / 2}px, ${s.y - DOT / 2}px)`;
        d.style.opacity = '1';
      });
      return;
    }
    const timing: KeyframeAnimationOptions = { duration: CYCLE_MS, iterations: Infinity };
    const anims = [
      c?.animate(sample(t => {
        const s = cState(t);
        return { transform: `translateX(${s.x.toFixed(2)}px) rotate(${s.rotate.toFixed(2)}deg) scale(${s.sx.toFixed(3)}, ${s.sy.toFixed(3)})` };
      }), timing),
      ...dots.map((d, k) => d.animate(sample(t => {
        const s = dotState(t, k);
        return {
          transform: `translate3d(${(s.x - DOT / 2).toFixed(2)}px, ${(s.y - DOT / 2).toFixed(2)}px, 0) scale(${s.sx.toFixed(3)}, ${s.sy.toFixed(3)})`,
          opacity: s.opacity,
        };
      }), timing)),
    ];
    return () => anims.forEach(a => a?.cancel());
  }, []);

  return (
    <div ref={root} className="relative text-foreground" style={{ width: LOADER_W, height: LOADER_H }} aria-hidden="true">
      <svg
        viewBox="7.5 9.5 40 45"
        className="ol-c absolute left-0 top-0 overflow-visible will-change-transform"
        style={{ width: C_W, height: C_H, transformOrigin: '50% 50%' }}
      >
        <path d={LOGO_RING} fill="none" stroke="currentColor" strokeWidth={9} strokeLinecap="round" />
      </svg>
      {Array.from({ length: DOT_COUNT }, (_, k) => (
        <span
          key={k}
          className="ol-dot absolute left-0 top-0 block rounded-full bg-accent will-change-transform"
          style={{ width: DOT, height: DOT, opacity: 0 }}
        />
      ))}
    </div>
  );
}
