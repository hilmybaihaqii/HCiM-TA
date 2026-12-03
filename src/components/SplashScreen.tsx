"use client";

import React, { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useSplash, markSplashSeen, SPLASH_MIN_DISPLAY_MS, SPLASH_CHECKPOINT_MS } from "./SplashProvider";
import { LOGO_RING } from "./brand/Logo";
import { FLASH_EM, INTRO_MS, SMOKE, ballState, cState, flashState, ghostState, letterState, smokeState, type Geometry } from "./brand/splashMotion";

/*
 * Splash pembuka halaman utama (/), sekali per tab.
 *
 * Konsep: huruf "c" dari logo adalah meriam kecil. Satu molekul obat (titik merah) masuk ke dalamnya,
 * c membidik lalu menembakkannya ke ujung nama; huruf muncul di belakang lintasannya, dan molekul
 * mendarat sebagai titik "cardivex.". Saat menembak, kepulan asap lembut keluar dari mulut c. Geraknya ada di brand/splashMotion.ts; di sini dicuplik 60x per
 * detik menjadi keyframe Web Animations, hanya transform & opacity, jadi dijalankan compositor dan
 * tetap mulus saat model 3D sedang dimuat. Total ±2,8 detik.
 */

const LETTERS = "ardivex";
const TYPE = "text-[clamp(2.25rem,7vw,3.75rem)]";
const BALL = "0.15em";
const GHOSTS = [0, 1, 2];
// Asap: gradien radial (bukan filter blur, yang berat di HP), warna hangat ke abu-abu
const SMOKE_BG = "radial-gradient(closest-side, color-mix(in srgb, #8A817C 42%, transparent), color-mix(in srgb, #8A817C 18%, transparent) 55%, transparent)";
const FLASH_BG = "radial-gradient(closest-side, color-mix(in srgb, var(--accent-red) 55%, white), color-mix(in srgb, var(--accent-red) 25%, transparent) 50%, transparent)";
// Pengaman: bila karena sesuatu intro tidak pernah selesai (mis. tab terus tersembunyi),
// splash ditutup supaya isi halaman tidak tertahan.
const FAILSAFE_MS = 9000;
const FRAME_MS = 1000 / 60;
// Batas tunggu font & kamus bahasa sebelum intro dimulai paksa (asal halaman terlihat)
const START_FALLBACK_MS = 3000;
// Jeda antara molekul mendarat dan isi mulai keluar
const GATE_AFTER_LANDING_MS = Math.max(0, SPLASH_CHECKPOINT_MS - INTRO_MS);

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

export default function SplashScreen() {
  const pathname = usePathname();
  const { splashDone } = useSplash();
  const reducedMotion = usePrefersReducedMotion();

  if (pathname !== "/" || splashDone) return null;
  return reducedMotion ? <SplashStatic /> : <SplashIntro />;
}

/* ---------- Tampilan bersama ---------- */

/**
 * "cardivex." dengan huruf c dari logo. Titik penutup menempati ruangnya sendiri; saat beranimasi
 * ruang itu kosong dan molekul (splash-ball) yang akhirnya mendarat di sana.
 */
