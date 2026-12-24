// Het leerpad: een vaste reeks stappen die van eenvoudig luisteren (omhoog of
// omlaag?) opbouwt naar het volledige dictee. Een stap is geslaagd vanaf de
// slaaggrens; dan komt de volgende stap vrij.
import type { SetjeResultaat } from './controle';
import {
  drieklanksprongen,
  genereerSetje,
  secundes,
  type Niveau,
  type Rng,
  type Setje,
} from './generator';
import type { OefenBron, Opgave } from './reeks';
import type { Toonladder } from './toonladders';

export type StapSoort = 'richting' | 'stapsprong' | 'trap' | 'melodie';

export interface Leerstap {
  id: string;
  soort: StapSoort;
  titel: string;
  /** 'trap': de noten waaruit gekozen wordt (indexen in de toonladder). */
  pool?: number[];
  /** 'melodie': aantal te raden noten na de startnoot. */
  teRaden?: number;
  /** 'melodie': 1 = enkel secundes, 2 = ook drieklanksprongen. */
  niveau?: Niveau;
}

export const VRAGEN_PER_STAP = 8;

/** Aandeel juiste antwoorden waarmee een stap geslaagd is. */
export const SLAAGGRENS = 0.8;

export const LEERSTAPPEN: Leerstap[] = [
  { id: 'richting', soort: 'richting', titel: 'Omhoog of omlaag?' },
  { id: 'stapsprong', soort: 'stapsprong', titel: 'Stap of sprong?' },
  { id: 'trap-3', soort: 'trap', titel: 'Welke noot? De eerste drie', pool: [1, 2] },
  { id: 'trap-5', soort: 'trap', titel: 'Welke noot? De eerste vijf', pool: [1, 2, 3, 4] },
  { id: 'trap-drieklank', soort: 'trap', titel: 'Welke noot? De drieklank', pool: [2, 4, 7] },
  { id: 'trap-alle', soort: 'trap', titel: 'Welke noot? Alle noten', pool: [1, 2, 3, 4, 5, 6, 7] },
  { id: 'mel-2-stap', soort: 'melodie', titel: 'Twee noten, in stapjes', teRaden: 2, niveau: 1 },
  { id: 'mel-3-stap', soort: 'melodie', titel: 'Drie noten, in stapjes', teRaden: 3, niveau: 1 },
  { id: 'mel-4-stap', soort: 'melodie', titel: 'Vier noten, in stapjes', teRaden: 4, niveau: 1 },
  { id: 'mel-2-sprong', soort: 'melodie', titel: 'Twee noten, met sprongen', teRaden: 2, niveau: 2 },
  { id: 'mel-3-sprong', soort: 'melodie', titel: 'Drie noten, met sprongen', teRaden: 3, niveau: 2 },
  { id: 'mel-4-sprong', soort: 'melodie', titel: 'Vier noten, met sprongen', teRaden: 4, niveau: 2 },
];

const lijstTekst = (toonladder: Toonladder, indexen: number[]) =>
  indexen.map((i) => toonladder.noten[i]!.label).join(', ');

/** Korte uitleg van een stap, met de nootnamen van de gekozen toonladder. */
export function stapUitleg(stap: Leerstap, toonladder: Toonladder): string {
  const grond = toonladder.noten[toonladder.grondnoot]!.label;
  switch (stap.soort) {
    case 'richting':
      return 'Je hoort twee noten. Gaat de tweede omhoog of omlaag?';
    case 'stapsprong':
      return 'Je hoort twee noten. Is het een stap naar de buurnoot of een sprong?';
    case 'trap':
      return `Je hoort ${grond} en dan één noot: ${lijstTekst(toonladder, stap.pool ?? [])}.`;
    case 'melodie':
      return stap.niveau === 2
        ? `De startnoot krijg je, daarna ${stap.teRaden} noten met stapjes en sprongen in de drieklank.`
        : `De startnoot krijg je, daarna ${stap.teRaden} noten die telkens één stap opschuiven.`;
  }
}

