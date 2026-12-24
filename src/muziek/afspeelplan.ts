import type { Setje } from './generator';
import type { Vooraf } from './instellingen';
import type { Toonladder } from './toonladders';

/** Eén noot in een reeks, met plaats en lengte uitgedrukt in tellen. */
export interface Gebeurtenis {
  midi: number;
  /** Starttijd in tellen vanaf het begin van de reeks. */
  tel: number;
  /** Lengte in tellen. */
  duur: number;
  /** Plaats van de noot in het setje (0 = startnoot); -1 voor het voorspel. */
  index: number;
}

/** Pauze tussen de startnoot en de vier volgende noten, in tellen. */
export const PAUZE_NA_STARTNOOT = 1;

/** Startnoot, korte pauze, dan de overige noten; elke noot één tel. */
export function planSetje(toonladder: Toonladder, setje: Setje, vanafTel = 0): Gebeurtenis[] {
  return setje.noten.map((nootIndex, i) => ({
    midi: toonladder.noten[nootIndex]!.midi,
    tel: vanafTel + (i === 0 ? 0 : i + PAUZE_NA_STARTNOOT),
    duur: 1,
    index: i,
  }));
}

/**
 * Toonladder of drieklank om de toonaard in het oor te zetten: vlot omhoog
 * (halve tellen), de laatste noot een tel lang, gevolgd door een tel pauze.
 */
export function planVooraf(
  toonladder: Toonladder,
  soort: Vooraf,
): { gebeurtenissen: Gebeurtenis[]; lengte: number } {
  if (soort === 'uit') return { gebeurtenissen: [], lengte: 0 };
  const indexen =
    soort === 'toonladder' ? toonladder.noten.map((_, i) => i) : toonladder.drieklank;
  const gebeurtenissen = indexen.map((nootIndex, i) => ({
    midi: toonladder.noten[nootIndex]!.midi,
    tel: i * 0.5,
    duur: i === indexen.length - 1 ? 1 : 0.5,
    index: -1,
  }));
  return { gebeurtenissen, lengte: (indexen.length - 1) * 0.5 + 2 };
}

/** De toonladder omhoog en weer omlaag, in halve tellen; de hoogste en laatste noot een tel. */
export function planToonladder(toonladder: Toonladder): Gebeurtenis[] {
  const top = toonladder.noten.length - 1;
  const volgorde = [
    ...toonladder.noten.map((_, i) => i),
    ...toonladder.noten.map((_, i) => top - i).slice(1),
  ];
  let tel = 0;
  return volgorde.map((nootIndex, i) => {
    const duur = nootIndex === top || i === volgorde.length - 1 ? 1 : 0.5;
    const gebeurtenis = { midi: toonladder.noten[nootIndex]!.midi, tel, duur, index: -1 };
    tel += duur;
    return gebeurtenis;
  });
}
