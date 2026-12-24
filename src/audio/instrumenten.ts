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
const MIDI_JS_SOUNDFONTS = 'https://github.com/gleitz/midi-js-soundfonts';
const VSCO =
  'Versilian Studios Chamber Orchestra 2 Community Edition, via de verzameling tonejs-instruments van N. Brosowsky';
const FLUID =
  'Fluid R3 GM-soundfont van Frank Wen, via de verzameling midi-js-soundfonts van B. Gleitzman';

/**
 * Eén sample per kleine terts, van fa#3 tot fa#5: genoeg voor sol3 tot sol5.
 * De bestandsnamen gebruiken kruisen (Fs, Ds) of mollen (Gb, Eb), naargelang de bron.
 */
const kleineTertsen = (schrijfwijze: 'kruis' | 'mol') => {
  const [fa, re] = schrijfwijze === 'kruis' ? ['Fs', 'Ds'] : ['Gb', 'Eb'];
  return [
    { midi: 54, bestand: `${fa}3` },
    { midi: 57, bestand: 'A3' },
    { midi: 60, bestand: 'C4' },
    { midi: 63, bestand: `${re}4` },
    { midi: 66, bestand: `${fa}4` },
    { midi: 69, bestand: 'A4' },
    { midi: 72, bestand: 'C5' },
    { midi: 75, bestand: `${re}5` },
    { midi: 78, bestand: `${fa}5` },
  ];
};

export const INSTRUMENTEN: Instrument[] = [
  {
    id: 'vleugel',
    naam: 'vleugel',
    groep: 'piano',
    map: 'vleugel',
    samples: kleineTertsen('kruis'),
    bron: 'Salamander Grand Piano (Yamaha C5) van Alexander Holm, via Tonejs/audio',
    licentie: CC_BY_3,
    bronUrl: 'https://github.com/Tonejs/audio',
  },
  {
    id: 'buffetpiano',
    naam: 'buffetpiano',
    groep: 'piano',
    map: 'buffetpiano',
    samples: kleineTertsen('kruis'),
    bron: VSCO,
    licentie: CC_BY_3,
    bronUrl: TONEJS_INSTRUMENTS,
  },
  {
    id: 'epiano',
    naam: 'elektrische piano',
    groep: 'piano',
    map: 'epiano',
    samples: kleineTertsen('mol'),
    bron: FLUID,
    licentie: CC_BY_3,
    bronUrl: MIDI_JS_SOUNDFONTS,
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
      { midi: 79, bestand: 'G5' },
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
    samples: kleineTertsen('kruis'),
    bron: VSCO,
    licentie: CC_BY_3,
    bronUrl: TONEJS_INSTRUMENTS,
  },
  {
    id: 'gitaar',
    naam: 'gitaar',
    groep: 'ander',
    map: 'gitaar',
    samples: kleineTertsen('mol'),
    bron: FLUID,
    licentie: CC_BY_3,
    bronUrl: MIDI_JS_SOUNDFONTS,
  },
];

export const STANDAARD_INSTRUMENT = 'vleugel';

export function zoekInstrument(id: string): Instrument {
  return INSTRUMENTEN.find((i) => i.id === id) ?? INSTRUMENTEN[0]!;
}
