import { describe, expect, it } from 'vitest';
import { controleer } from './controle';
import { isGeldigeStap } from './generator';
import {
  LEERSTAPPEN,
  Leerreeks,
  VRAGEN_PER_STAP,
  huidigNiveau,
  isOpen,
  rang,
  maakLeervraag,
  maakVoortgangGeldig,
  stapUitleg,
  werkVoortgangBij,
  type Leerstap,
} from './leerpad';
import { Reeks } from './reeks';
import { STANDAARD_INSTELLINGEN } from './instellingen';
import { intervalGewichten } from './statistiek';
import { TOONLADDERS } from './toonladders';

/** Eenvoudige herhaalbare toevalsgenerator. */
function zaad(start: number): () => number {
  let s = start;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const stap = (id: string): Leerstap => LEERSTAPPEN.find((s) => s.id === id)!;

describe('leerstappen', () => {
  it('hebben unieke ids en een uitleg voor elke toonladder', () => {
    expect(new Set(LEERSTAPPEN.map((s) => s.id)).size).toBe(LEERSTAPPEN.length);
    for (const toonladder of TOONLADDERS) {
      for (const s of LEERSTAPPEN) expect(stapUitleg(s, toonladder).length).toBeGreaterThan(10);
    }
  });
});

describe.each(TOONLADDERS)('leervragen in $naam', (toonladder) => {
  const vragen = (id: string, aantal = 200) => {
    const rng = zaad(7);
    let vorige = null;
    const lijst = [];
    for (let i = 0; i < aantal; i++) {
      const opgave = maakLeervraag(stap(id), toonladder, vorige, rng);
      vorige = opgave.setje;
      lijst.push(opgave);
    }
    return lijst;
  };

  it('richting: twee geldige noten en het juiste antwoord', () => {
    for (const { setje, vraag } of vragen('richting')) {
      const [van, naar] = setje.noten as [number, number];
      expect(setje.noten).toHaveLength(2);
      expect(isGeldigeStap(toonladder, van, naar, 2)).toBe(true);
      expect(vraag!.juist).toBe(naar > van ? 'omhoog' : 'omlaag');
    }
  });

  it('stap of sprong: het antwoord klopt met de afstand', () => {
    const lijst = vragen('stapsprong');
    for (const { setje, vraag } of lijst) {
      const [van, naar] = setje.noten as [number, number];
      expect(isGeldigeStap(toonladder, van, naar, 2)).toBe(true);
      expect(vraag!.juist).toBe(Math.abs(naar - van) === 1 ? 'stap' : 'sprong');
    }
    expect(new Set(lijst.map((o) => o.vraag!.juist)).size).toBe(2);
  });

  it('welke noot: start op de grondnoot, noot uit de keuzes', () => {
    for (const id of ['trap-3', 'trap-5', 'trap-drieklank', 'trap-alle']) {
      const lijst = vragen(id);
      for (const { setje, keuzes } of lijst) {
        expect(setje.noten[0]).toBe(toonladder.grondnoot);
        expect(keuzes).toEqual(stap(id).pool);
        expect(keuzes).toContain(setje.noten[1]);
      }
      // Elke noot uit de keuzes komt voor.
      expect(new Set(lijst.map((o) => o.setje.noten[1])).size).toBe(stap(id).pool!.length);
    }
  });

  it('melodie: juiste lengte, geldige stappen, nooit twee keer hetzelfde na elkaar', () => {
    for (const s of LEERSTAPPEN.filter((x) => x.soort === 'melodie')) {
      const lijst = vragen(s.id);
      lijst.forEach(({ setje }, i) => {
        expect(setje.noten).toHaveLength(s.teRaden! + 1);
        for (let n = 1; n < setje.noten.length; n++) {
          expect(isGeldigeStap(toonladder, setje.noten[n - 1]!, setje.noten[n]!, s.niveau!)).toBe(true);
        }
        if (i > 0) expect(setje.noten).not.toEqual(lijst[i - 1]!.setje.noten);
      });
      const metSprong = lijst.filter(({ setje }) =>
        setje.noten.some((n, i) => i > 0 && Math.abs(n - setje.noten[i - 1]!) > 1),
      ).length;
      if (s.niveau === 1) expect(metSprong).toBe(0);
      else expect(metSprong).toBeGreaterThan(lijst.length * 0.9);
    }
  });
});

describe('voortgang', () => {
  it('opent de volgende stap pas vanaf 80 %', () => {
    let v = {};
    expect(isOpen(v, 0)).toBe(true);
    expect(isOpen(v, 1)).toBe(false);
    v = werkVoortgangBij(v, 'richting', 0.75);
    expect(isOpen(v, 1)).toBe(false);
    v = werkVoortgangBij(v, 'richting', 0.875);
    expect(isOpen(v, 1)).toBe(true);
    expect(isOpen(v, 2)).toBe(false);
  });

  it('geeft het niveau en de rang', () => {
    expect(huidigNiveau({})).toEqual({ niveau: 1, voltooid: false });
    let v = werkVoortgangBij({}, 'richting', 1);
    v = werkVoortgangBij(v, 'trap-3', 1);
    // Stap 2 is nog niet geslaagd, ook al is stap 3 dat wel.
    expect(huidigNiveau(v).niveau).toBe(2);
    for (const s of LEERSTAPPEN) v = werkVoortgangBij(v, s.id, 0.8);
    expect(huidigNiveau(v)).toEqual({ niveau: 12, voltooid: true });
    expect(rang(1).naam).toBe('Leerling I');
    expect(rang(5).naam).toBe('Gezel II');
    expect(rang(12)).toEqual({ rang: 3, trede: 3, naam: 'Virtuoos III' });
  });

  it('houdt de beste score en telt de pogingen', () => {
    let v = werkVoortgangBij({}, 'richting', 1);
    v = werkVoortgangBij(v, 'richting', 0.5);
    expect(v.richting).toEqual({ beste: 1, pogingen: 2 });
  });

  it('negeert ongeldige bewaarde gegevens', () => {
    expect(maakVoortgangGeldig(null)).toEqual({});
    expect(maakVoortgangGeldig({ richting: { beste: 7, pogingen: 2 }, onbekend: { beste: 1 }, 'trap-3': 'x' })).toEqual({
      richting: { beste: 1, pogingen: 2 },
    });
  });
});

describe('Leerreeks', () => {
  it('telt acht vragen en berekent de score', () => {
    const reeks = new Leerreeks(stap('mel-2-stap'), TOONLADDERS[0]!, zaad(3));
    for (let i = 0; i < VRAGEN_PER_STAP; i++) {
      const { setje } = reeks.volgende();
      expect(reeks.nummer).toBe(i + 1);
      // De eerste noot juist, de tweede niet ingevuld.
      reeks.registreer(controleer(setje, [setje.noten[1]!, null]), 0, 1);
    }
    expect(reeks.isLaatste).toBe(true);
    expect(reeks.score).toBe(0.5);
    expect(reeks.hints).toBe(VRAGEN_PER_STAP);
  });
});

describe('zwakke intervallen', () => {
  const reeks = (intervallen: Record<string, { pogingen: number; fout: number }>) => ({
    datum: '2026-01-01T00:00:00.000Z',
    toonladder: 'do-groot',
    niveau: 2,
    tempo: 60,
    aantalSetjes: 1,
    juisteNoten: 0,
    totaalNoten: 0,
    volledigJuist: 0,
    herbeluisterd: 0,
    intervallen,
  });

  it('neemt enkel intervallen met genoeg pogingen en minstens één fout', () => {
    const gewichten = intervalGewichten([
      reeks({
        'kwint omhoog': { pogingen: 10, fout: 5 },
        'terts omhoog': { pogingen: 3, fout: 3 },
        'secunde omhoog': { pogingen: 20, fout: 0 },
      }),
    ]);
    expect(gewichten).toEqual({ 'kwint omhoog': 0.5 });
  });

  it('laat een zwak interval vaker voorkomen', () => {
    const tel = (gewichten: Record<string, number>) => {
      const r = new Reeks({ ...STANDAARD_INSTELLINGEN, niveau: 2, aantalSetjes: 400 }, zaad(11), gewichten);
      let aantal = 0;
      for (let i = 0; i < 400; i++) {
        const { setje } = r.volgende();
        for (let n = 1; n < setje.noten.length; n++) {
          if (setje.noten[n]! - setje.noten[n - 1]! === 4) aantal++;
        }
      }
      return aantal;
    };
    expect(tel({ 'kwint omhoog': 1 })).toBeGreaterThan(tel({}) * 1.3);
  });
});
