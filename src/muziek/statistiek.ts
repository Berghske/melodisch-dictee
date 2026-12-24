import type { ReeksSamenvatting } from './reeks';

export interface IntervalRegel {
  interval: string;
  pogingen: number;
  fout: number;
  /** Aandeel fout, van 0 tot 1. */
  foutgraad: number;
}

/** Telt de intervallen van alle reeksen samen; vaakst fout eerst. */
export function intervalOverzicht(reeksen: ReeksSamenvatting[]): IntervalRegel[] {
  const totaal = new Map<string, { pogingen: number; fout: number }>();
  for (const reeks of reeksen) {
    for (const [interval, telling] of Object.entries(reeks.intervallen)) {
      const som = totaal.get(interval) ?? { pogingen: 0, fout: 0 };
      som.pogingen += telling.pogingen;
      som.fout += telling.fout;
      totaal.set(interval, som);
    }
  }
  return [...totaal.entries()]
    .map(([interval, t]) => ({ interval, ...t, foutgraad: t.pogingen ? t.fout / t.pogingen : 0 }))
    .sort((a, b) => b.foutgraad - a.foutgraad || b.fout - a.fout || a.interval.localeCompare(b.interval));
}
