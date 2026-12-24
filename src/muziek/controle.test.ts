import { describe, expect, it } from 'vitest';
import { controleer, intervalNaam } from './controle';
import type { Setje } from './generator';

// do groot: do(0) mi(2) re(1) do(0) sol(4)
const setje: Setje = { toonladderId: 'do-groot', noten: [0, 2, 1, 0, 4] };

describe('controleer', () => {
  it('alles juist', () => {
    const r = controleer(setje, [2, 1, 0, 4]);
    expect(r.aantalJuist).toBe(4);
    expect(r.volledigJuist).toBe(true);
    expect(r.noten.map((n) => n.juist)).toEqual([true, true, true, true]);
  });

  it('toont per noot juist of fout', () => {
    const r = controleer(setje, [2, 3, 0, 2]);
    expect(r.noten.map((n) => n.juist)).toEqual([true, false, true, false]);
    expect(r.aantalJuist).toBe(2);
    expect(r.volledigJuist).toBe(false);
  });

  it('een niet ingevulde noot telt als fout', () => {
    const r = controleer(setje, [2, null, 0]);
    expect(r.noten.map((n) => n.juist)).toEqual([true, false, true, false]);
    expect(r.noten[3]!.antwoord).toBeNull();
  });

  it('geeft per noot het interval van de oplossing', () => {
    const r = controleer(setje, [2, 1, 0, 4]);
    expect(r.noten.map((n) => n.interval)).toEqual([
      'terts omhoog',
      'secunde omlaag',
      'secunde omlaag',
      'kwint omhoog',
    ]);
  });
});

describe('intervalNaam', () => {
  it('benoemt kwart en richting', () => {
    expect(intervalNaam(7, 4)).toBe('kwart omlaag');
    expect(intervalNaam(4, 7)).toBe('kwart omhoog');
  });
});
