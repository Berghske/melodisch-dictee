import type { Toonladder } from './toonladders';

/** 1 = enkel secundes, 2 = secundes en sprongen binnen de tonicadrieklank. */
export type Niveau = 1 | 2;

/** Geeft een getal in [0, 1), zoals Math.random. Vervangbaar voor tests. */
export type Rng = () => number;

export interface Setje {
  toonladderId: string;
  /** Indexen in `toonladder.noten`; de eerste is de startnoot. */
  noten: number[];
}

export interface GeneratorOpties {
  niveau: Niveau;
  /** Aantal noten per setje, startnoot inbegrepen. Standaard 5. */
  lengte?: number;
  /** Index van de startnoot. Standaard de grondnoot van de toonladder. */
  startnoot?: number;
  /** Het vorige setje, om twee keer hetzelfde na elkaar te vermijden. */
  vorige?: Setje | null;
  rng?: Rng;
}

export const STANDAARD_LENGTE = 5;

/** Kans dat op niveau 2 een sprong gekozen wordt wanneer er een mogelijk is. */
const KANS_OP_SPRONG = 0.45;

/** Sprongen in diatonische stappen: terts (2), kwart (3), kwint (4). */
const TOEGELATEN_SPRONGEN = [2, 3, 4];

/** Buurnoten in de toonladder: een secunde omhoog of omlaag, binnen het bereik. */
export function secundes(toonladder: Toonladder, van: number): number[] {
  return [van - 1, van + 1].filter((i) => i >= 0 && i < toonladder.noten.length);
}

/** Sprongen vanaf `van` naar een andere drieklanknoot: terts, kwart of kwint. */
export function drieklanksprongen(toonladder: Toonladder, van: number): number[] {
  if (!toonladder.drieklank.includes(van)) return [];
  return toonladder.drieklank.filter((naar) =>
    TOEGELATEN_SPRONGEN.includes(Math.abs(naar - van)),
  );
}

/** Is de stap van `van` naar `naar` toegelaten op dit niveau? */
export function isGeldigeStap(
  toonladder: Toonladder,
  van: number,
  naar: number,
  niveau: Niveau,
): boolean {
  if (secundes(toonladder, van).includes(naar)) return true;
  return niveau === 2 && drieklanksprongen(toonladder, van).includes(naar);
}

function kies<T>(lijst: T[], rng: Rng): T {
  const item = lijst[Math.floor(rng() * lijst.length)];
  if (item === undefined) throw new Error('Geen kandidaten om uit te kiezen');
  return item;
}

function zelfde(a: Setje, b: Setje): boolean {
  return (
    a.toonladderId === b.toonladderId &&
    a.noten.length === b.noten.length &&
    a.noten.every((n, i) => n === b.noten[i])
  );
}

function maakSetje(toonladder: Toonladder, opties: GeneratorOpties, rng: Rng): Setje {
  const lengte = opties.lengte ?? STANDAARD_LENGTE;
  const noten = [opties.startnoot ?? toonladder.grondnoot];
  while (noten.length < lengte) {
    const huidige = noten[noten.length - 1]!;
    const stappen = secundes(toonladder, huidige);
    const sprongen = opties.niveau === 2 ? drieklanksprongen(toonladder, huidige) : [];
    const neemSprong = sprongen.length > 0 && rng() < KANS_OP_SPRONG;
    noten.push(kies(neemSprong ? sprongen : stappen, rng));
  }
  return { toonladderId: toonladder.id, noten };
}

/** Genereert een willekeurig setje dat verschilt van het vorige. */
export function genereerSetje(toonladder: Toonladder, opties: GeneratorOpties): Setje {
  const rng = opties.rng ?? Math.random;
  let setje = maakSetje(toonladder, opties, rng);
  for (let poging = 0; opties.vorige && zelfde(setje, opties.vorige) && poging < 50; poging++) {
    setje = maakSetje(toonladder, opties, rng);
  }
  return setje;
}
