import type { BlockCurrent } from '@/lib/channelBlock';

/*
 * Isi panel penjelasan. Hanya bagian yang benar-benar ada di model O'Hara-Rudy (CiPA) yang bisa dipilih:
 * tiga channel yang diberi efek obat, membran, dan SR. Struktur lain (sarkomer, mitokondria, inti,
 * T-tubule, diskus) digambar supaya sel terlihat nyata, tetapi tidak bisa diklik karena tidak disimulasikan.
 * Setiap pernyataan punya sumber (DOI sudah dicek di Crossref).
 */

export type Source = { label: string; href: string };

export const SOURCES = {
  ohara2011: { label: 'O’Hara et al., 2011', href: 'https://doi.org/10.1371/journal.pcbi.1002061' },
  bers2002: { label: 'Bers, 2002', href: 'https://doi.org/10.1038/415198a' },
  sanguinetti2006: { label: 'Sanguinetti & Tristani-Firouzi, 2006', href: 'https://doi.org/10.1038/nature04710' },
  li2017: { label: 'Li et al., 2017', href: 'https://doi.org/10.1161/CIRCEP.116.004628' },
  li2019: { label: 'Li et al., 2019', href: 'https://doi.org/10.1002/cpt.1184' },
  dutta2017: { label: 'Dutta et al., 2017', href: 'https://doi.org/10.3389/fphys.2017.00616' },
  litvinukova2020: { label: 'Litviňuková et al., 2020', href: 'https://doi.org/10.1038/s41586-020-2797-4' },
} satisfies Record<string, Source>;

export type PartId = 'na' | 'ca' | 'herg' | 'membrane' | 'sr';
export type Part = {
  kind: string;
  title: string;
  subtitle: string;
  text: string;
  flow?: { color: string; text: string };
  /** Arus yang diberi efek obat di simulasi (dengan IC50) */
  currents?: BlockCurrent[];
  /** Kalimat "dalam simulasi ini" untuk bagian yang bukan channel ber-IC50 */
  note: string;
  sources: Source[];
};

export const NA = '#2F76E6';
export const CA = '#16856F';
export const K = '#B8545C';

export const PARTS: Record<PartId, Part> = {
  na: {
    kind: 'Ion channel', title: 'Sodium channel', subtitle: 'INa and INaL · Nav1.5',
    text: 'Sodium rushes in to start each beat (INa). A small late current (INaL) keeps flowing during the plateau.',
    flow: { color: NA, text: 'Na⁺ moves into the cell' },
    currents: ['INa', 'INaL'],
    note: 'Blocked by the drug according to its IC50 and Hill coefficient.',
    sources: [SOURCES.ohara2011, SOURCES.li2019],
  },
  ca: {
    kind: 'Ion channel', title: 'L-type calcium channel', subtitle: 'ICaL · Cav1.2',
    text: 'Calcium enters during the plateau and triggers the larger calcium release from the SR.',
    flow: { color: CA, text: 'Ca²⁺ moves into the cell' },
    currents: ['ICaL'],
    note: 'Blocked by the drug according to its IC50 and Hill coefficient.',
    sources: [SOURCES.bers2002, SOURCES.li2019],
  },
  herg: {
    kind: 'Ion channel', title: 'hERG potassium channel', subtitle: 'IKr · Kv11.1',
    text: 'Potassium leaves the cell and brings the voltage back to rest. Blocking hERG is the main way drugs make a beat last longer.',
    flow: { color: K, text: 'K⁺ moves out of the cell' },
    note: 'Blocked with the dynamic hERG model (Kmax, Ku, Vhalf). The block builds up while the channel opens during each beat, so it has no single percentage.',
    sources: [SOURCES.sanguinetti2006, SOURCES.li2017],
  },
  membrane: {
    kind: 'Cell structure', title: 'Cell membrane', subtitle: 'Sarcolemma',
    text: 'A thin lipid layer around the cell. The ion channels sit in it, and the voltage across it during one beat is the action potential.',
    note: 'The drug acts only on channels in this membrane. Its voltage over time is the action potential curve.',
    sources: [SOURCES.ohara2011],
  },
  sr: {
    kind: 'Calcium store', title: 'Sarcoplasmic reticulum', subtitle: 'SR',
    text: 'A network around each bundle of fibres. It stores calcium, releases it during the beat, and takes it back so the muscle can relax.',
    note: 'Its release and uptake shape the calcium transient curve. The drug does not act on it directly.',
    sources: [SOURCES.bers2002, SOURCES.ohara2011],
  },
};