function Mark({ animated }: { animated: boolean }) {
  return (
    <div className="relative">
      <div
        role="img"
        aria-label="cardivex"
        className={`splash-word relative whitespace-nowrap font-medium leading-none text-foreground ${TYPE}`}
        style={{ letterSpacing: "-0.035em" }}
      >
        {/* c: ukuran dan jarak disamakan dengan glyph c Figtree */}
        <span
          aria-hidden="true"
          className={`splash-c inline-block ${animated ? "will-change-transform" : ""}`}
          style={{ width: "0.466em", height: "0.524em", margin: "0 0.01em 0 0.038em", verticalAlign: "-0.012em", opacity: animated ? 0 : undefined }}
        >
          <svg viewBox="7.5 9.5 40 45" className="block h-full w-full overflow-visible">
            <path d={LOGO_RING} fill="none" stroke="currentColor" strokeWidth={9} strokeLinecap="round" />
          </svg>
        </span>
        {LETTERS.split("").map((c, i) => (
          <span key={i} aria-hidden="true" className={`splash-char inline-block ${animated ? "will-change-transform" : ""}`} style={animated ? { opacity: 0 } : undefined}>
            {c}
          </span>
        ))}
        <span
          aria-hidden="true"
          className={`splash-period inline-block rounded-full ${animated ? "" : "bg-accent"}`}
          style={{ width: BALL, height: BALL, marginLeft: "0.05em" }}
        />
        {/* Penanda garis dasar, untuk menghitung titik pendaratan */}
        <span aria-hidden="true" className="splash-base inline-block h-0 w-0" />
        {animated && SMOKE.map((p, i) => (
          <span
            key={`smoke-${i}`}
            aria-hidden="true"
            className="splash-smoke pointer-events-none absolute left-0 top-0 block rounded-full will-change-transform"
            style={{ width: `${p.size}em`, height: `${p.size}em`, opacity: 0, background: SMOKE_BG }}
          />
        ))}
        {animated && (
          <span
            aria-hidden="true"
            className="splash-flash pointer-events-none absolute left-0 top-0 block rounded-full will-change-transform"
            style={{ width: `${FLASH_EM}em`, height: `${FLASH_EM}em`, opacity: 0, background: FLASH_BG }}
          />
        )}
        {animated && GHOSTS.map((i) => (
          <span
            key={i}
            aria-hidden="true"
            className="splash-ghost absolute left-0 top-0 block rounded-full bg-accent will-change-transform"
            style={{ width: BALL, height: BALL, opacity: 0 }}
          />
        ))}
        {animated && (
          <span
            aria-hidden="true"
            className="splash-ball absolute left-0 top-0 block rounded-full bg-accent will-change-transform"
            style={{ width: BALL, height: BALL, opacity: 0 }}
          />
        )}
      </div>
      <p
        className={`splash-caption absolute left-1/2 top-full mt-5 -translate-x-1/2 whitespace-nowrap text-[13px] text-foreground/50 md:mt-6 md:text-sm ${animated ? "opacity-0" : ""}`}
      >
        Cardiotoxicity prediction, without animal testing.
      </p>
    </div>
  );
}

/** Cuplik fungsi gerak menjadi keyframe 60 fps */
function sample(frame: (t: number) => Keyframe): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let t = 0; t < INTRO_MS; t += FRAME_MS) frames.push({ ...frame(t), offset: t / INTRO_MS });
  frames.push({ ...frame(INTRO_MS), offset: 1 });
  return frames;
}

/**
 * Jalankan intro. Posisi diukur dari tata letak asli (offset* tidak terpengaruh transform),
 * jadi lintasan tembakan tepat di semua ukuran layar.
 */
function playIntro(root: HTMLElement): Animation | null {
  const ball = root.querySelector<HTMLElement>(".splash-ball");
  const c = root.querySelector<HTMLElement>(".splash-c");
  const base = root.querySelector<HTMLElement>(".splash-base");
  const period = root.querySelector<HTMLElement>(".splash-period");
  const chars = Array.from(root.querySelectorAll<HTMLElement>(".splash-char"));
  if (!ball || !c || !base || !period || chars.length !== LETTERS.length) return null;

  const d = ball.offsetWidth;
  const geometry: Geometry = {
    d,
    em: parseFloat(getComputedStyle(ball.parentElement!).fontSize),
    load: { x: c.offsetLeft + c.offsetWidth / 2 - d / 2, y: c.offsetTop + c.offsetHeight / 2 - d / 2 },
    target: { x: period.offsetLeft, y: base.offsetTop - d },
    letterX: chars.map((el) => el.offsetLeft + el.offsetWidth / 2),
  };
  const timing: KeyframeAnimationOptions = { duration: INTRO_MS, fill: "both" };
  const molecule = (s: ReturnType<typeof ballState>): Keyframe => ({
    transform: `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) rotate(${s.angle.toFixed(1)}deg) scale(${s.sx.toFixed(3)}, ${s.sy.toFixed(3)})`,
    opacity: s.opacity,
  });

  const flight = ball.animate(sample((t) => molecule(ballState(t, geometry))), timing);
  root.querySelectorAll<HTMLElement>(".splash-ghost").forEach((el, i) =>
    el.animate(sample((t) => molecule(ghostState(t, geometry, i))), timing));
  c.animate(sample((t) => {
    const s = cState(t);
    return { transform: `translateX(${s.x.toFixed(4)}em) rotate(${s.rotate.toFixed(2)}deg) scale(${s.sx.toFixed(3)}, ${s.sy.toFixed(3)})`, opacity: s.opacity };
  }), timing);
  root.querySelectorAll<HTMLElement>(".splash-smoke").forEach((el, i) => el.animate(sample((t) => {
    const s = smokeState(t, i, geometry);
    return { transform: `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) scale(${s.scale.toFixed(3)})`, opacity: s.opacity };
  }), timing));
  root.querySelector<HTMLElement>(".splash-flash")?.animate(sample((t) => {
    const s = flashState(t, geometry);
    return { transform: `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) scale(${s.scale.toFixed(3)})`, opacity: s.opacity };
  }), timing);
  chars.forEach((el, i) => el.animate(sample((t) => {
    const s = letterState(t, i, geometry);
    return { transform: `translate3d(0, ${s.y.toFixed(4)}em, 0)`, opacity: s.opacity };
  }), timing));
  return flight;
}

