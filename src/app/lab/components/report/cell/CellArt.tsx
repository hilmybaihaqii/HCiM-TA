'use client';

import React, { memo, useId } from 'react';
import {
  ARM_ANGLE, ARM_REGION, ARM_ROTATE, BODY, CHANNELS, CHROMATIN, GAPS_ARM, GAPS_MAIN, GRAIN, HOTSPOTS, MAIN_REGION, MITO_MAIN,
  NEIGHBOURS, NUCLEI, SR_SEGMENTS, TISSUE_BRIDGES, TISSUE_DISCS, TISSUE_FIBRES, TISSUE_MARKED, TISSUE_NUCLEI, TISSUE_VIEW,
  TUBULES, VIEWBOX,
} from './cellGeometry';
import { CA, PARTS, type PartId } from './cellParts';
import styles from './cell.module.css';

/*
 * Gambar sel dibagi dua lapis supaya halaman tetap ringan:
 * - CellArt: gambar statis yang berat (pola lurik, clip). Hanya digambar ulang saat pilihan berubah;
 *   tidak ada efek hover, jadi gerakan kursor tidak memicu gambar ulang.
 * - CellMotion: lapisan tipis di atasnya (halo + ion yang lewat) dengan lapisan komposit sendiri.
 * Yang bisa dipilih hanya bagian yang ada di model: tiga channel, membran, dan SR.
 * Sarkomer, mitokondria, inti, T-tubule, dan sel tetangga hanya gambar (tidak bisa diklik).
 */