function kies<T>(lijst: T[], rng: Rng): T {
  const item = lijst[Math.min(lijst.length - 1, Math.floor(rng() * lijst.length))];
  if (item === undefined) throw new Error('Geen kandidaten om uit te kiezen');
  return item;
}

const willekeurigeNoot = (toonladder: Toonladder, rng: Rng) =>
  Math.min(toonladder.noten.length - 1, Math.floor(rng() * toonladder.noten.length));

/** Twee noten: een secunde vanaf een willekeurige noot, of een sprong in de drieklank. */
function tweeNoten(toonladder: Toonladder, sprong: boolean, rng: Rng): number[] {
  if (sprong) {
    const van = kies(toonladder.drieklank, rng);
    return [van, kies(drieklanksprongen(toonladder, van), rng)];
  }
  const van = willekeurigeNoot(toonladder, rng);
  return [van, kies(secundes(toonladder, van), rng)];
}

const heeftSprong = (setje: Setje) =>
  setje.noten.some((noot, i) => i > 0 && Math.abs(noot - setje.noten[i - 1]!) > 1);

function melodie(toonladder: Toonladder, stap: Leerstap, vorige: Setje | null, rng: Rng): Setje {
  const niveau = stap.niveau ?? 1;
  let setje: Setje | null = null;
  // Met sprongen: zoek een setje waar ook echt een sprong in zit.
  for (let poging = 0; poging < 30; poging++) {
    setje = genereerSetje(toonladder, {
      niveau,
      lengte: (stap.teRaden ?? 4) + 1,
      startnoot: willekeurigeNoot(toonladder, rng),
      vorige,
      rng,
    });
    if (niveau === 1 || heeftSprong(setje)) break;
  }
  return setje!;
}

function maakOpgave(stap: Leerstap, toonladder: Toonladder, vorige: Setje | null, rng: Rng): Opgave {
  const setje = (noten: number[]): Setje => ({ toonladderId: toonladder.id, noten });
  switch (stap.soort) {
    case 'richting': {
      const noten = tweeNoten(toonladder, rng() < 0.5, rng);
      return {
        toonladder,
        setje: setje(noten),
        vraag: {
          opties: [
            { id: 'omhoog', tekst: '↑ Omhoog' },
            { id: 'omlaag', tekst: '↓ Omlaag' },
          ],
          juist: noten[1]! > noten[0]! ? 'omhoog' : 'omlaag',
        },
      };
    }
    case 'stapsprong': {
      const sprong = rng() < 0.5;
      return {
        toonladder,
        setje: setje(tweeNoten(toonladder, sprong, rng)),
        vraag: {
          opties: [
            { id: 'stap', tekst: 'Stap' },
            { id: 'sprong', tekst: 'Sprong' },
          ],
          juist: sprong ? 'sprong' : 'stap',
        },
      };
    }
    case 'trap': {
      const pool = stap.pool ?? [];
      return { toonladder, setje: setje([toonladder.grondnoot, kies(pool, rng)]), keuzes: pool };
    }
    case 'melodie':
      return { toonladder, setje: melodie(toonladder, stap, vorige, rng) };
  }
}

const zelfde = (a: Setje, b: Setje | null) =>
  !!b && a.noten.length === b.noten.length && a.noten.every((n, i) => n === b.noten[i]);

/** Maakt een vraag voor deze stap, verschillend van de vorige. */
export function maakLeervraag(
  stap: Leerstap,
  toonladder: Toonladder,
  vorige: Setje | null = null,
  rng: Rng = Math.random,
): Opgave {
  let opgave = maakOpgave(stap, toonladder, vorige, rng);
  for (let poging = 0; zelfde(opgave.setje, vorige) && poging < 20; poging++) {
    opgave = maakOpgave(stap, toonladder, vorige, rng);
  }
  return opgave;
}

/* ---------- Voortgang ---------- */

export interface StapVoortgang {
  /** Beste score tot nu toe, van 0 tot 1. */
  beste: number;
  /** Aantal keer dat de stap volledig afgewerkt is. */
  pogingen: number;
}

export type Leervoortgang = Record<string, StapVoortgang>;

export const isGeslaagd = (voortgang: Leervoortgang, stapId: string) =>
  (voortgang[stapId]?.beste ?? 0) >= SLAAGGRENS;

