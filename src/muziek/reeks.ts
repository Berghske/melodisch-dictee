import type { SetjeResultaat } from './controle';
import { genereerSetje, type Rng, type Setje } from './generator';
import type { Instellingen } from './instellingen';
import { TOONLADDERS, zoekToonladder, type Toonladder } from './toonladders';

export interface Opgave {
  toonladder: Toonladder;
  setje: Setje;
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
  intervallen: Record<string, IntervalTelling>;
}

/** Eén oefenreeks: levert de setjes en houdt de score bij. */
export class Reeks {
  private vorige: Setje | null = null;
  private gestart = 0;
  private afgewerkt = 0;
  private juisteNoten = 0;
  private totaalNoten = 0;
  private volledigJuist = 0;
  private herbeluisterd = 0;
  private intervallen: Record<string, IntervalTelling> = {};

  constructor(
    readonly instellingen: Instellingen,
    private readonly rng: Rng = Math.random,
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

  volgende(): Opgave {
    const keuze = this.instellingen.toonladder;
    const toonladder =
      keuze === 'gemengd'
        ? TOONLADDERS[Math.floor(this.rng() * TOONLADDERS.length)]!
        : zoekToonladder(keuze);
    const setje = genereerSetje(toonladder, {
      niveau: this.instellingen.niveau,
      vorige: this.vorige,
      rng: this.rng,
    });
    this.vorige = setje;
    this.gestart++;
    return { toonladder, setje };
  }

  registreer(resultaat: SetjeResultaat, herbeluisterd: number): void {
    this.afgewerkt++;
    this.juisteNoten += resultaat.aantalJuist;
    this.totaalNoten += resultaat.noten.length;
    if (resultaat.volledigJuist) this.volledigJuist++;
    this.herbeluisterd += herbeluisterd;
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
      intervallen: this.intervallen,
    };
  }
}
