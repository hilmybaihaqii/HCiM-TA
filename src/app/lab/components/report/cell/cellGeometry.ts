import { CA, K, NA, type PartId } from './cellParts';

/*
 * Geometri gambar (kanvas 640 × 300). Kardiomiosit ventrikel: badan memanjang dengan tepi yang tidak
 * rata, satu cabang di kanan, ujung berjari (diskus interkalaris) yang mengunci ke sel tetangga, dan dua
 * inti lonjong di tengah. Garis tepi dibuat dengan spline halus supaya terlihat organik, bukan kotak.
 * Semua path dihitung sekali saat modul dimuat.
 */

type XY = [number, number];
const f = (v: number) => v.toFixed(1);

/** Spline Catmull-Rom tertutup lewat semua titik → kurva Bezier halus */
function smooth(pts: XY[]) {
  const n = pts.length;
  const at = (i: number) => pts[(i + n) % n];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
}

/** Cabang atas: sumbu dari (470,120) dengan sudut −25° */
export const ARM_ANGLE = -25;
const AU: XY = [Math.cos((ARM_ANGLE * Math.PI) / 180), Math.sin((ARM_ANGLE * Math.PI) / 180)];
const AN: XY = [-AU[1], AU[0]];
const armPt = (u: number, v: number): XY => [470 + u * AU[0] + v * AN[0], 120 + u * AU[1] + v * AN[1]];
export const ARM_ROTATE = `rotate(${ARM_ANGLE} 470 120)`;

/* Ujung-ujung sel berjari: dipakai untuk sel ini dan (digeser sedikit) untuk tepi sel tetangga */
const LEFT_END: XY[] = [[90, 108], [88, 120], [84, 130], [74, 136], [70, 146], [74, 156], [70, 168], [72, 180], [76, 190], [84, 196], [88, 204]];
const LOWER_END: XY[] = [[572, 160], [584, 162], [590, 170], [598, 176], [600, 186], [593, 192], [590, 200], [582, 207]];
const ARM_END: XY[] = [[575, 40], [588, 38], [594, 46], [600, 50], [606, 60], [602, 70], [608, 78], [604, 88], [596, 92]];

/*
 * Tepi panjang sel tidak lurus. Sarkolema asli bergelombang halus (festoon) dan lekukannya jatuh di
 * garis Z, jadi riaknya memakai periode yang sama dengan lurik sarkomer. Tiga gelombang ditumpuk:
 * gerigi halus di garis Z, lengkungan sedang, dan lengkungan panjang supaja badan sel tidak kaku.
 */
const RIPPLE_STEP = 6;
const ripple = (x: number) =>
  2 * Math.cos((x * Math.PI) / RIPPLE_STEP) + 1.3 * Math.sin(x / 17 + 2.1) + 2.4 * Math.sin(x / 38 + 0.7);

/** Titik tepi dari x0 ke x1 (boleh mundur); dir +1 menekan tepi ke dalam sel */
function rippledEdge(x0: number, x1: number, base: number, dir: 1 | -1, tilt = 0): XY[] {
  const n = Math.max(1, Math.round(Math.abs(x1 - x0) / RIPPLE_STEP));
  const dx = (x1 - x0) / n;
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = x0 + i * dx;
    return [x, base + tilt * (i / n) + dir * ripple(x)] as XY;
  });
}

export const BODY = smooth([
  ...rippledEdge(100, 440, 97, 1, 2),
  [470, 86], [510, 68], [550, 50], ...ARM_END,
  [570, 100], [540, 114], [514, 128], [506, 142], [518, 156], [545, 159], ...LOWER_END,
  ...rippledEdge(540, 100, 206, -1, -1),
  ...[...LEFT_END].reverse(),
]);

/** Sel tetangga: tepinya mengikuti ujung sel ini dengan celah ±6, sisanya keluar bingkai */
const shift = (pts: XY[], dx: number, dy = 0): XY[] => pts.map(([x, y]) => [x + dx, y + dy]);
export const NEIGHBOURS = {
  straight: [
    smooth([...rippledEdge(-20, 84, 100, 1), ...shift(LEFT_END, -6), ...rippledEdge(84, -20, 207, -1)]),
    smooth([...rippledEdge(680, 570, 157, 1), ...shift(LOWER_END, 6), ...rippledEdge(576, 680, 209, -1)]),
  ],
  arm: smooth([...shift(ARM_END, 5.4, -2.5), armPt(220, 26), armPt(220, -26)]),
};

/*
 * Tekstur butiran sitoplasma (glikogen & ribosom) dalam satu ubin 26 × 26 yang diulang.
 * Posisinya ditetapkan dengan deret deterministik, bukan acak, supaya gambar selalu sama.
 */
export const GRAIN = Array.from({ length: 16 }, (_, i) => {
  const a = i * 2.39996;
  return {
    x: f(((Math.sin(a) * 0.5 + 0.5) * 25 + 0.5)),
    y: f(((Math.cos(a * 1.7) * 0.5 + 0.5) * 25 + 0.5)),
    r: f(0.45 + ((i * 7) % 5) * 0.16),
  };
});

/** Batang utama dan cabang dipisah supaya pola lurik selalu tegak lurus arah serat */
export const MAIN_REGION = 'M0 0H404L450 100L512 150H640V300H0Z';
export const ARM_REGION = 'M404 0H640V150H512L450 100Z';

