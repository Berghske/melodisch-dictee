// De kiesbare klanken. Een instrument toevoegen = samples in
// public/samples/<map>/ zetten en hier een blok toevoegen.

export interface Instrument {
  id: string;
  /** Naam in de instellingen. */
  naam: string;
  groep: 'piano' | 'ander';
  /** Submap van public/samples. */
  map: string;
  /** Beschikbare samples; tussenliggende noten worden verstemd. */
  samples: { midi: number; bestand: string }[];
  /** Bronvermelding voor het Over-scherm. */
  bron: string;
  licentie: { naam: string; url: string };
  bronUrl: string;
}

const CC_BY_3 = { naam: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' };

const TONEJS_INSTRUMENTS = 'https://github.com/nbrosowsky/tonejs-instruments';
const VSCO =
  'Versilian Studios Chamber Orchestra 2 Community Edition, via de verzameling tonejs-instruments van N. Brosowsky';

/** Eén sample per kleine terts, van fa#3 tot re#5. */
const kleineTertsen = (kruis: string, mol = kruis) => [
  { midi: 54, bestand: mol === kruis ? 'Fs3' : 'Gb3' },
  { midi: 57, bestand: 'A3' },
  { midi: 60, bestand: 'C4' },
  { midi: 63, bestand: mol === kruis ? 'Ds4' : 'Eb4' },
  { midi: 66, bestand: mol === kruis ? 'Fs4' : 'Gb4' },
  { midi: 69, bestand: 'A4' },
  { midi: 72, bestand: 'C5' },
  { midi: 75, bestand: mol === kruis ? 'Ds5' : 'Eb5' },
];

export const INSTRUMENTEN: Instrument[] = [
  {
    id: 'vleugel',
    naam: 'vleugel',
    groep: 'piano',
    map: 'vleugel',
    samples: kleineTertsen('s'),
    bron: 'Salamander Grand Piano (Yamaha C5) van Alexander Holm, via Tonejs/audio',
    licentie: CC_BY_3,
    bronUrl: 'https://github.com/Tonejs/audio',
  },
  {
    id: 'buffetpiano',
    naam: 'buffetpiano',
    groep: 'piano',
    map: 'buffetpiano',
    samples: kleineTertsen('s'),
    bron: VSCO,
    licentie: CC_BY_3,
    bronUrl: TONEJS_INSTRUMENTS,
  },
  {
    id: 'epiano',
    naam: 'elektrische piano',
    groep: 'piano',
    map: 'epiano',
    samples: kleineTertsen('s', 'b'),
    bron: 'Fluid R3 GM-soundfont van Frank Wen, via de verzameling midi-js-soundfonts van B. Gleitzman',
    licentie: CC_BY_3,
    bronUrl: 'https://github.com/gleitz/midi-js-soundfonts',
  },
  {
    id: 'viool',
    naam: 'viool',
    groep: 'ander',
    map: 'viool',
    samples: [
      { midi: 55, bestand: 'G3' },
      { midi: 57, bestand: 'A3' },
      { midi: 60, bestand: 'C4' },
      { midi: 64, bestand: 'E4' },
      { midi: 67, bestand: 'G4' },
      { midi: 69, bestand: 'A4' },
      { midi: 72, bestand: 'C5' },
      { midi: 76, bestand: 'E5' },
    ],
    bron: VSCO,
    licentie: CC_BY_3,
    bronUrl: TONEJS_INSTRUMENTS,
  },
  {
    id: 'orgel',
    naam: 'orgel',
    groep: 'ander',
    map: 'orgel',
    samples: kleineTertsen('s'),
    bron: VSCO,
    licentie: CC_BY_3,
    bronUrl: TONEJS_INSTRUMENTS,
  },
  {
    id: 'gitaar',
    naam: 'gitaar',
    groep: 'ander',
    map: 'gitaar',
    samples: [
      { midi: 54, bestand: 'Fs3' },
      { midi: 57, bestand: 'A3' },
      { midi: 60, bestand: 'C4' },
      { midi: 63, bestand: 'Ds4' },
      { midi: 66, bestand: 'Fs4' },
      { midi: 69, bestand: 'A4' },
      { midi: 72, bestand: 'C5' },
      { midi: 74, bestand: 'D5' },
    ],
    bron:
      'University of Iowa Musical Instrument Samples (akoestische gitaar), via de verzameling tonejs-instruments van N. Brosowsky',
    licentie: CC_BY_3,
    bronUrl: TONEJS_INSTRUMENTS,
  },
];

export const STANDAARD_INSTRUMENT = 'vleugel';

export function zoekInstrument(id: string): Instrument {
  return INSTRUMENTEN.find((i) => i.id === id) ?? INSTRUMENTEN[0]!;
}
