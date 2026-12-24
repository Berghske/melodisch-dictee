import type { Klank } from '../audio/klank';
import { speelReeks, type Afspeelbeurt } from '../audio/speler';
import { planSetje, planToonladder, planVooraf, type Gebeurtenis } from '../muziek/afspeelplan';
import { controleer, type SetjeResultaat } from '../muziek/controle';
import type { Instellingen } from '../muziek/instellingen';
import { Reeks, type Opgave, type ReeksSamenvatting } from '../muziek/reeks';
import { tekenNotenbalk, type BalkSlot } from './notenbalk';
import { instrumentSelect } from './schermen';

export interface OefenschermOpties {
  klank: Klank;
  instellingen: Instellingen;
  /** De reeks is volledig afgewerkt. */
  bijEinde: (samenvatting: ReeksSamenvatting) => void;
  /** De reeks werd voortijdig gestopt. */
  bijStoppen: () => void;
  /** Een andere klank is gekozen; de belofte is klaar zodra ze geladen is. */
  bijInstrument: (id: string) => Promise<void>;
}

export function toonOefenscherm(wortel: HTMLElement, opties: OefenschermOpties): void {
  const { klank, instellingen } = opties;
  const reeks = new Reeks(instellingen);

  let opgave: Opgave = reeks.volgende();
  let antwoord: (number | null)[] = [];
  let cursor: number | null = 0;
  let resultaat: SetjeResultaat | null = null;
  let herbeluisterd = 0;
  let klinkt: number | null = null;
  let status = '';
  let beurt: Afspeelbeurt | null = null;

  wortel.innerHTML = `
    <div class="scherm oefen">
      <header class="kop">
        <button class="kopknop" data-actie="stop" aria-label="Reeks stoppen">✕</button>
        <div class="koptitel" id="titel"></div>
        <div class="kopscore" id="score"></div>
      </header>
      <main class="oefen-inhoud">
        <section class="paneel">
          <div class="toonaard">
            <span id="toonaard"></span>
            ${instrumentSelect(instellingen.instrument, 'keuzelijst klein')}
            <button class="knop klein" data-actie="toonladder">♪ Toonladder</button>
          </div>
          <div id="balk"></div>
          <div class="status" id="status"></div>
        </section>
        <section class="bediening" id="bediening"></section>
      </main>
    </div>`;

  const el = (id: string) => wortel.querySelector<HTMLElement>(`#${id}`)!;
  const aantalTeRaden = () => opgave.setje.noten.length - 1;

  /** Uitleg onder de notenbalk wanneer er niets speelt. */
  function rustTekst(): string {
    if (resultaat) return '';
    if (cursor !== null && antwoord[cursor] != null) return 'Kies de juiste noot voor dit vak';
    if (antwoord.some((a) => a !== null)) return 'Tik op een noot op de balk om ze te wijzigen';
    return 'Vul de 4 noten in';
  }

  function tekenBalk(): void {
    const { toonladder, setje } = opgave;
    const start = toonladder.noten[setje.noten[0]!]!;
    const slots: BalkSlot[] = [{ positie: start.balkpositie, label: start.label }];
    for (let i = 0; i < aantalTeRaden(); i++) {
      if (resultaat) {
        const r = resultaat.noten[i]!;
        const juiste = toonladder.noten[r.juisteNoot]!;
        const gegeven = r.antwoord === null ? null : toonladder.noten[r.antwoord]!;
        slots.push({
          positie: juiste.balkpositie,
          soort: r.juist ? 'juist' : 'fout',
          spook: r.juist ? null : (gegeven?.balkpositie ?? null),
          label: juiste.label,
          sublabel: r.juist ? '' : `jij: ${gegeven?.label ?? '–'}`,
        });
      } else {
        const gekozen = antwoord[i] ?? null;
        const noot = gekozen === null ? null : toonladder.noten[gekozen]!;
        slots.push({ positie: noot?.balkpositie ?? null, label: noot?.label });
      }
    }
    el('balk').innerHTML = tekenNotenbalk(slots, {
      klinkt,
      cursor: resultaat || cursor === null ? null : cursor + 1,
      voortekening: toonladder.voortekening,
    });
    el('status').textContent = status || rustTekst();
  }

  function tekenKop(): void {
    const stand = reeks.tussenstand;
    el('titel').textContent = `Setje ${reeks.nummer} van ${reeks.totaal}`;
    el('score').textContent = stand.totaalNoten ? `${stand.juisteNoten}/${stand.totaalNoten}` : '';
    el('toonaard').textContent = opgave.toonladder.naam;
  }

  function tekenBediening(): void {
    const bediening = el('bediening');
    if (resultaat) {
      const n = resultaat.aantalJuist;
      const tekst = resultaat.volledigJuist
        ? 'Helemaal juist!'
        : `${n} van ${resultaat.noten.length} noten juist`;
      bediening.innerHTML = `
        <p class="uitslag ${resultaat.volledigJuist ? 'juist' : ''}">${tekst}</p>
        <button class="knop" data-actie="oplossing">Oplossing beluisteren</button>
        <button class="knop hoofd" data-actie="volgende">
          ${reeks.isLaatste ? 'Resultaat bekijken' : 'Volgende'}
        </button>`;
      return;
    }
    const volledig = antwoord.length === aantalTeRaden() && antwoord.every((a) => a !== null);
    const nootknoppen = opgave.toonladder.noten
      .map((noot, i) => `<button class="knop noot" data-noot="${i}">${noot.label}</button>`)
      .join('');
    bediening.innerHTML = `
      <div class="nootknoppen">${nootknoppen}</div>
      <div class="rij">
        <button class="knop" data-actie="wis">Wis</button>
        <button class="knop" data-actie="opnieuw">
          Opnieuw beluisteren${herbeluisterd ? ` (${herbeluisterd})` : ''}
        </button>
      </div>
      <button class="knop hoofd" data-actie="bevestig" ${volledig ? '' : 'disabled'}>Bevestig</button>`;
  }

  let aanvragen = 0;

  function stopAfspelen(): void {
    aanvragen++;
    beurt?.stop();
    beurt = null;
  }

  async function speel(plan: Gebeurtenis[], tekst: string): Promise<void> {
    stopAfspelen();
    const aanvraag = aanvragen;
    await klank.ontgrendel();
    // Intussen bevestigd, gestopt of iets anders gestart: niet meer spelen.
    if (aanvraag !== aanvragen) return;
    status = tekst;
    klinkt = null;
    tekenBalk();
    const dezeBeurt = speelReeks(klank, plan, {
      tempo: instellingen.tempo,
      bijNoot: (g) => {
        klinkt = g.index >= 0 ? g.index : null;
        tekenBalk();
      },
      bijEindeNoot: (g) => {
        if (klinkt === g.index) {
          klinkt = null;
          tekenBalk();
        }
      },
    });
    beurt = dezeBeurt;
    await dezeBeurt.klaar;
    if (beurt === dezeBeurt) {
      beurt = null;
      klinkt = null;
      status = '';
      tekenBalk();
    }
  }

  function speelSetje(metVooraf: boolean): void {
    const { toonladder, setje } = opgave;
    const vooraf = planVooraf(toonladder, metVooraf ? instellingen.vooraf : 'uit');
    void speel(
      [...vooraf.gebeurtenissen, ...planSetje(toonladder, setje, vooraf.lengte)],
      'Luister…',
    );
  }

  function begin(): void {
    antwoord = Array.from({ length: aantalTeRaden() }, () => null);
    cursor = 0;
    resultaat = null;
    herbeluisterd = 0;
    tekenKop();
    tekenBediening();
    speelSetje(true);
  }

  function zetNoot(nootIndex: number): void {
    if (resultaat) return;
    const plaats = cursor ?? antwoord.length - 1;
    antwoord[plaats] = nootIndex;
    // Spring naar het volgende lege vak, eerst rechts van de huidige plaats.
    const leeg = antwoord
      .map((a, i) => (a === null ? i : -1))
      .filter((i) => i >= 0);
    cursor = leeg.find((i) => i > plaats) ?? leeg[0] ?? null;
    tekenBalk();
    tekenBediening();
  }

  function wis(): void {
    if (resultaat) return;
    let plaats = cursor;
    // Is het aangewezen vak leeg, wis dan de laatst ingevulde noot ervoor.
    if (plaats === null || antwoord[plaats] === null) {
      const start = plaats === null ? antwoord.length - 1 : plaats - 1;
      plaats = null;
      for (let i = start; i >= 0; i--) {
        if (antwoord[i] !== null) {
          plaats = i;
          break;
        }
      }
    }
    if (plaats === null) return;
    antwoord[plaats] = null;
    cursor = plaats;
    tekenBalk();
    tekenBediening();
  }

  function bevestig(): void {
    stopAfspelen();
    klinkt = null;
    status = '';
    resultaat = controleer(opgave.setje, antwoord);
    reeks.registreer(resultaat, herbeluisterd);
    tekenKop();
    tekenBalk();
    tekenBediening();
  }

  function volgende(): void {
    stopAfspelen();
    if (reeks.isLaatste) {
      opties.bijEinde(reeks.samenvatting());
      return;
    }
    opgave = reeks.volgende();
    begin();
  }

  el('bediening').addEventListener('click', (gebeurtenis) => {
    const knop = (gebeurtenis.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!knop || knop.disabled) return;
    if (knop.dataset.noot !== undefined) return zetNoot(Number(knop.dataset.noot));
    switch (knop.dataset.actie) {
      case 'wis':
        return wis();
      case 'opnieuw':
        herbeluisterd++;
        tekenBediening();
        return speelSetje(false);
      case 'bevestig':
        return bevestig();
      case 'oplossing':
        return void speel(planSetje(opgave.toonladder, opgave.setje), 'Oplossing…');
      case 'volgende':
        return volgende();
    }
  });

  // pointerdown: de balk wordt tijdens het afspelen hertekend, een gewone
  // klik zou dan verloren kunnen gaan.
  el('balk').addEventListener('pointerdown', (gebeurtenis) => {
    const slot = (gebeurtenis.target as Element).closest<SVGGElement>('[data-slot]');
    const index = Number(slot?.dataset.slot ?? 0) - 1;
    if (resultaat || index < 0) return;
    cursor = index;
    tekenBalk();
  });

  // Andere klank: laden en het setje (of de oplossing) opnieuw laten horen.
  const instrument = wortel.querySelector<HTMLSelectElement>('#instrument')!;
  instrument.addEventListener('change', async () => {
    stopAfspelen();
    const aanvraag = aanvragen;
    klinkt = null;
    status = 'Klank laden…';
    tekenBalk();
    try {
      await opties.bijInstrument(instrument.value);
    } catch {
      status = 'De klank kon niet geladen worden';
      tekenBalk();
      return;
    }
    if (aanvraag !== aanvragen) return;
    if (resultaat) void speel(planSetje(opgave.toonladder, opgave.setje), 'Oplossing…');
    else speelSetje(false);
  });

  wortel.querySelector<HTMLElement>('[data-actie="toonladder"]')!.addEventListener('click', () => {
    void speel(planToonladder(opgave.toonladder), 'Toonladder…');
  });

  wortel.querySelector<HTMLElement>('[data-actie="stop"]')!.addEventListener('click', () => {
    stopAfspelen();
    opties.bijStoppen();
  });

  begin();
}
