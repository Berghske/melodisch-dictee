import { describe, expect, it } from 'vitest';
import { controleer } from '../muziek/controle';
import { STANDAARD_INSTELLINGEN } from '../muziek/instellingen';
import { Reeks, type ReeksSamenvatting } from '../muziek/reeks';
import { intervalOverzicht } from '../muziek/statistiek';
import { MAX_REEKSEN, Opslag, maakGeldig, type Bewaarplaats } from './opslag';

function geheugen(): Bewaarplaats & { inhoud: Map<string, string> } {
  const inhoud = new Map<string, string>();
  return {
    inhoud,
    getItem: (s) => inhoud.get(s) ?? null,
    setItem: (s, w) => void inhoud.set(s, w),
    removeItem: (s) => void inhoud.delete(s),
  };
}

const reeks = (intervallen: ReeksSamenvatting['intervallen'] = {}): ReeksSamenvatting => ({
  datum: '2026-12-24T10:00:00.000Z',
  toonladder: 'do-groot',
  niveau: 1,
  tempo: 60,
  aantalSetjes: 10,
  juisteNoten: 30,
  totaalNoten: 40,
  volledigJuist: 5,
  herbeluisterd: 3,
  intervallen,
});

describe('instellingen', () => {
  it('geeft de standaard als er niets bewaard is', () => {
    expect(new Opslag(geheugen()).laadInstellingen()).toEqual(STANDAARD_INSTELLINGEN);
  });

  it('bewaart en leest terug', () => {
    const opslag = new Opslag(geheugen());
    const eigen = { toonladder: 'gemengd', niveau: 2, tempo: 84, vooraf: 'drieklank', aantalSetjes: 20, instrument: 'viool', directeFeedback: true, nootHoren: true } as const;
    opslag.bewaarInstellingen(eigen);
    expect(opslag.laadInstellingen()).toEqual(eigen);
  });

  it('herstelt ongeldige waarden', () => {
    const geldig = maakGeldig({ toonladder: 'x', niveau: 7, tempo: 500, vooraf: 'ja', aantalSetjes: 0, instrument: 'kazoo' });
    expect(geldig).toEqual({ ...STANDAARD_INSTELLINGEN, tempo: 100, aantalSetjes: 1 });
  });

  it('overleeft beschadigde opslag', () => {
    const plaats = geheugen();
    plaats.inhoud.set('melodisch-dictee.instellingen', '{kapot');
    expect(new Opslag(plaats).laadInstellingen()).toEqual(STANDAARD_INSTELLINGEN);
  });
});

describe('historiek', () => {
  it('voegt reeksen toe en wist ze', () => {
    const opslag = new Opslag(geheugen());
    opslag.voegReeksToe(reeks());
    opslag.voegReeksToe(reeks());
    expect(opslag.laadHistoriek()).toHaveLength(2);
    opslag.wisHistoriek();
    expect(opslag.laadHistoriek()).toEqual([]);
  });

  it('houdt hoogstens het maximum bij', () => {
    const opslag = new Opslag(geheugen());
    for (let i = 0; i < MAX_REEKSEN + 5; i++) opslag.voegReeksToe(reeks());
    expect(opslag.laadHistoriek()).toHaveLength(MAX_REEKSEN);
  });
});

describe('intervalOverzicht', () => {
  it('telt samen en zet het vaakst foute interval eerst', () => {
    const overzicht = intervalOverzicht([
      reeks({ 'secunde omhoog': { pogingen: 10, fout: 1 }, 'kwint omhoog': { pogingen: 2, fout: 1 } }),
      reeks({ 'secunde omhoog': { pogingen: 10, fout: 1 }, 'kwint omhoog': { pogingen: 2, fout: 2 } }),
    ]);
    expect(overzicht[0]).toMatchObject({ interval: 'kwint omhoog', pogingen: 4, fout: 3, foutgraad: 0.75 });
    expect(overzicht[1]).toMatchObject({ interval: 'secunde omhoog', pogingen: 20, fout: 2 });
  });
});

describe('Reeks', () => {
  it('telt score en intervallen over de hele reeks', () => {
    const r = new Reeks({ ...STANDAARD_INSTELLINGEN, aantalSetjes: 3, niveau: 2, toonladder: 'gemengd' });
    for (let i = 0; i < 3; i++) {
      const { setje } = r.volgende();
      expect(r.nummer).toBe(i + 1);
      // Eerste setje helemaal juist, daarna telkens de laatste noot fout.
      const antwoord: (number | null)[] = setje.noten.slice(1);
      if (i > 0) antwoord[3] = null;
      r.registreer(controleer(setje, antwoord), 1);
    }
    expect(r.isLaatste).toBe(true);
    const s = r.samenvatting();
    expect(s).toMatchObject({
      aantalSetjes: 3,
      juisteNoten: 10,
      totaalNoten: 12,
      volledigJuist: 1,
      herbeluisterd: 3,
    });
    const pogingen = Object.values(s.intervallen).reduce((som, t) => som + t.pogingen, 0);
    const fout = Object.values(s.intervallen).reduce((som, t) => som + t.fout, 0);
    expect(pogingen).toBe(12);
    expect(fout).toBe(2);
  });
});