/** De eerste stap is altijd open; de volgende zodra de vorige geslaagd is. */
export function isOpen(voortgang: Leervoortgang, index: number): boolean {
  if (index <= 0) return true;
  const vorige = LEERSTAPPEN[index - 1];
  return !!vorige && isGeslaagd(voortgang, vorige.id);
}

/**
 * Het niveau waarop geoefend wordt: het nummer van de eerste stap die nog niet
 * geslaagd is (1 tot het aantal stappen). `voltooid` als alle stappen geslaagd zijn.
 */
export function huidigNiveau(voortgang: Leervoortgang): { niveau: number; voltooid: boolean } {
  const index = LEERSTAPPEN.findIndex((stap) => !isGeslaagd(voortgang, stap.id));
  return index < 0
    ? { niveau: LEERSTAPPEN.length, voltooid: true }
    : { niveau: index + 1, voltooid: false };
}

const RANGNAMEN = ['Leerling', 'Gezel', 'Meester', 'Virtuoos'];

/** Rang bij een niveau: vier rangen met elk drie treden, bv. "Gezel II". */
export function rang(niveau: number): { rang: number; trede: number; naam: string } {
  const n = Math.min(RANGNAMEN.length * 3, Math.max(1, Math.round(niveau)));
  const r = Math.floor((n - 1) / 3);
  const trede = ((n - 1) % 3) + 1;
  return { rang: r, trede, naam: `${RANGNAMEN[r]} ${'I'.repeat(trede)}` };
}

export function werkVoortgangBij(
  voortgang: Leervoortgang,
  stapId: string,
  score: number,
): Leervoortgang {
  const oud = voortgang[stapId] ?? { beste: 0, pogingen: 0 };
  return {
    ...voortgang,
    [stapId]: { beste: Math.max(oud.beste, score), pogingen: oud.pogingen + 1 },
  };
}

/** Haalt enkel geldige gegevens van bekende stappen uit bewaarde voortgang. */
export function maakVoortgangGeldig(ruw: unknown): Leervoortgang {
  const r = (ruw && typeof ruw === 'object' ? ruw : {}) as Record<string, unknown>;
  const geldig: Leervoortgang = {};
  for (const stap of LEERSTAPPEN) {
    const v = r[stap.id] as Partial<StapVoortgang> | undefined;
    if (!v || typeof v.beste !== 'number' || !Number.isFinite(v.beste)) continue;
    geldig[stap.id] = {
      beste: Math.min(1, Math.max(0, v.beste)),
      pogingen: typeof v.pogingen === 'number' && v.pogingen > 0 ? Math.round(v.pogingen) : 1,
    };
  }
  return geldig;
}

/* ---------- Eén beurt van een stap ---------- */

export class Leerreeks implements OefenBron {
  private vorige: Setje | null = null;
  private gestart = 0;
  private juist = 0;
  private aantal = 0;
  private hulp = 0;

  constructor(
    readonly stap: Leerstap,
    readonly toonladder: Toonladder,
    private readonly rng: Rng = Math.random,
  ) {}

  get nummer(): number {
    return this.gestart;
  }

  get totaal(): number {
    return VRAGEN_PER_STAP;
  }

  get isLaatste(): boolean {
    return this.gestart >= this.totaal;
  }

  get tussenstand(): { juisteNoten: number; totaalNoten: number } {
    return { juisteNoten: this.juist, totaalNoten: this.aantal };
  }

  /** Aandeel juiste antwoorden, van 0 tot 1. */
  get score(): number {
    return this.aantal ? this.juist / this.aantal : 0;
  }

  get hints(): number {
    return this.hulp;
  }

  volgende(): Opgave {
    const opgave = maakLeervraag(this.stap, this.toonladder, this.vorige, this.rng);
    this.vorige = opgave.setje;
    this.gestart++;
    return opgave;
  }

  registreer(resultaat: SetjeResultaat, _herbeluisterd: number, hints = 0): void {
    this.juist += resultaat.aantalJuist;
    this.aantal += resultaat.noten.length;
    this.hulp += hints;
  }
}
