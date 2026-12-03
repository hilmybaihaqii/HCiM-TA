/*
 * Gerak splash "cardivex": huruf c adalah meriam kecil yang menembakkan molekul (titik merah)
 * ke ujung nama. Fungsi murni (waktu ms -> posisi), dipakai splash screen (dicuplik 60x per detik)
 * dan ekspor GIF. Satu sumber gerak.
 *
 *    0  c berputar masuk
 *  180  molekul masuk ke dalam c (isi peluru)
 *  460  c mundur, memampat, membidik ke atas
 *  760  TEMBAK: c menyentak, molekul melesat melengkung; huruf muncul di belakangnya
 * 1300  mendarat sebagai titik; getarannya merambat balik melewati huruf
 * 1780  diam
 */

export type Point = { x: number; y: number };

/** Semua dalam px, relatif ke kotak wordmark. `load` & `target` = posisi kiri-atas molekul. */
export type Geometry = {
  /** Molekul saat berada di dalam c */
  load: Point;
  /** Molekul saat menjadi titik penutup */
  target: Point;
  /** Titik tengah mendatar tiap huruf (a r d i v e x) */
  letterX: number[];
  em: number;
  /** Diameter molekul */
  d: number;
};

const LOAD_FROM = 180;
const LOAD_TO = 460;
export const FIRE = 760;
const FLIGHT = 540;
export const HIT = FIRE + FLIGHT;
export const INTRO_MS = HIT + 480;

const AIM = -34; // derajat: arah laras saat menembak (negatif = ke atas)

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const easeInOut = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
const backOut = (u: number, k = 1.4) => 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2;
const gauss = (d: number, width: number) => Math.exp(-((d / width) ** 2));
/** Ayunan teredam setelah suatu kejadian (0 sebelum kejadian) */
const ring = (since: number, decay: number, period: number) =>
  since <= 0 ? 0 : Math.exp(-since / decay) * Math.sin((since / period) * Math.PI * 2);

/** Lintasan tembakan: kurva Bezier yang berangkat searah laras dan turun ke tempat titik */
function arc(u: number, g: Geometry): Point {
  const a = (AIM * Math.PI) / 180;
  const p0 = g.load;
  const p1 = { x: p0.x + Math.cos(a) * g.em * 1.25, y: p0.y + Math.sin(a) * g.em * 1.25 };
  const p2 = { x: g.target.x - g.em * 0.45, y: g.target.y - g.em * 1.3 };
  const p3 = g.target;
  const v = 1 - u;
  return {
    x: v ** 3 * p0.x + 3 * v * v * u * p1.x + 3 * v * u * u * p2.x + u ** 3 * p3.x,
    y: v ** 3 * p0.y + 3 * v * v * u * p1.y + 3 * v * u * u * p2.y + u ** 3 * p3.y,
  };
}

/** Cepat saat lepas laras dan saat jatuh, sedikit melambat di puncak */
const flightProgress = (t: number) => {
  const u = clamp((t - FIRE) / FLIGHT);
  return u + (0.45 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI);
};

/** Posisi, arah, dan bentuk molekul */
export function ballState(t: number, g: Geometry) {
  let x = g.load.x, y = g.load.y, angle = 0, sx = 1, sy = 1, opacity = 1;

  if (t < FIRE) {
    // Meluncur masuk ke dalam c, lalu ikut mundur saat c membidik
    const u = clamp((t - LOAD_FROM) / (LOAD_TO - LOAD_FROM));
    const charge = easeInOut(clamp((t - LOAD_TO) / (FIRE - LOAD_TO)));
    x = g.load.x + (1 - easeOut(u)) * g.em * 0.6 - charge * g.em * 0.07;
    opacity = clamp(u / 0.35);
    sx = sy = 1 - 0.14 * charge;
  } else if (t < HIT) {
    const u = flightProgress(t);
    const p = arc(u, g);
    const q = arc(Math.min(1, u + 0.01), g);
    const prev = arc(Math.max(0, u - 0.01), g);
    x = p.x;
    y = p.y;
    angle = (Math.atan2(q.y - prev.y, q.x - prev.x) * 180) / Math.PI;
    // Memanjang searah gerak: paling panjang tepat setelah ditembakkan
    const speed = Math.hypot(q.x - prev.x, q.y - prev.y) / g.em;
    sx = 1 + clamp(speed * 9, 0, 0.75);
    sy = 1 / Math.sqrt(sx);
  } else {
    // Mendarat: gepeng, melenting kecil dua kali, diam
    const since = t - HIT;
    const hop = since < 190 ? Math.sin((since / 190) * Math.PI) * 0.17 : since < 300 ? Math.sin(((since - 190) / 110) * Math.PI) * 0.05 : 0;
    const squash = 0.42 * gauss(since, 34) + 0.2 * gauss(since - 190, 28) + 0.07 * gauss(since - 300, 24);
    x = g.target.x;
    sy = clamp(1 - squash, 0.55, 1);
    sx = 1 / Math.sqrt(sy);
    y = g.target.y - hop * g.em + (g.d * (1 - sy)) / 2; // tetap menapak saat gepeng
  }
  return { x, y, angle, sx, sy, opacity };
}

/** Jejak: salinan molekul yang tertinggal beberapa ms, hanya selama melayang */
export function ghostState(t: number, g: Geometry, index: number) {
  const lag = (index + 1) * 22;
  const s = ballState(t - lag, g);
  const flying = t - lag > FIRE && t < HIT + 40;
  return { ...s, opacity: flying ? [0.32, 0.18, 0.09][index] : 0 };
}

