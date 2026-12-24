import { intervalNaam, type SetjeResultaat } from './controle';
import { genereerSetje, type Rng, type Setje } from './generator';
import type { Instellingen } from './instellingen';
import { TOONLADDERS, zoekToonladder, type Toonladder } from './toonladders';

/** Vraag met vaste antwoordknoppen in plaats van nootknoppen (leerpad). */
export interface Keuzevraag {
  opties: { id: string; tekst: string }[];
  /** Id van de juiste optie. */
  juist: string;
}

export interface Opgave {
  toonladder: Toonladder;
  setje: Setje;
  /** Enkel deze noten als knop tonen (indexen); standaard alle noten. */
  keuzes?: number[];
  vraag?: Keuzevraag;
}

/** Wat het oefenscherm nodig heeft: opgaven krijgen en resultaten teruggeven. */
export interface OefenBron {
  /** Volgnummer van de huidige opgave, vanaf 1. */
  readonly nummer: number;
  readonly totaal: number;
  readonly isLaatste: boolean;
  readonly tussenstand: { juisteNoten: number; totaalNoten: number };
  volgende(): Opgave;
  registreer(resultaat: SetjeResultaat, herbeluisterd: number, hints?: number): void;
}

export interface IntervalTelling {
  /** Hoe vaak dit interval voorkwam. */
  pogingen: number;
  /** Hoe vaak de noot na dit interval fout was. */
  fout: number;
}

export interface ReeksSamenvatting {
  /** Tijdstip van afronden, ISO-formaat. */
  datum: string;
  toonladder: string;
  niveau: number;
  tempo: number;
  aantalSetjes: number;
  juisteNoten: number;
  totaalNoten: number;
  volledigJuist: number;
  herbeluisterd: number;
  /** Aantal gebruikte hints; ontbreekt in oudere reeksen. */
  hints?: number;
  intervallen: Record<string, IntervalTelling>;
}

/** Aantal kandidaat-setjes waaruit gekozen wordt als er zwakke intervallen zijn. */
const KANDIDATEN = 4;

/** Eén oefenreeks: levert de setjes en houdt de score bij. */
export class Reeks implements OefenBron {
  private vorige: Setje | null = null;
  private gestart = 0;
  private afgewerkt = 0;
  private juisteNoten = 0;
  private totaalNoten = 0;
  private volledigJuist = 0;
  private herbeluisterd = 0;
  private hints = 0;
  private intervallen: Record<string, IntervalTelling> = {};

  /**
   * `gewichten`: foutgraad per interval (0 tot 1). Setjes met intervallen die
   * vaak fout gaan, komen dan vaker voor.
   */
  constructor(
    readonly instellingen: Instellingen,
    private readonly rng: Rng = Math.random,
    private readonly gewichten: Record<string, number> = {},
  ) {}

  /** Volgnummer van het huidige setje, vanaf 1. */
  get nummer(): number {
    return this.gestart;
  }

  get totaal(): number {
    return this.instellingen.aantalSetjes;
  }

  /** Is het huidige setje het laatste van de reeks? */
  get isLaatste(): boolean {
    return this.gestart >= this.totaal;
  }

  get tussenstand(): { juisteNoten: number; totaalNoten: number } {
    return { juisteNoten: this.juisteNoten, totaalNoten: this.totaalNoten };
  }

  private gewicht(setje: Setje): number {
    let som = 0;
    for (let i = 1; i < setje.noten.length; i++) {
      som += this.gewichten[intervalNaam(setje.noten[i - 1]!, setje.noten[i]!)] ?? 0;
    }
    return som;
  }

  private maakSetje(toonladder: Toonladder): Setje {
    const maak = () =>
      genereerSetje(toonladder, {
        niveau: this.instellingen.niveau,
        vorige: this.vorige,
        rng: this.rng,
      });
    if (!Object.keys(this.gewichten).length) return maak();
    // Kies uit enkele kandidaten, met meer kans voor de zwakke intervallen.
    const kandidaten = Array.from({ length: KANDIDATEN }, maak);
    const kansen = kandidaten.map((k) => 0.15 + this.gewicht(k));
    let punt = this.rng() * kansen.reduce((a, b) => a + b, 0);
    for (let i = 0; i < kandidaten.length; i++) {
      punt -= kansen[i]!;
      if (punt < 0) return kandidaten[i]!;
    }
    return kandidaten[kandidaten.length - 1]!;
  }

  volgende(): Opgave {
    const keuze = this.instellingen.toonladder;
    const toonladder =
      keuze === 'gemengd'
        ? TOONLADDERS[Math.floor(this.rng() * TOONLADDERS.length)]!
        : zoekToonladder(keuze);
    const setje = this.maakSetje(toonladder);
    this.vorige = setje;
    this.gestart++;
    return { toonladder, setje };
  }

  registreer(resultaat: SetjeResultaat, herbeluisterd: number, hints = 0): void {
    this.afgewerkt++;
    this.juisteNoten += resultaat.aantalJuist;
    this.totaalNoten += resultaat.noten.length;
    if (resultaat.volledigJuist) this.volledigJuist++;
    this.herbeluisterd += herbeluisterd;
    this.hints += hints;
    for (const noot of resultaat.noten) {
      const telling = (this.intervallen[noot.interval] ??= { pogingen: 0, fout: 0 });
      telling.pogingen++;
      if (!noot.juist) telling.fout++;
    }
  }

  samenvatting(): ReeksSamenvatting {
    return {
      datum: new Date().toISOString(),
      toonladder: this.instellingen.toonladder,
      niveau: this.instellingen.niveau,
      tempo: this.instellingen.tempo,
      aantalSetjes: this.afgewerkt,
      juisteNoten: this.juisteNoten,
      totaalNoten: this.totaalNoten,
      volledigJuist: this.volledigJuist,
      herbeluisterd: this.herbeluisterd,
      hints: this.hints,
      intervallen: this.intervallen,
    };
  }
}
