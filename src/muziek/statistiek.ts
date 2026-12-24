import type { ReeksSamenvatting } from './reeks';

export interface IntervalRegel {
  interval: string;
  pogingen: number;
  fout: number;
  /** Aandeel fout, van 0 tot 1. */
  foutgraad: number;
}

/** Vanaf dit aantal pogingen telt een interval mee als zwak punt. */
export const MIN_POGINGEN_ZWAK = 5;

/** Foutgraad per interval dat al vaak genoeg voorkwam en minstens één keer fout ging. */
export function intervalGewichten(reeksen: ReeksSamenvatting[]): Record<string, number> {
  const gewichten: Record<string, number> = {};
  for (const regel of intervalOverzicht(reeksen)) {
    if (regel.pogingen >= MIN_POGINGEN_ZWAK && regel.fout > 0) {
      gewichten[regel.interval] = regel.foutgraad;
    }
  }
  return gewichten;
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