/** Saat molekul melintasi tiap huruf */
function passTime(g: Geometry, i: number): number {
  for (let t = FIRE; t < HIT; t += 4) {
    if (ballState(t, g).x + g.d / 2 >= g.letterX[i]) return t;
  }
  return HIT;
}

/** Huruf ke-i (0 = a): muncul di belakang molekul, lalu ikut terayun saat getaran tumbukan lewat. y dalam em. */
export function letterState(t: number, i: number, g: Geometry) {
  const from = passTime(g, i) - 20;
  const u = clamp((t - from) / 280);
  const rise = (1 - backOut(u, 1.7)) * 0.24;
  const wave = ring(t - (HIT + (6 - i) * 28), 85, 250) * 0.085; // merambat dari x ke a
  return { y: rise + wave, opacity: easeOut(clamp(u / 0.55)) };
}

/** Huruf c sebagai meriam: masuk, membidik (mundur & memampat), menyentak, tersentak balik, tenang */
export function cState(t: number) {
  const intro = clamp(t / 420);
  const charge = easeInOut(clamp((t - LOAD_TO) / (FIRE - LOAD_TO)));
  const after = t - FIRE;
  const release = after < 0 ? 0 : easeOut(clamp(after / 260));

  const aim = AIM * charge * (1 - easeInOut(clamp((after - 120) / 360)));
  const recoil = after < 0 ? -0.07 * charge : -0.07 * (1 - release) - 0.15 * Math.exp(-after / 120) * Math.sin(clamp(after / 260) * Math.PI);
  const snap = gauss(after - 30, 45); // sentakan memanjang saat menembak
  const wobble = ring(after - 60, 110, 230) * 0.09;
  const squeeze = after < 0 ? charge : 0;

  return {
    x: recoil,
    rotate: (1 - backOut(intro, 1.1)) * -80 + aim,
    sx: lerp(0.6, 1, backOut(intro, 1.6)) * (1 - 0.18 * squeeze + 0.22 * snap - wobble) + 0.1 * gauss(t - LOAD_TO, 60),
    sy: lerp(0.6, 1, backOut(intro, 1.6)) * (1 + 0.12 * squeeze - 0.12 * snap + wobble) + 0.1 * gauss(t - LOAD_TO, 60),
    opacity: clamp(intro / 0.45),
  };
}

/* ---------- Asap tembakan ----------
 * Kepulan lembut dari mulut c saat menembak: menyembur searah laras, melambat, mengembang, naik pelan,
 * lalu menghilang. Ditambah satu kilatan hangat sangat singkat di mulut laras.
 * Ukuran & jarak dalam em, waktu dalam ms (relatif ke FIRE).
 */

export type Puff = { delay: number; angle: number; distance: number; size: number; rise: number; life: number; peak: number };

export const SMOKE: Puff[] = [
  { delay: 0, angle: -4, distance: 0.5, size: 0.46, rise: 0.08, life: 780, peak: 0.85 },
  { delay: 14, angle: 18, distance: 0.38, size: 0.42, rise: 0.12, life: 860, peak: 0.75 },
  { delay: 26, angle: -26, distance: 0.36, size: 0.38, rise: 0.16, life: 740, peak: 0.7 },
  { delay: 40, angle: 4, distance: 0.24, size: 0.54, rise: 0.22, life: 940, peak: 0.6 },
  { delay: 60, angle: 38, distance: 0.2, size: 0.34, rise: 0.26, life: 720, peak: 0.55 },
  { delay: 80, angle: -44, distance: 0.18, size: 0.32, rise: 0.3, life: 700, peak: 0.5 },
  // sisa asap yang tertinggal di mulut laras, naik paling lama
  { delay: 110, angle: -70, distance: 0.06, size: 0.42, rise: 0.36, life: 900, peak: 0.45 },
];

/** Mulut laras saat menembak (px), dari pusat c dan arah bidikan */
export function muzzle(g: Geometry): Point {
  const a = (AIM * Math.PI) / 180;
  const cx = g.load.x + g.d / 2, cy = g.load.y + g.d / 2;
  return { x: cx + Math.cos(a) * g.em * 0.27, y: cy + Math.sin(a) * g.em * 0.27 };
}

/** Kepulan ke-i: posisi kiri-atas (px), skala, dan opacity. Elemennya berukuran `size` em. */
export function smokeState(t: number, i: number, g: Geometry) {
  const p = SMOKE[i];
  const u = clamp((t - FIRE - p.delay) / p.life);
  const m = muzzle(g);
  const a = ((AIM + p.angle) * Math.PI) / 180;
  const travel = 1 - (1 - u) ** 4; // menyembur cepat lalu melambat seperti asap sungguhan
  const r = (p.size * g.em) / 2;
  const opacity = u <= 0 || u >= 1 ? 0 : p.peak * (u < 0.1 ? u / 0.1 : (1 - (u - 0.1) / 0.9) ** 1.7);
  return {
    x: m.x + Math.cos(a) * p.distance * g.em * travel - r,
    y: m.y + Math.sin(a) * p.distance * g.em * travel - p.rise * g.em * easeInOut(u) - r,
    scale: lerp(0.3, 1.35, travel),
    opacity,
  };
}

export const FLASH_EM = 0.36;

/** Kilatan hangat di mulut laras, ±170 ms */
export function flashState(t: number, g: Geometry) {
  const u = clamp((t - FIRE + 10) / 170);
  const m = muzzle(g);
  const r = (FLASH_EM * g.em) / 2;
  return { x: m.x - r, y: m.y - r, scale: lerp(0.35, 1.25, easeOut(u)), opacity: u <= 0 || u >= 1 ? 0 : 0.8 * (1 - u) ** 2 };
}