/** Celah antar-miofibril (tempat mitokondria berbaris) */
export const GAPS_MAIN = [118, 135, 152, 169, 186].map(y => `M60 ${y}H610`).join('');
export const GAPS_ARM = [103, 120, 137].map(y => `M440 ${y}H680`).join('');
/** Baris mitokondria, dipotong di sekitar inti dan SR */
export const MITO_MAIN = ([[118, 80, 610], [135, 80, 124], [135, 222, 388], [135, 486, 610], [152, 80, 212], [152, 412, 610],
  [169, 80, 124], [169, 222, 610], [186, 80, 610]] as const).map(([y, a, b]) => `M${a} ${y}H${b}`).join('');
/** SR: jaring tipis di sekitar miofibril, di antara dua T-tubule */
export const SR_SEGMENTS = [[128, 134], [128, 170], [392, 134]].map(([x0, y]) => {
  let d = `M${x0} ${y}`;
  for (let x = x0; x < x0 + 88; x += 11) d += 'q2.75 -3 5.5 0t5.5 0';
  return d;
});
/** T-tubule mengikuti garis Z (jarak 9), digambar tiap 4 sarkomer */
export const TUBULES = Array.from({ length: 12 }, (_, i) => `M${92 + i * 36} 90V212`).join('');
export const NUCLEI = [262, 362];
export const CHROMATIN = NUCLEI.flatMap(cx => Array.from({ length: 12 }, (_, i) => {
  const a = i * 2.4;
  const d = Math.sqrt(i / 12) * 0.8;
  return { x: f(cx + Math.cos(a) * d * 28), y: f(152 + Math.sin(a) * d * 8) };
}));

export type Channel = { id: PartId; label: string; x: number; edge: number; light: string; color: string; dark: string };
export const CHANNELS: Channel[] = [
  { id: 'na', label: 'Na⁺', x: 200, edge: 96, light: '#7FB0F5', color: NA, dark: '#1C4FA6' },
  { id: 'ca', label: 'Ca²⁺', x: 380, edge: 97, light: '#5FB8A5', color: CA, dark: '#0E5A4B' },
  { id: 'herg', label: 'hERG', x: 312, edge: 204, light: '#DE8B92', color: K, dark: '#7F4046' },
];

/** Penanda untuk bagian bukan-channel yang bisa dipilih */
export const HOTSPOTS: { id: PartId; x: number; y: number }[] = [
  { id: 'membrane', x: 290, y: 97 },
  { id: 'sr', x: 172, y: 134 },
];

/** Bingkai tampilan: tepi sel tetangga terpotong di sini */
export const VIEWBOX = '40 24 572 244';

/* ---------- Potongan jaringan (dilihat dalam lingkaran, seperti di mikroskop) ----------
 * Serat otot jantung bercabang; garis bertangga = diskus interkalaris. Satu kardiomiosit = satu ruas
 * di antara dua diskus. Ruas di tengah (x 93–147 pada baris y 42) adalah sel yang disimulasikan. */

export const TISSUE_VIEW = { x: 64, y: -14, size: 112, cx: 120, cy: 42, r: 55 };
const ROWS = [-14, 14, 42, 70, 98];
const DISCS = [[10, 64, 118, 172, 226], [30, 84, 138, 192], [39, 93, 147, 201], [20, 74, 128, 182, 236], [48, 102, 156, 210]];
const BRIDGES = [[40, 150], [60, 175], [60, 185], [45, 160]];
export const MARKED = { row: 42, x1: 93, x2: 147 };

const edge = (c: number, x: number, side: -1 | 1) =>
  c + side * 9 + 1.3 * Math.sin(x / 15 + c * 0.37 + (side > 0 ? 1 : 0)) + side * 0.5 * Math.cos((x * Math.PI) / 4);
const xs = Array.from({ length: 37 }, (_, i) => 48 + i * 4);

export const TISSUE_FIBRES = ROWS.map(c => {
  const top = xs.map(x => `${f(x)} ${f(edge(c, x, -1))}`);
  const bottom = [...xs].reverse().map(x => `${f(x)} ${f(edge(c, x, 1))}`);
  return `M${top.join('L')}L${bottom.join('L')}Z`;
}).join('');

export const TISSUE_BRIDGES = BRIDGES.flatMap((row, i) => row.map(x => {
  const a = ROWS[i] + 8;
  const b = ROWS[i + 1] - 8;
  return `M${x} ${a}C${x + 4} ${a + 5} ${x + 10} ${b - 5} ${x + 16} ${b}L${x + 28} ${b}C${x + 22} ${b - 5} ${x + 16} ${a + 5} ${x + 12} ${a}Z`;
})).join('');

const discPath = (c: number, x: number) => `M${x} ${f(c - 9.5)}V${c - 3}H${x + 2.5}V${c + 3}H${x}V${f(c + 9.5)}`;
export const TISSUE_DISCS = ROWS.flatMap((c, i) => DISCS[i].map(x => discPath(c, x))).join('');

export const TISSUE_NUCLEI = ROWS.flatMap((c, i) => DISCS[i].slice(0, -1).map((x, j) => ({ x: (x + DISCS[i][j + 1]) / 2 + 1, y: c, on: c === MARKED.row && x === MARKED.x1 })));

/** Garis tepi ruas yang ditandai: tepi atas, diskus kanan, tepi bawah, diskus kiri */
export const TISSUE_MARKED = (() => {
  const { row: c, x1, x2 } = MARKED;
  const span = Array.from({ length: 15 }, (_, i) => x1 + ((x2 - x1) * i) / 14);
  const top = span.map(x => `${f(x)} ${f(edge(c, x, -1))}`).join('L');
  const bottom = [...span].reverse().map(x => `${f(x)} ${f(edge(c, x, 1))}`).join('L');
  return `M${top}L${x2} ${c - 3}H${x2 + 2.5}V${c + 3}H${x2}L${bottom}L${x1} ${c + 3}H${x1 + 2.5}V${c - 3}H${x1}Z`;
})();