function Shell({ overlayRef, onSkip, animated, children }: {
  overlayRef: React.RefObject<HTMLDivElement | null>;
  onSkip: () => void;
  animated: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      ref={overlayRef}
      role="region"
      aria-label="Loading Cardivex"
      className="fixed inset-0 z-9999 grid place-items-center bg-background font-sans text-foreground"
    >
      {children}
      <button
        type="button"
        onClick={onSkip}
        className={`splash-skip absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 p-2 text-xs text-foreground/45 underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action md:bottom-8 md:right-9 ${animated ? "opacity-0" : ""}`}
      >
        Skip
      </button>
    </div>
  );
}

/* ---------- Tanpa gerak (prefers-reduced-motion) ---------- */

const STATIC_FLOOR_MS = 600;

/**
 * Tandai splash sudah "hidup" (JavaScript berjalan). Tanpa tanda ini, CSS di globals.css menghilangkan
 * lapisan splash dari server setelah 5 detik, supaya halaman tidak pernah terkunci di balik splash.
 */
function useLiveSplash() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.setAttribute("data-splash-live", ""); }, []);
  return ref;
}

function SplashStatic() {
  const { pageReady, setSplashDone, setSplashStarted } = useSplash();
  const overlayRef = useRef<HTMLDivElement>(null);
  const liveRef = useLiveSplash();
  const floorPassed = useRef(false);
  const leaving = useRef(false);

  useEffect(() => { setSplashStarted(true); }, [setSplashStarted]);

  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    const el = overlayRef.current;
    if (!el) return setSplashDone(true);
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-out", fill: "forwards" })
      .finished.then(() => setSplashDone(true), () => setSplashDone(true));
  }, [setSplashDone]);

  useEffect(() => {
    const t = setTimeout(() => {
      floorPassed.current = true;
      if (pageReady) leave();
    }, STATIC_FLOOR_MS);
    return () => clearTimeout(t);
  }, [pageReady, leave]);

  useEffect(() => {
    if (floorPassed.current && pageReady) leave();
  }, [pageReady, leave]);

  return (
    <div ref={liveRef} data-splash>
      <Shell overlayRef={overlayRef} onSkip={leave} animated={false}>
        <Mark animated={false} />
      </Shell>
    </div>
  );
}

/* ---------- Animasi standar ----------
 * Memakai Web Animations API, bukan GSAP: animasi transform & opacity dijalankan compositor (GPU),
 * jadi tetap mulus walau main thread sedang sibuk memuat model jantung 3D dan menyiapkan halaman.
 * (Versi GSAP berjalan di main thread lewat requestAnimationFrame dan ikut tersendat.)
 */

// Kurva setara easing GSAP sebelumnya
const EXPO_IN_OUT = "cubic-bezier(0.87, 0, 0.13, 1)";
const POWER3_IN = "cubic-bezier(0.55, 0.055, 0.675, 0.19)";

