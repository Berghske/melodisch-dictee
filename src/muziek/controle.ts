import type { Setje } from './generator';

const INTERVALNAMEN: Record<number, string> = {
  1: 'secunde',
  2: 'terts',
  3: 'kwart',
  4: 'kwint',
};

/** Naam van het interval tussen twee nootindexen, bv. "terts omhoog". */
export function intervalNaam(van: number, naar: number): string {
  const afstand = Math.abs(naar - van);
  const naam = INTERVALNAMEN[afstand] ?? `${afstand + 1}-interval`;
  return `${naam} ${naar > van ? 'omhoog' : 'omlaag'}`;
}

export interface NootResultaat {
  /** De juiste noot (index in de toonladder). */
  juisteNoot: number;
  /** Wat ingegeven werd; null als de noot niet ingevuld is. */
  antwoord: number | null;
  juist: boolean;
  /** Interval in de oplossing dat naar deze noot leidt, bv. "kwint omlaag". */
  interval: string;
}

export interface SetjeResultaat {
  /** Eén item per te raden noot (de startnoot telt niet mee). */
  noten: NootResultaat[];
  aantalJuist: number;
  volledigJuist: boolean;
}

/**
 * Vergelijkt de ingegeven noten met het setje.
 * `antwoord` bevat enkel de te raden noten, zonder de startnoot.
 */
export function controleer(setje: Setje, antwoord: (number | null)[]): SetjeResultaat {
  const noten: NootResultaat[] = [];
  for (let i = 1; i < setje.noten.length; i++) {
    const juisteNoot = setje.noten[i]!;
    const gegeven = antwoord[i - 1] ?? null;
    noten.push({
      juisteNoot,
      antwoord: gegeven,
      juist: gegeven === juisteNoot,
      interval: intervalNaam(setje.noten[i - 1]!, juisteNoot),
    });
  }
  const aantalJuist = noten.filter((n) => n.juist).length;
  return { noten, aantalJuist, volledigJuist: aantalJuist === noten.length };
}
