// Configuratie van de toonladders. Een nieuwe toonladder toevoegen = een
// extra item in TOONLADDERS; generator, controle en interface lezen alleen
// deze gegevens.

export type Voorteken = 'kruis' | 'mol';

export interface Noot {
  /** MIDI-nummer (do4 = 60), bepaalt de klank. */
  midi: number;
  /** Notennaam zonder octaaf: do, re, mi, fa, sol, la, si. */
  naam: string;
  /** Naam op de knop en in tekst, bv. "do" en "hoge do". */
  label: string;
  /** Plaats op de notenbalk in diatonische stappen vanaf do4 (do4 = 0, la3 = -2). */
  balkpositie: number;
  /** Voorteken voor latere toonladders (sol groot, fa groot, ...). */
  voorteken?: Voorteken;
}

export interface Toonladder {
  id: string;
  /** Naam voor de interface, bv. "do groot". */
  naam: string;
  /** Alle noten van het bereik, oplopend van laag naar hoog. */
  noten: Noot[];
  /** Indexen in `noten` die tot de tonicadrieklank behoren. */
  drieklank: number[];
  /** Index in `noten` van de standaard startnoot (de grondnoot). */
  grondnoot: number;
  /** Voortekening bij de sleutel: soort en plaats(en) op de notenbalk. */
  voortekening?: { soort: Voorteken; posities: number[] };
}

export const DO_GROOT: Toonladder = {
  id: 'do-groot',
  naam: 'do groot',
  noten: [
    { midi: 60, naam: 'do', label: 'do', balkpositie: 0 },
    { midi: 62, naam: 're', label: 're', balkpositie: 1 },
    { midi: 64, naam: 'mi', label: 'mi', balkpositie: 2 },
    { midi: 65, naam: 'fa', label: 'fa', balkpositie: 3 },
    { midi: 67, naam: 'sol', label: 'sol', balkpositie: 4 },
    { midi: 69, naam: 'la', label: 'la', balkpositie: 5 },
    { midi: 71, naam: 'si', label: 'si', balkpositie: 6 },
    { midi: 72, naam: 'do', label: 'hoge do', balkpositie: 7 },
  ],
  drieklank: [0, 2, 4, 7],
  grondnoot: 0,
};

export const LA_KLEIN: Toonladder = {
  id: 'la-klein',
  naam: 'la klein',
  noten: [
    { midi: 57, naam: 'la', label: 'la', balkpositie: -2 },
    { midi: 59, naam: 'si', label: 'si', balkpositie: -1 },
    { midi: 60, naam: 'do', label: 'do', balkpositie: 0 },
    { midi: 62, naam: 're', label: 're', balkpositie: 1 },
    { midi: 64, naam: 'mi', label: 'mi', balkpositie: 2 },
    { midi: 65, naam: 'fa', label: 'fa', balkpositie: 3 },
    { midi: 67, naam: 'sol', label: 'sol', balkpositie: 4 },
    { midi: 69, naam: 'la', label: 'hoge la', balkpositie: 5 },
  ],
  drieklank: [0, 2, 4, 7],
  grondnoot: 0,
};

/** Fa groot: één mol (si mol), van fa4 tot fa5. */
export const FA_GROOT: Toonladder = {
  id: 'fa-groot',
  naam: 'fa groot',
  noten: [
    { midi: 65, naam: 'fa', label: 'fa', balkpositie: 3 },
    { midi: 67, naam: 'sol', label: 'sol', balkpositie: 4 },
    { midi: 69, naam: 'la', label: 'la', balkpositie: 5 },
    { midi: 70, naam: 'si', label: 'si♭', balkpositie: 6, voorteken: 'mol' },
    { midi: 72, naam: 'do', label: 'do', balkpositie: 7 },
    { midi: 74, naam: 're', label: 're', balkpositie: 8 },
    { midi: 76, naam: 'mi', label: 'mi', balkpositie: 9 },
    { midi: 77, naam: 'fa', label: 'hoge fa', balkpositie: 10 },
  ],
  drieklank: [0, 2, 4, 7],
  grondnoot: 0,
  voortekening: { soort: 'mol', posities: [6] },
};

/** Sol groot: één kruis (fa kruis), van sol4 tot sol5. */
export const SOL_GROOT: Toonladder = {
  id: 'sol-groot',
  naam: 'sol groot',
  noten: [
    { midi: 67, naam: 'sol', label: 'sol', balkpositie: 4 },
    { midi: 69, naam: 'la', label: 'la', balkpositie: 5 },
    { midi: 71, naam: 'si', label: 'si', balkpositie: 6 },
    { midi: 72, naam: 'do', label: 'do', balkpositie: 7 },
    { midi: 74, naam: 're', label: 're', balkpositie: 8 },
    { midi: 76, naam: 'mi', label: 'mi', balkpositie: 9 },
    { midi: 78, naam: 'fa', label: 'fa♯', balkpositie: 10, voorteken: 'kruis' },
    { midi: 79, naam: 'sol', label: 'hoge sol', balkpositie: 11 },
  ],
  drieklank: [0, 2, 4, 7],
  grondnoot: 0,
  voortekening: { soort: 'kruis', posities: [10] },
};

export const TOONLADDERS: Toonladder[] = [DO_GROOT, SOL_GROOT, FA_GROOT, LA_KLEIN];

export function zoekToonladder(id: string): Toonladder {
  const gevonden = TOONLADDERS.find((t) => t.id === id);
  if (!gevonden) throw new Error(`Onbekende toonladder: ${id}`);
  return gevonden;
}
