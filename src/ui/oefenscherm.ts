import type { Klank } from '../audio/klank';
import { speelReeks, type Afspeelbeurt } from '../audio/speler';
import { planSetje, planToonladder, planVooraf, type Gebeurtenis } from '../muziek/afspeelplan';
import { controleer, type SetjeResultaat } from '../muziek/controle';
import type { Instellingen } from '../muziek/instellingen';
import type { OefenBron, Opgave } from '../muziek/reeks';
import { tekenNotenbalk, type BalkSlot } from './notenbalk';
import { instrumentSelect } from './schermen';

export interface OefenschermOpties {
  klank: Klank;
  instellingen: Instellingen;
  /** Levert de opgaven en houdt de score bij: een oefenreeks of een stap van het leerpad. */
  bron: OefenBron;
  /** Titel bovenaan; standaard "Setje 2 van 10". */
  titel?: (nummer: number, totaal: number) => string;
  /** De laatste opgave is afgewerkt. */
  bijEinde: () => void;
  /** Er werd voortijdig gestopt. */
  bijStoppen: () => void;
  /** Een andere klank is gekozen; de belofte is klaar zodra ze geladen is. */
  bijInstrument: (id: string) => Promise<void>;
}

/** Tempo van de hint "Trager", als deel van het ingestelde tempo. */
const TRAGER = 0.6;