function SplashIntro() {
  const { pageReady, setSplashDone, setSplashStarted } = useSplash();
  const containerRef = useLiveSplash();
  const overlayRef = useRef<HTMLDivElement>(null);

  // Syarat sebelum keluar: intro sudah sampai gerbang, waktu minimum lewat, halaman siap, tab terlihat
  const atGate = useRef(false);
  const minElapsed = useRef(false);
  const pageReadyRef = useRef(pageReady);
  const exiting = useRef(false);
  const done = useRef(false);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    setSplashDone(true);
  }, [setSplashDone]);

  const exit = useCallback((fast = false) => {
    const root = containerRef.current;
    const overlay = overlayRef.current;
    if (exiting.current) return;
    exiting.current = true;
    if (!root || !overlay) return finish();
    if (!fast) {
      root.querySelectorAll<HTMLElement>(".splash-caption, .splash-skip").forEach(el =>
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-in", fill: "forwards" }));
      // Isi naik bersama dan memudar. `translate` terpisah dari `transform`, jadi posisi akhir tiap huruf tetap
      root.querySelectorAll<HTMLElement>(".splash-c, .splash-char, .splash-ball").forEach((el, i) =>
        el.animate([{ translate: "0 0", opacity: 1 }, { translate: "0 -0.35em", opacity: 0 }],
          { duration: 300, delay: Math.min(i, 8) * 14, easing: POWER3_IN, fill: "forwards" }));
    }
    overlay.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
      { duration: fast ? 550 : 760, delay: fast ? 0 : 190, easing: EXPO_IN_OUT, fill: "forwards" })
      .finished.then(finish, finish);
  }, [containerRef, finish]);

  const tryExit = useCallback(() => {
    if (atGate.current && minElapsed.current && pageReadyRef.current && !document.hidden) exit();
  }, [exit]);

  useEffect(() => {
    pageReadyRef.current = pageReady;
    tryExit();
  }, [pageReady, tryExit]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setSplashStarted(true));
    return () => cancelAnimationFrame(raf);
  }, [setSplashStarted]);

  /*
   * Intro baru dimulai saat halaman benar-benar TERLIHAT:
   *  - tab/jendela tidak tersembunyi (jendela yang dibuka di latar belakang, atau halaman yang dimuat lebih
   *    dulu oleh browser saat alamat diketik, awalnya tersembunyi);
   *  - body tidak sedang disembunyikan fitur bahasa (data-i18n-pending: halaman ditahan transparan sampai
   *    kamus bahasa Indonesia/Korea termuat; di jendela baru kamusnya belum ada di cache);
   *  - font siap.
   * Dulu intro berjalan di balik layar kosong itu dan sudah selesai saat halaman muncul, jadi pengunjung
   * hanya melihat layar putih. Pengaman: setelah 3 detik intro tetap dimulai walau syarat belum lengkap.
   */
  useEffect(() => {
    let cancelled = false;
    let started = false;
    const timers: number[] = [];
    const html = document.documentElement;

    const begin = (force = false) => {
      const root = containerRef.current;
      if (cancelled || started || !root || document.hidden) return;
      if (!force && html.hasAttribute("data-i18n-pending")) return;
      started = true;
      observer.disconnect();
      // Sudah ditonton begitu intro mulai: jendela/kunjungan berikutnya langsung ke halaman
      markSplashSeen();
      const flight = playIntro(root);
      // Kalimat & tombol Skip menyusul
      root.querySelectorAll<HTMLElement>(".splash-caption, .splash-skip").forEach(el =>
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 1200, easing: "ease-out", fill: "both" }));
      // Gerbang: sesaat setelah molekul mendarat. Diikat ke animasinya (bukan jam), jadi ikut berhenti
      // bila tab disembunyikan di tengah intro; keluar di sini bila semuanya siap, kalau belum tunggu.
      const reachGate = () => timers.push(window.setTimeout(() => { atGate.current = true; tryExit(); }, GATE_AFTER_LANDING_MS));
      if (flight) flight.finished.then(reachGate, reachGate);
      else timers.push(window.setTimeout(() => { atGate.current = true; tryExit(); }, SPLASH_CHECKPOINT_MS));
      timers.push(window.setTimeout(() => { minElapsed.current = true; tryExit(); }, SPLASH_MIN_DISPLAY_MS));
      // Pengaman: jangan pernah menahan isi halaman
      timers.push(window.setTimeout(finish, FAILSAFE_MS));
    };
    const tryBegin = () => {
      if (document.fonts?.ready) document.fonts.ready.then(() => begin(), () => begin());
      else begin();
    };

    // Body selesai ditahan fitur bahasa: coba mulai
    const observer = new MutationObserver(tryBegin);
    observer.observe(html, { attributes: true, attributeFilter: ["data-i18n-pending"] });

    // Tab disembunyikan di tengah intro: jeda supaya tidak terlewat; terlihat lagi: lanjut (atau keluar bila sudah siap)
    const onVisibility = () => {
      if (!started) { tryBegin(); return; }
      const anims = containerRef.current?.getAnimations({ subtree: true }) ?? [];
      if (document.hidden) anims.forEach(a => { if (a.playState === "running") a.pause(); });
      else { anims.forEach(a => { if (a.playState === "paused") a.play(); }); tryExit(); }
    };

    document.addEventListener("visibilitychange", onVisibility);
    tryBegin();
    // Pengaman: font atau kamus bahasa terlalu lama, mulai saja asal halaman terlihat
    const fallback = window.setTimeout(() => begin(true), START_FALLBACK_MS);
    return () => {
      cancelled = true;
      clearTimeout(fallback);
      timers.forEach(clearTimeout);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [containerRef, tryExit, finish]);

  const skip = useCallback(() => exit(true), [exit]);

  // Enter / Escape juga melewati intro
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Enter") skip(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [skip]);

  return (
    <div ref={containerRef} data-splash>
      <Shell overlayRef={overlayRef} onSkip={skip} animated>
        <Mark animated />
      </Shell>
    </div>
  );
}