function Plus({ x, y, active }: { x: number; y: number; active: boolean }) {
  return (
    <g pointerEvents="none">
      <circle cx={x} cy={y} r="10" fill={active ? 'var(--action)' : 'var(--surface-white)'} stroke="var(--action)" strokeOpacity={active ? 1 : 0.24} />
      <path d={`M${x - 4} ${y}H${x + 4}M${x} ${y - 4}V${y + 4}`} stroke={active ? 'var(--surface-white)' : 'var(--action)'} strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

export const CellArt = memo(function CellArt({ selected, onSelect }: { selected: PartId; onSelect: (id: PartId) => void }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ref = (name: string) => `url(#${uid}-${name})`;
  const on = (id: PartId) => selected === id;

  const hit = (id: PartId) => ({
    role: 'button',
    tabIndex: 0,
    'aria-label': PARTS[id].title,
    'aria-pressed': selected === id,
    className: styles.part,
    onClick: () => onSelect(id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(id);
      }
    },
  });

  return (
    <svg viewBox={VIEWBOX} className="block h-auto w-full" role="group" aria-label="Simplified heart muscle cell">
      <defs>
        <clipPath id={`${uid}-body`}><path d={BODY} /></clipPath>
        <clipPath id={`${uid}-main`}><path d={MAIN_REGION} /></clipPath>
        <clipPath id={`${uid}-arm`}><path d={ARM_REGION} /></clipPath>
        <linearGradient id={`${uid}-cell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F9DCD9" />
          <stop offset="1" stopColor="#EFBFBE" />
        </linearGradient>
        {/* Lurik: pita A (lebih gelap) dan garis Z tiap 9 satuan */}
        {[['str', undefined], ['str-arm', `rotate(${ARM_ANGLE})`]].map(([id, transform]) => (
          <pattern key={id} id={`${uid}-${id}`} width="9" height="20" patternUnits="userSpaceOnUse" patternTransform={transform}>
            <rect x="2.4" width="4.2" height="20" fill="#C25F6A" fillOpacity="0.17" />
            <rect width="0.9" height="20" fill="#A94F5A" fillOpacity="0.5" />
          </pattern>
        ))}
        {/* Butiran sitoplasma: ubin berulang supaya isi sel tidak terlihat polos */}
        <pattern id={`${uid}-grain`} width="26" height="26" patternUnits="userSpaceOnUse">
          {GRAIN.map(g => <circle key={`${g.x}-${g.y}`} cx={g.x} cy={g.y} r={g.r} fill="#8E3A44" fillOpacity="0.13" />)}
        </pattern>
        <radialGradient id={`${uid}-nucleus`} cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#E3A0A5" />
          <stop offset="1" stopColor="#BE6E77" />
        </radialGradient>
        {CHANNELS.map(c => (
          <linearGradient key={c.id} id={`${uid}-ch-${c.id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={c.dark} />
            <stop offset="0.4" stopColor={c.light} />
            <stop offset="0.7" stopColor={c.color} />
            <stop offset="1" stopColor={c.dark} />
          </linearGradient>
        ))}
      </defs>

      {/* Sel tetangga (hanya gambar) */}
      <g opacity="0.5" aria-hidden="true">
        {NEIGHBOURS.straight.map(d => (
          <g key={d}>
            <path d={d} fill={ref('cell')} />
            <path d={d} fill={ref('str')} />
            <path d={d} fill={ref('grain')} />
          </g>
        ))}
        <path d={NEIGHBOURS.arm} fill={ref('cell')} />
        <path d={NEIGHBOURS.arm} fill={ref('str-arm')} />
        <path d={NEIGHBOURS.arm} fill={ref('grain')} />
      </g>

      {/* Badan sel: miofibril lurik (tegak lurus arah serat), T-tubule, mitokondria, inti (hanya gambar) */}
      <g aria-hidden="true">
        <path d={BODY} fill={ref('cell')} />
        <g clipPath={ref('body')}>
          <path d={MAIN_REGION} fill={ref('str')} clipPath={ref('main')} />
          <path d={ARM_REGION} fill={ref('str-arm')} clipPath={ref('arm')} />
          <g clipPath={ref('main')}>
            <path d={GAPS_MAIN} stroke="#F9DCD9" strokeWidth="2.2" />
            <path d={TUBULES} stroke="#9E4652" strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="2 2.5" />
            <path d={MITO_MAIN} stroke="#DD8A8C" strokeWidth="3.2" strokeDasharray="5.5 3.5" strokeLinecap="round" />
            {/* Garis gelap di tengah tiap mitokondria: kesan krista, bukan kapsul polos */}
            <path d={MITO_MAIN} stroke="#A94F5A" strokeOpacity="0.4" strokeWidth="0.9" strokeDasharray="3.5 5.5" strokeLinecap="round" />
          </g>
          <g clipPath={ref('arm')}>
            <g transform={ARM_ROTATE}>
              <path d={GAPS_ARM} stroke="#F9DCD9" strokeWidth="2.2" />
              <path d={GAPS_ARM} stroke="#DD8A8C" strokeWidth="3.2" strokeDasharray="5.5 3.5" strokeLinecap="round" />
              <path d={GAPS_ARM} stroke="#A94F5A" strokeOpacity="0.4" strokeWidth="0.9" strokeDasharray="3.5 5.5" strokeLinecap="round" />
            </g>
          </g>
          <rect x="0" y="0" width="680" height="300" fill={ref('grain')} />
          {/* Sitoplasma jernih di sekitar inti, lalu inti */}
          {NUCLEI.map(cx => <ellipse key={cx} cx={cx} cy="152" rx="48" ry="17" fill="#F7D9D6" />)}
          {NUCLEI.map(cx => (
            <g key={cx}>
              <ellipse cx={cx} cy="152" rx="32" ry="11" fill={ref('nucleus')} stroke="#A9555F" strokeWidth="1.1" />
              <circle cx={cx + 9} cy="151" r="3.6" fill="#7E3540" fillOpacity="0.7" />
            </g>
          ))}
          {CHROMATIN.map(c => <circle key={`${c.x}-${c.y}`} cx={c.x} cy={c.y} r="1.2" fill="#7E3540" fillOpacity="0.35" />)}
          {/* Kedalaman: bayangan dalam di tepi sel */}
          <path d={BODY} fill="none" stroke="#6E2530" strokeOpacity="0.09" strokeWidth="22" />
        </g>
      </g>

      <g {...hit('sr')}>
        {SR_SEGMENTS.map(d => (
          <g key={d} fill="none" strokeLinecap="round">
            <path d={d} stroke="transparent" strokeWidth="12" />
            <path d={d} stroke={on('sr') ? 'var(--action)' : '#FFFFFF'} strokeWidth="2.4" />
            <path d={d} stroke={CA} strokeOpacity="0.5" strokeWidth="1" />
          </g>
        ))}
      </g>

      {/* Membran sel (sarkolema) */}
      <g {...hit('membrane')}>
        <path d={BODY} fill="none" stroke="transparent" strokeWidth="14" pointerEvents="stroke" />
        <path d={BODY} fill="none" stroke={on('membrane') ? 'var(--action)' : '#C9737C'} strokeWidth="3" pointerEvents="none" />
        <path d={BODY} fill="none" stroke="#FFF6F3" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="0.1 4.5" pointerEvents="none" />
      </g>

      {HOTSPOTS.map(h => <Plus key={h.id} x={h.x} y={h.y} active={on(h.id)} />)}

      {/* Channel yang diberi efek obat di simulasi, menembus membran */}
      {CHANNELS.map(c => {
        const active = on(c.id);
        const top = c.edge < 150;
        return (
          <g key={c.id} {...hit(c.id)}>
            <rect className={styles.focus} x={c.x - 34} y={top ? 30 : c.edge - 30} width="68" height="96" rx="14" fill="transparent" />
            <rect x={c.x - 2} y={c.edge - 18} width="4" height="36" fill="#FFF3F0" />
            <rect x={c.x - 14} y={c.edge - 20} width="12" height="40" rx="6" fill={ref(`ch-${c.id}`)} />
            <rect x={c.x + 2} y={c.edge - 20} width="12" height="40" rx="6" fill={ref(`ch-${c.id}`)} />
            <text x={c.x} y={top ? 56 : 252} textAnchor="middle" fontSize="20" fontWeight={active ? 600 : 500} fill="var(--foreground)" fillOpacity={active ? 1 : 0.72}>
              {c.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
});

/** Lapisan gerak di atas CellArt: halo dan ion yang melewati channel terpilih */
export function CellMotion({ selected }: { selected: PartId }) {
  const c = CHANNELS.find(ch => ch.id === selected);
  return (
    <svg viewBox={VIEWBOX} className={`pointer-events-none absolute inset-0 h-full w-full ${styles.layer}`} aria-hidden="true">
      {c && (
        <g key={c.id}>
          <circle className={styles.halo} cx={c.x} cy={c.edge} r="30" fill={c.color} fillOpacity="0.14" />
          <g transform={`translate(${c.x} ${c.edge})`}>
            {[0, 1, 2].map(i => <circle key={i} className={styles.ion} r="3.6" fill="#fff" stroke={c.color} strokeWidth="2" />)}
          </g>
          <path d={`M${c.x + 22} ${c.edge - 9}v18m-4.5 -4.5l4.5 4.5l4.5 -4.5`} stroke={c.color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      )}
    </svg>
  );
}

/** Jaringan otot jantung dalam lingkaran: serat bercabang, diskus bertangga, satu sel (ruas) ditandai */
export function TissueInset() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const v = TISSUE_VIEW;
  return (
    <svg viewBox={`${v.x} ${v.y} ${v.size} ${v.size}`} className="block w-32" aria-hidden="true">
      <defs>
        <clipPath id={`${uid}-lens`}><circle cx={v.cx} cy={v.cy} r={v.r} /></clipPath>
        <pattern id={`${uid}-tstr`} width="2.6" height="10" patternUnits="userSpaceOnUse">
          <rect width="0.7" height="10" fill="#A94F5A" fillOpacity="0.4" />
        </pattern>
      </defs>
      <g clipPath={`url(#${uid}-lens)`}>
        <rect x={v.x} y={v.y} width={v.size} height={v.size} fill="#FBEDEB" />
        <path d={TISSUE_FIBRES + TISSUE_BRIDGES} fill="#EFC2C0" />
        <path d={TISSUE_MARKED} fill="#D86B76" />
        <path d={TISSUE_FIBRES + TISSUE_BRIDGES} fill={`url(#${uid}-tstr)`} />
        {TISSUE_NUCLEI.map(n => <ellipse key={`${n.x}-${n.y}`} cx={n.x} cy={n.y} rx="5" ry="2.2" fill={n.on ? '#7E2A35' : '#C98287'} />)}
        <path d={TISSUE_DISCS} fill="none" stroke="#9E4652" strokeWidth="1.1" strokeOpacity="0.8" />
        <path d={TISSUE_MARKED} fill="none" stroke="var(--foreground)" strokeWidth="1.6" strokeLinejoin="round" />
      </g>
      <circle cx={v.cx} cy={v.cy} r={v.r} fill="none" stroke="var(--foreground)" strokeOpacity="0.15" />
    </svg>
  );
}
