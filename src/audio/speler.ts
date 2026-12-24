import type { Gebeurtenis } from '../muziek/afspeelplan';
import type { Klank } from './klank';

export interface Afspeelbeurt {
  /** Wordt true als de reeks volledig gespeeld is, false als ze gestopt werd. */
  klaar: Promise<boolean>;
  stop(): void;
}

export interface AfspeelOpties {
  /** Slagen per minuut. */
  tempo: number;
  /** Wordt opgeroepen op het moment dat een noot begint te klinken. */
  bijNoot?: (gebeurtenis: Gebeurtenis) => void;
  /** Wordt opgeroepen wanneer een noot eindigt. */
  bijEindeNoot?: (gebeurtenis: Gebeurtenis) => void;
}

/** Kleine voorsprong zodat de eerste noot zeker op tijd ingepland is. */
const AANLOOP = 0.08;

/** Plant een reeks noten in op de audioklok en meldt wanneer elke noot klinkt. */
export function speelReeks(
  klank: Klank,
  gebeurtenissen: Gebeurtenis[],
  opties: AfspeelOpties,
): Afspeelbeurt {
  const tel = 60 / opties.tempo;
  const start = klank.nu + AANLOOP;
  const timers: number[] = [];
  let gestopt = false;
  let meld: (volledig: boolean) => void = () => {};
  const klaar = new Promise<boolean>((resolve) => (meld = resolve));

  const straks = (seconden: number, actie: () => void) => {
    timers.push(window.setTimeout(actie, Math.max(0, (start + seconden - klank.nu) * 1000)));
  };

  let einde = 0;
  for (const g of gebeurtenissen) {
    klank.speelNoot(g.midi, start + g.tel * tel, g.duur * tel);
    straks(g.tel * tel, () => opties.bijNoot?.(g));
    straks((g.tel + g.duur) * tel, () => opties.bijEindeNoot?.(g));
    einde = Math.max(einde, (g.tel + g.duur) * tel);
  }
  straks(einde + 0.05, () => meld(true));

  return {
    klaar,
    stop() {
      if (gestopt) return;
      gestopt = true;
      timers.forEach((t) => window.clearTimeout(t));
      klank.stopAlles();
      meld(false);
    },
  };
}
