// Bewaart instellingen en historiek lokaal op het toestel (localStorage).
// Geen account, geen server.
import { INSTRUMENTEN } from '../audio/instrumenten';
import {
  STANDAARD_INSTELLINGEN,
  TEMPO_MAX,
  TEMPO_MIN,
  type Instellingen,
  type Vooraf,
} from '../muziek/instellingen';
import { maakVoortgangGeldig, type Leervoortgang } from '../muziek/leerpad';
import type { ReeksSamenvatting } from '../muziek/reeks';
import { TOONLADDERS } from '../muziek/toonladders';

const SLEUTEL_INSTELLINGEN = 'melodisch-dictee.instellingen';
const SLEUTEL_HISTORIEK = 'melodisch-dictee.historiek';
const SLEUTEL_LEERPAD = 'melodisch-dictee.leerpad';

/** Aantal reeksen dat bewaard blijft; oudere vallen weg. */
export const MAX_REEKSEN = 200;

export const MIN_SETJES = 1;
export const MAX_SETJES = 50;

/** Het deel van localStorage dat gebruikt wordt; vervangbaar in tests. */
export interface Bewaarplaats {
  getItem(sleutel: string): string | null;
  setItem(sleutel: string, waarde: string): void;
  removeItem(sleutel: string): void;
}

const VOORAF: Vooraf[] = ['uit', 'toonladder', 'drieklank'];

const begrens = (waarde: unknown, min: number, max: number, standaard: number): number =>
  typeof waarde === 'number' && Number.isFinite(waarde)
    ? Math.min(max, Math.max(min, Math.round(waarde)))
    : standaard;

/** Vult ontbrekende of ongeldige waarden aan met de standaard. */
export function maakGeldig(ruw: unknown): Instellingen {
  const r = (ruw && typeof ruw === 'object' ? ruw : {}) as Record<string, unknown>;
  const s = STANDAARD_INSTELLINGEN;
  const ladders = [...TOONLADDERS.map((t) => t.id), 'gemengd'];
  return {
    toonladder: ladders.includes(r.toonladder as string) ? (r.toonladder as string) : s.toonladder,
    niveau: r.niveau === 2 ? 2 : r.niveau === 1 ? 1 : s.niveau,
    tempo: begrens(r.tempo, TEMPO_MIN, TEMPO_MAX, s.tempo),
    vooraf: VOORAF.includes(r.vooraf as Vooraf) ? (r.vooraf as Vooraf) : s.vooraf,
    aantalSetjes: begrens(r.aantalSetjes, MIN_SETJES, MAX_SETJES, s.aantalSetjes),
    instrument: INSTRUMENTEN.some((i) => i.id === r.instrument) ? (r.instrument as string) : s.instrument,
    directeFeedback: typeof r.directeFeedback === 'boolean' ? r.directeFeedback : s.directeFeedback,
    nootHoren: typeof r.nootHoren === 'boolean' ? r.nootHoren : s.nootHoren,
  };
}

export class Opslag {
  constructor(private readonly plaats: Bewaarplaats) {}

  private lees(sleutel: string): unknown {
    try {
      const tekst = this.plaats.getItem(sleutel);
      return tekst === null ? null : JSON.parse(tekst);
    } catch {
      return null;
    }
  }

  private schrijf(sleutel: string, waarde: unknown): void {
    try {
      this.plaats.setItem(sleutel, JSON.stringify(waarde));
    } catch {
      // Opslag vol of geblokkeerd: de app blijft werken, maar onthoudt niets.
    }
  }

  laadInstellingen(): Instellingen {
    return maakGeldig(this.lees(SLEUTEL_INSTELLINGEN));
  }

  bewaarInstellingen(instellingen: Instellingen): void {
    this.schrijf(SLEUTEL_INSTELLINGEN, instellingen);
  }

  /** Oudste reeks eerst. */
  laadHistoriek(): ReeksSamenvatting[] {
    const ruw = this.lees(SLEUTEL_HISTORIEK);
    return Array.isArray(ruw) ? (ruw as ReeksSamenvatting[]) : [];
  }

  voegReeksToe(reeks: ReeksSamenvatting): void {
    this.schrijf(SLEUTEL_HISTORIEK, [...this.laadHistoriek(), reeks].slice(-MAX_REEKSEN));
  }

  laadLeerpad(): Leervoortgang {
    return maakVoortgangGeldig(this.lees(SLEUTEL_LEERPAD));
  }

  bewaarLeerpad(voortgang: Leervoortgang): void {
    this.schrijf(SLEUTEL_LEERPAD, voortgang);
  }

  wisHistoriek(): void {
    try {
      this.plaats.removeItem(SLEUTEL_HISTORIEK);
    } catch {
      // Zie schrijf.
    }
  }
}
