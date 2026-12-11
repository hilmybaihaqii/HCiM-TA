import { IC50_CHANNELS, type DrugDb, type PipelineJob } from './pipeline';

/*
 * Seberapa kuat obat menghambat tiap channel pada run ini (model Hill standar CiPA):
 *   blok = 1 / (1 + (IC50 / C)^h)
 * Hanya INa, INaL, dan ICaL. hERG memakai model pengikatan dinamis (Kmax, Ku, Vhalf),
 * jadi bloknya berubah sepanjang satu detak dan tidak punya satu angka persen.
 */

export type BlockCurrent = (typeof IC50_CHANNELS)[number]['channel'];
export type DoseBlock = { dose: number; conc: number; block: number };
export type CurrentBlock = { current: BlockCurrent; ic50?: number; hill?: number; doses: DoseBlock[] };

const num = (...values: unknown[]) =>
  values.find((v): v is number => typeof v === 'number' && Number.isFinite(v));

export function hillBlock(conc: number, ic50: number, hill = 1) {
  return 1 / (1 + Math.pow(ic50 / conc, hill));
}

/** Konsentrasi tiap dosis yang disimulasikan (nM), urut dari dosis terkecil */
function doseConcentrations(job: PipelineJob, cmax?: number): { dose: number; conc: number }[] {
  const r = job.sim_result;
  const perDose = [...(r?.per_dose ?? [])].sort((a, b) => a.dose - b.dose);
  if (perDose.length) return perDose.map(d => ({ dose: d.dose, conc: d.conc_nM }));

  const doses = r?.doses ?? job.sim_params?.doses ?? (job.sim_params?.dose ? [job.sim_params.dose] : []);
  const concs = Array.isArray(r?.conc_nM) ? r.conc_nM : typeof r?.conc_nM === 'number' ? [r.conc_nM] : [];
  return doses.map((dose, i) => ({ dose, conc: num(concs[i], cmax !== undefined ? dose * cmax : undefined) ?? NaN }));
}

/** Parameter dipilih dengan urutan yang sama seperti tab "Drug & method": isian user > sim_params > database CiPA */
export function channelBlocks(job: PipelineJob, db: DrugDb | null): CurrentBlock[] {
  const req = job.request ?? {};
  const sp = job.sim_params ?? {};
  const drug = req.drug ?? sp.drug;
  const entry = drug ? db?.drugs[drug.toLowerCase()] : undefined;
  const points = doseConcentrations(job, num(req.cmax_nM, sp.cmax_nM, entry?.cmax_nM))
    .filter(p => Number.isFinite(p.conc) && p.conc > 0);

  return IC50_CHANNELS.map(({ channel, ic50: ic50Key, hill: hillKey }) => {
    const ic50 = num(req.ic50?.[ic50Key], sp.ic50?.[ic50Key], entry?.ic50?.[ic50Key]);
    const hill = num(req.ic50?.[hillKey], sp.ic50?.[hillKey], entry?.ic50?.[hillKey]);
    return {
      current: channel,
      ic50,
      hill,
      doses: ic50 !== undefined && ic50 > 0 ? points.map(p => ({ ...p, block: hillBlock(p.conc, ic50, hill ?? 1) })) : [],
    };
  });
}

/** Persen blok: "0%", "<1%", "12%" */
export function formatBlock(block: number) {
  const p = block * 100;
  if (p === 0) return '0%';
  return p < 1 ? '<1%' : `${Math.round(p)}%`;
}
