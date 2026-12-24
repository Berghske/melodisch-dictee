import type { Niveau } from './generator';

/** Wat er vóór elk setje gespeeld wordt om de toonaard in het oor te zetten. */
export type Vooraf = 'uit' | 'toonladder' | 'drieklank';

export interface Instellingen {
  /** Id van een toonladder, of 'gemengd' voor een willekeurige keuze per setje. */
  toonladder: string;
  niveau: Niveau;
  /** Slagen per minuut. */
  tempo: number;
  vooraf: Vooraf;
  aantalSetjes: number;
  /** Id van het instrument waarmee gespeeld wordt. */
  instrument: string;
  /** Na elke ingevulde noot meteen tonen of ze juist is. */
  directeFeedback: boolean;
  /** De gekozen noot laten horen bij het invullen. */
  nootHoren: boolean;
}

export const TEMPO_MIN = 40;
export const TEMPO_MAX = 100;

export const STANDAARD_INSTELLINGEN: Instellingen = {
  toonladder: 'do-groot',
  niveau: 1,
  tempo: 60,
  vooraf: 'uit',
  aantalSetjes: 10,
  instrument: 'vleugel',
  directeFeedback: false,
  nootHoren: false,
};
