import { describe, expect, it } from 'vitest';
import { genereerSetje, type Niveau, type Rng, type Setje } from './generator';
import { TOONLADDERS, type Toonladder } from './toonladders';

/** Kleine herhaalbare willekeurgenerator, zodat de tests altijd hetzelfde doen. */
function mulberry32(zaad: number): Rng {
  let a = zaad;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AANTAL = 2000;
const NIVEAUS: Niveau[] = [1, 2];

function reeks(toonladder: Toonladder, niveau: Niveau, zaad = 1): Setje[] {
  const rng = mulberry32(zaad);
  const setjes: Setje[] = [];
  let vorige: Setje | null = null;
  for (let i = 0; i < AANTAL; i++) {
    vorige = genereerSetje(toonladder, { niveau, rng, vorige });
    setjes.push(vorige);
  }
  return setjes;
}

// De regels staan hier bewust los van de generatorcode uitgeschreven.
function isSecunde(van: number, naar: number): boolean {
  return Math.abs(naar - van) === 1;
}

function isDrieklanksprong(toonladder: Toonladder, van: number, naar: number): boolean {
  const afstand = Math.abs(naar - van);
  return (
    toonladder.drieklank.includes(van) &&
    toonladder.drieklank.includes(naar) &&
    afstand >= 2 &&
    afstand <= 4
  );
}

for (const toonladder of TOONLADDERS) {
  for (const niveau of NIVEAUS) {
    describe(`${toonladder.naam}, niveau ${niveau}`, () => {
      const setjes = reeks(toonladder, niveau);

      it('elk setje telt 5 noten', () => {
        for (const s of setjes) expect(s.noten).toHaveLength(5);
      });

      it('elk setje start op de grondnoot', () => {
        for (const s of setjes) expect(s.noten[0]).toBe(toonladder.grondnoot);
      });

      it('alle noten blijven binnen het bereik', () => {
        for (const s of setjes) {
          for (const n of s.noten) {
            expect(Number.isInteger(n)).toBe(true);
            expect(n).toBeGreaterThanOrEqual(0);
            expect(n).toBeLessThan(toonladder.noten.length);
          }
        }
      });

      it('geen herhaalde noten na elkaar', () => {
        for (const s of setjes) {
          for (let i = 1; i < s.noten.length; i++) {
            expect(s.noten[i]).not.toBe(s.noten[i - 1]);
          }
        }
      });

      it('elke stap is een secunde of een drieklanksprong', () => {
        for (const s of setjes) {
          for (let i = 1; i < s.noten.length; i++) {
            const van = s.noten[i - 1]!;
            const naar = s.noten[i]!;
            const geldig =
              isSecunde(van, naar) ||
              (niveau === 2 && isDrieklanksprong(toonladder, van, naar));
            expect(geldig, `${toonladder.naam}: ${s.noten.join('-')}`).toBe(true);
          }
        }
      });

      it('hetzelfde setje komt nooit twee keer na elkaar', () => {
        for (let i = 1; i < setjes.length; i++) {
          expect(setjes[i]!.noten).not.toEqual(setjes[i - 1]!.noten);
        }
      });

      it('er is voldoende afwisseling', () => {
        const verschillend = new Set(setjes.map((s) => s.noten.join('-')));
        expect(verschillend.size).toBeGreaterThan(niveau === 1 ? 4 : 20);
      });
    });
  }

  describe(`${toonladder.naam}, sprongen`, () => {
    const telSprongen = (setjes: Setje[]) =>
      setjes.filter((s) => s.noten.some((n, i) => i > 0 && Math.abs(n - s.noten[i - 1]!) > 1))
        .length;

    it('niveau 1 bevat geen sprongen', () => {
      expect(telSprongen(reeks(toonladder, 1))).toBe(0);
    });

    it('niveau 2 bevat terts, kwart en kwint', () => {
      const afstanden = new Set<number>();
      for (const s of reeks(toonladder, 2)) {
        for (let i = 1; i < s.noten.length; i++) {
          afstanden.add(Math.abs(s.noten[i]! - s.noten[i - 1]!));
        }
      }
      expect([...afstanden].sort()).toEqual([1, 2, 3, 4]);
    });
  });
}

describe('opties', () => {
  const toonladder = TOONLADDERS[0]!;

  it('een andere startnoot wordt gevolgd', () => {
    const s = genereerSetje(toonladder, { niveau: 2, startnoot: 4, rng: mulberry32(7) });
    expect(s.noten[0]).toBe(4);
  });

  it('een andere lengte wordt gevolgd', () => {
    const s = genereerSetje(toonladder, { niveau: 1, lengte: 8, rng: mulberry32(7) });
    expect(s.noten).toHaveLength(8);
  });

  it('werkt ook met Math.random', () => {
    const s = genereerSetje(toonladder, { niveau: 2 });
    expect(s.noten).toHaveLength(5);
    expect(s.toonladderId).toBe(toonladder.id);
  });
});
