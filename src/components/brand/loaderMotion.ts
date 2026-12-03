/*
 * Gerak layar "Please wait" setelah login: huruf c dari logo menembakkan tiga titik, lalu ketiganya
 * memantul bergiliran seperti indikator "sedang mengetik", memudar, dan berulang.
 * Tiap tembakan punya sudut bidik & jarak sendiri (makin jauh, makin tinggi bidikannya).
 * Fungsi murni (waktu ms -> keadaan), dicuplik 60x per detik menjadi keyframe Web Animations.
 *
 * Satuan px, relatif ke kotak loader (LOADER_W x LOADER_H). Huruf c: 46 x 52 di kiri.
 */

export const LOADER_W = 116;
export const LOADER_H = 52;
export const C_W = 46;
export const C_H = 52;
export const DOT = 13;
export const CYCLE_MS = 2000;

const C_CENTER = { x: C_W / 2, y: C_H / 2 };
const MUZZLE_R = 20;
const BASE_Y = C_H - 2 - DOT / 2; // pusat titik saat duduk di garis dasar huruf c

/** Tiga tembakan: sudut bidik (derajat, negatif = ke atas), tempat mendarat (pusat x), tinggi busur */
const SHOTS = [
  { at: 90, aim: -8, land: 64, arc: 12, flight: 320 },
  { at: 350, aim: -20, land: 85, arc: 19, flight: 370 },
  { at: 610, aim: -32, land: 106, arc: 27, flight: 420 },
];
const WAVE_AT = 1180; // ketiga titik memantul bergiliran
const WAVE_GAP = 120;
const WAVE_MS = 360;
const WAVE_H = 9;
const FADE_AT = 1700;
const FADE_MS = 220;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const easeInOut = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const gauss = (d: number, w: number) => Math.exp(-((d / w) ** 2));

/** Sudut bidik c pada waktu t: berputar halus ke sudut tembakan berikutnya, lalu kembali tegak */
function aimAt(t: number): number {
  let angle = 0;
  for (let k = 0; k < SHOTS.length; k++) {
    const prev = k === 0 ? 0 : SHOTS[k - 1].aim;
    const from = SHOTS[k].at - 200;
    angle = t < from ? angle : lerp(prev, SHOTS[k].aim, easeInOut(clamp((t - from) / 170)));
    if (t < SHOTS[k].at) break;
  }
  const last = SHOTS[SHOTS.length - 1];
  return t > last.at + 80 ? lerp(last.aim, 0, easeInOut(clamp((t - last.at - 80) / 380))) : angle;
}

/** Huruf c: membidik, tersentak mundur & memampat sesaat setiap kali menembak */
export function cState(t: number) {
  let kick = 0;
  for (const s of SHOTS) kick += gauss(t - s.at - 25, 40);
  return {
    rotate: aimAt(t),
    x: -3.2 * kick,
    sx: 1 + 0.08 * kick,
    sy: 1 - 0.06 * kick,
  };
}

/** Titik ke-k: posisi pusat (px), skala, opacity */
export function dotState(t: number, k: number) {
  const s = SHOTS[k];
  const a = (s.aim * Math.PI) / 180;
  const start = { x: C_CENTER.x + Math.cos(a) * MUZZLE_R, y: C_CENTER.y + Math.sin(a) * MUZZLE_R };
  const end = { x: s.land, y: BASE_Y };
  const landAt = s.at + s.flight;

  let x = start.x, y = start.y, sx = 1, sy = 1, opacity = 0;
  if (t >= s.at && t < landAt) {
    const u = (t - s.at) / s.flight;
    x = lerp(start.x, end.x, easeOut(u) * 0.35 + u * 0.65);
    y = lerp(start.y, end.y, u) - (Math.max(0, end.y - start.y) / 2 + s.arc) * 4 * u * (1 - u);
    const stretch = 0.22 * Math.sin(Math.PI * u) * (1 - u); // memanjang saat melesat keluar
    sx = 1 + stretch;
    sy = 1 - stretch * 0.6;
    opacity = clamp(u / 0.12);
  } else if (t >= landAt) {
    x = end.x;
    y = end.y;
    opacity = 1;
    // Mendarat: gepeng lalu satu lentingan kecil
    const since = t - landAt;
    const hop = since < 180 ? Math.sin((since / 180) * Math.PI) * 5 : 0;
    // Pantulan bergiliran (indikator "mengetik")
    const wave = clamp((t - WAVE_AT - k * WAVE_GAP) / WAVE_MS);
    const waveHop = wave > 0 && wave < 1 ? Math.sin(Math.PI * wave) * WAVE_H : 0;
    y -= hop + waveHop;
    const squash = 0.3 * gauss(since, 30) + 0.12 * gauss(t - (WAVE_AT + k * WAVE_GAP + WAVE_MS), 26);
    sy = 1 - squash;
    sx = 1 + squash * 0.8;
    // Memudar di akhir siklus
    const fade = clamp((t - FADE_AT - k * 40) / FADE_MS);
    opacity = 1 - easeOut(fade);
    const shrink = 1 - 0.4 * easeOut(fade);
    sx *= shrink;
    sy *= shrink;
  }
  return { x, y, sx, sy, opacity };
}

export const DOT_COUNT = SHOTS.length;