export function toonOefenscherm(wortel: HTMLElement, opties: OefenschermOpties): void {
  const { klank, instellingen, bron } = opties;
  const direct = instellingen.directeFeedback;

  let opgave: Opgave = bron.volgende();
  let antwoord: (number | null)[] = [];
  /** Directe feedback: de eerste poging per noot; die telt voor de score. */
  let eerste: (number | null)[] = [];
  /** Directe feedback: noten die voor het huidige vak al fout bleken. */
  let mis = new Set<number>();
  /** Getoonde richtingshints, per vak. */
  let richting = new Map<number, string>();
  let cursor: number | null = 0;
  let resultaat: SetjeResultaat | null = null;
  let herbeluisterd = 0;
  let hints = 0;
  let klinkt: number | null = null;
  let status = '';
  let beurt: Afspeelbeurt | null = null;

  wortel.innerHTML = `
    <div class="scherm oefen">
      <header class="kop">
        <button class="kopknop" data-actie="stop" aria-label="Stoppen">✕</button>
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
  const eersteLeeg = () => {
    const i = antwoord.findIndex((a) => a === null);
    return i < 0 ? null : i;
  };

  /** Uitleg onder de notenbalk wanneer er niets speelt. */
  function rustTekst(): string {
    if (resultaat) return '';
    if (opgave.vraag) return 'Luister en kies';
    const n = aantalTeRaden();
    if (direct) {
      if (mis.size) return 'Niet juist. Probeer een andere noot';
      return n === 1 ? 'Welke noot hoor je?' : 'Kies noot per noot: je ziet meteen of ze juist is';
    }
    if (cursor !== null && antwoord[cursor] != null) return 'Kies de juiste noot voor dit vak';
    if (antwoord.some((a) => a !== null)) return 'Tik op een noot op de balk om ze te wijzigen';
    return n === 1 ? 'Welke noot hoor je?' : `Vul de ${n} noten in`;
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
        const toonGegeven = !r.juist && !opgave.vraag;
        slots.push({
          positie: juiste.balkpositie,
          soort: r.juist ? 'juist' : 'fout',
          spook: toonGegeven ? (gegeven?.balkpositie ?? null) : null,
          label: juiste.label,
          sublabel: toonGegeven ? `${direct ? 'eerst' : 'jij'}: ${gegeven?.label ?? '–'}` : '',
        });
      } else {
        const gekozen = antwoord[i] ?? null;
        const noot = gekozen === null ? null : toonladder.noten[gekozen]!;
        slots.push({
          positie: noot?.balkpositie ?? null,
          label: noot?.label,
          // Met directe feedback staat een noot er pas als ze juist is.
          soort: direct && noot ? 'juist' : undefined,
          sublabel: noot ? '' : richting.get(i),
        });
      }
    }
    const aangeduid = direct ? eersteLeeg() : cursor;
    el('balk').innerHTML = tekenNotenbalk(slots, {
      klinkt,
      cursor: resultaat || aangeduid === null || opgave.vraag ? null : aangeduid + 1,
      voortekening: toonladder.voortekening,
    });
    el('status').textContent = status || rustTekst();
  }

  function tekenKop(): void {
    const stand = bron.tussenstand;
    el('titel').textContent = opties.titel
      ? opties.titel(bron.nummer, bron.totaal)
      : `Setje ${bron.nummer} van ${bron.totaal}`;
    el('score').textContent = stand.totaalNoten ? `${stand.juisteNoten}/${stand.totaalNoten}` : '';
    el('toonaard').textContent = opgave.toonladder.naam;
  }

  function uitslagTekst(r: SetjeResultaat): string {
    if (opgave.vraag) {
      const [van, naar] = opgave.setje.noten as [number, number];
      const soort = Math.abs(naar - van) === 1 ? 'stap' : 'sprong';
      const wat = `${r.noten[0]!.interval} (${soort})`;
      return r.volledigJuist ? `Juist: ${wat}` : `Fout. Het was een ${wat}`;
    }
    if (r.volledigJuist) return direct ? 'Alles juist bij de eerste poging!' : 'Helemaal juist!';
    if (r.noten.length === 1) return direct ? 'Niet juist bij de eerste poging' : 'Niet juist';
    return `${r.aantalJuist} van ${r.noten.length} noten juist${direct ? ' bij de eerste poging' : ''}`;
  }

  function tekenBediening(): void {
    const bediening = el('bediening');
    if (resultaat) {
      bediening.innerHTML = `
        <p class="uitslag ${resultaat.volledigJuist ? 'juist' : ''}">${uitslagTekst(resultaat)}</p>
        <button class="knop" data-actie="oplossing">Oplossing beluisteren</button>
        <button class="knop hoofd" data-actie="volgende">
          ${bron.isLaatste ? 'Resultaat bekijken' : 'Volgende'}
        </button>`;
      return;
    }
    const opnieuw = `
      <button class="knop" data-actie="opnieuw">
        Opnieuw beluisteren${herbeluisterd ? ` (${herbeluisterd})` : ''}
      </button>`;
    if (opgave.vraag) {
      bediening.innerHTML = `
        <div class="keuze2">${opgave.vraag.opties
          .map((o) => `<button class="knop groot" data-optie="${o.id}">${o.tekst}</button>`)
          .join('')}</div>
        ${opnieuw}
        <div class="hulprij"><button class="knop klein" data-actie="trager">Trager</button></div>`;
      return;
    }
    const volledig = antwoord.every((a) => a !== null);
    const keuzes = opgave.keuzes ?? opgave.toonladder.noten.map((_, i) => i);
    const nootknoppen = keuzes
      .map((i) => {
        const fout = direct && mis.has(i);
        return `<button class="knop noot ${fout ? 'mis' : ''}" data-noot="${i}" ${fout ? 'disabled' : ''}>
          ${opgave.toonladder.noten[i]!.label}</button>`;
      })
      .join('');
    bediening.innerHTML = `
      <div class="nootknoppen" style="grid-template-columns: repeat(${Math.min(4, keuzes.length)}, 1fr)">
        ${nootknoppen}</div>
      ${direct ? opnieuw : `<div class="rij"><button class="knop" data-actie="wis">Wis</button>${opnieuw}</div>`}
      <div class="hulprij">
        <span>Hulp${hints ? ` (${hints})` : ''}</span>
        <button class="knop klein" data-actie="grondnoot">Grondnoot</button>
        ${aantalTeRaden() > 1 ? '<button class="knop klein" data-actie="richting">Richting</button>' : ''}
        <button class="knop klein" data-actie="trager">Trager</button>
      </div>
      ${direct ? '' : `<button class="knop hoofd" data-actie="bevestig" ${volledig ? '' : 'disabled'}>Bevestig</button>`}`;
  }

  let aanvragen = 0;

  function stopAfspelen(): void {
    aanvragen++;
    beurt?.stop();
    beurt = null;
  }

  async function speel(plan: Gebeurtenis[], tekst: string, tempo = instellingen.tempo): Promise<void> {
    stopAfspelen();
    const aanvraag = aanvragen;
    await klank.ontgrendel();
    // Intussen bevestigd, gestopt of iets anders gestart: niet meer spelen.
    if (aanvraag !== aanvragen) return;
    status = tekst;
    klinkt = null;
    tekenBalk();
    const dezeBeurt = speelReeks(klank, plan, {
      tempo,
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

  /** Laat één noot horen, bv. de noot die net gekozen is. */
  function hoorNoot(nootIndex: number): void {
    stopAfspelen();
    klank.stopAlles();
    klinkt = null;
    status = '';
    klank.speelNoot(opgave.toonladder.noten[nootIndex]!.midi, klank.nu + 0.03, 0.9);
  }

  function begin(): void {
    antwoord = Array.from({ length: aantalTeRaden() }, () => null);
    eerste = antwoord.slice();
    mis = new Set();
    richting = new Map();
    cursor = 0;
    resultaat = null;
    herbeluisterd = 0;
    hints = 0;
    tekenKop();
    tekenBediening();
    speelSetje(true);
  }

  function bevestig(): void {
    stopAfspelen();
    klinkt = null;
    status = '';
    resultaat = controleer(opgave.setje, direct ? eerste : antwoord);
    bron.registreer(resultaat, herbeluisterd, hints);
    tekenKop();
    tekenBalk();
    tekenBediening();
  }

  /** Directe feedback: de noot blijft pas staan als ze juist is. */
  function zetDirect(nootIndex: number): void {
    const plaats = eersteLeeg();
    if (plaats === null) return;
    if (eerste[plaats] === null) eerste[plaats] = nootIndex;
    if (nootIndex === opgave.setje.noten[plaats + 1]) {
      antwoord[plaats] = nootIndex;
      mis = new Set();
      if (eersteLeeg() === null) return bevestig();
    } else {
      mis.add(nootIndex);
    }
    tekenBalk();
    tekenBediening();
  }

  function zetNoot(nootIndex: number): void {
    if (resultaat) return;
    if (instellingen.nootHoren) hoorNoot(nootIndex);
    if (direct) return zetDirect(nootIndex);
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

  /** Antwoord op een vraag met vaste knoppen (omhoog of omlaag, stap of sprong). */
  function kiesOptie(id: string): void {
    if (resultaat || !opgave.vraag) return;
    antwoord = [id === opgave.vraag.juist ? opgave.setje.noten[1]! : null];
    bevestig();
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

  /* ---------- Hints ---------- */

  function hintGrondnoot(): void {
    const { toonladder, setje } = opgave;
    hints++;
    tekenBediening();
    void speel(
      [
        {
          midi: toonladder.noten[toonladder.grondnoot]!.midi,
          tel: 0,
          duur: 1.5,
          index: setje.noten[0] === toonladder.grondnoot ? 0 : -1,
        },
      ],
      'Grondnoot…',
    );
  }

  /** Toont onder het aangeduide vak of die noot hoger of lager is dan de vorige. */
  function hintRichting(): void {
    const plaats = direct ? eersteLeeg() : (cursor ?? eersteLeeg());
    if (plaats === null || antwoord[plaats] !== null || richting.has(plaats)) return;
    const noten = opgave.setje.noten;
    richting.set(plaats, noten[plaats + 1]! > noten[plaats]! ? '↑ hoger' : '↓ lager');
    hints++;
    tekenBalk();
    tekenBediening();
  }

  function hintTrager(): void {
    hints++;
    tekenBediening();
    void speel(planSetje(opgave.toonladder, opgave.setje), 'Trager…', instellingen.tempo * TRAGER);
  }

  function volgende(): void {
    stopAfspelen();
    if (bron.isLaatste) {
      opties.bijEinde();
      return;
    }
    opgave = bron.volgende();
    begin();
  }

  el('bediening').addEventListener('click', (gebeurtenis) => {
    const knop = (gebeurtenis.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!knop || knop.disabled) return;
    if (knop.dataset.noot !== undefined) return zetNoot(Number(knop.dataset.noot));
    if (knop.dataset.optie !== undefined) return kiesOptie(knop.dataset.optie);
    switch (knop.dataset.actie) {
      case 'wis':
        return wis();
      case 'opnieuw':
        herbeluisterd++;
        tekenBediening();
        return speelSetje(false);
      case 'grondnoot':
        return hintGrondnoot();
      case 'richting':
        return hintRichting();
      case 'trager':
        return hintTrager();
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
    if (resultaat || direct || opgave.vraag || index < 0) return;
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
