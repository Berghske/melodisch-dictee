import { zoekInstrument } from '../audio/instrumenten';
import { Klank } from '../audio/klank';
import { speelReeks, type Afspeelbeurt } from '../audio/speler';
import { planToonladder, planVooraf, type Gebeurtenis } from '../muziek/afspeelplan';
import { LEERSTAPPEN, Leerreeks, huidigNiveau, rang, werkVoortgangBij } from '../muziek/leerpad';
import { Reeks } from '../muziek/reeks';
import { intervalGewichten } from '../muziek/statistiek';
import { TOONLADDERS, zoekToonladder } from '../muziek/toonladders';
import { Opslag } from '../opslag/opslag';
import { toonOefenscherm } from './oefenscherm';
import { rangIcoon } from './rang';
import {
  instrumentKeuze,
  keuzegroep,
  toonHistoriek,
  toonInstellingen,
  toonLeerpad,
  toonLeerResultaat,
  toonOver,
  toonReeksResultaat,
  TOONLADDERKEUZES,
} from './schermen';

const VOORAF_TEKST = { uit: '', toonladder: ' · toonladder vooraf', drieklank: ' · drieklank vooraf' };

export function startApp(wortel: HTMLElement): void {
  const klank = new Klank(`${import.meta.env.BASE_URL}samples/`);
  const opslag = new Opslag(window.localStorage);
  let instellingen = opslag.laadInstellingen();
  let laden = klank.laad(zoekInstrument(instellingen.instrument));
  let beurt: Afspeelbeurt | null = null;

  /** Speelt iets buiten het oefenscherm: de toonladder of een voorbeeld van de klank. */
  async function speelVoorbeeld(plan: Gebeurtenis[]): Promise<void> {
    beurt?.stop();
    beurt = null;
    const gevraagd = laden;
    try {
      await klank.ontgrendel();
      await gevraagd;
    } catch {
      return;
    }
    // Intussen een andere klank gekozen: dat voorbeeld komt eraan.
    if (gevraagd !== laden) return;
    beurt = speelReeks(klank, plan, { tempo: instellingen.tempo });
  }

  function stopVoorbeeld(): void {
    beurt?.stop();
    beurt = null;
  }

  /** De gekozen toonladder; bij 'gemengd' is er geen enkele toonladder. */
  const gekozenToonladder = () =>
    instellingen.toonladder === 'gemengd' ? null : zoekToonladder(instellingen.toonladder);

  /** Bewaart de nieuwe klank en laadt ze. */
  function wisselInstrument(id: string): Promise<void> {
    instellingen = { ...instellingen, instrument: id };
    opslag.bewaarInstellingen(instellingen);
    laden = klank.laad(zoekInstrument(id));
    laden.catch(() => {});
    return laden;
  }

  /** Wisselt van klank en laat ze meteen horen met de drieklank. */
  function kiesInstrument(id: string): void {
    void wisselInstrument(id);
    const toonladder = gekozenToonladder() ?? TOONLADDERS[0]!;
    void speelVoorbeeld(planVooraf(toonladder, 'drieklank').gebeurtenissen);
  }

  function toonStart(): void {
    const i = instellingen;
    const toonladder = gekozenToonladder();
    const stand = huidigNiveau(opslag.laadLeerpad());
    wortel.innerHTML = `
      <div class="scherm start">
        <h1>Melodisch dictee</h1>
        <p class="intro">Luister naar 5 noten. De eerste krijg je, de 4 volgende herken je op het gehoor.</p>
        ${keuzegroep('toonladder', 'Toonladder', TOONLADDERKEUZES, i.toonladder)}
        <button class="knop" id="beluister" ${toonladder ? '' : 'disabled'}>
          ♪ ${toonladder ? `Toonladder ${toonladder.naam} beluisteren` : 'Toonladder beluisteren'}
        </button>
        ${instrumentKeuze(i.instrument)}
        <p class="samenvatting">niveau ${i.niveau} · tempo ${i.tempo} · ${i.aantalSetjes} setjes${VOORAF_TEKST[i.vooraf]}</p>
        <button class="knop hoofd groot" id="start" disabled>Klank laden…</button>
        <p class="fout" id="fout" hidden></p>
        <button class="knop rangkaart" id="leerpad" disabled>
          ${rangIcoon(stand.niveau)}
          <span class="staptekst">
            <strong>Niveau ${stand.niveau} van ${LEERSTAPPEN.length} · ${rang(stand.niveau).naam}</strong>
            <span>${
              stand.voltooid
                ? 'Leerpad voltooid. Tik om een stap te herhalen.'
                : `Leerpad: ${LEERSTAPPEN[stand.niveau - 1]!.titel}`
            }</span>
          </span>
        </button>
        <button class="knop groot" id="instellingen">Instellingen</button>
        <button class="knop groot" id="resultaten">Resultaten</button>
        <button class="knop tekst" id="over">Over deze app</button>
      </div>`;
    const start = wortel.querySelector<HTMLButtonElement>('#start')!;
    const leerpad = wortel.querySelector<HTMLButtonElement>('#leerpad')!;
    leerpad.addEventListener('click', toonLeerpadScherm);
    laden
      .then(() => {
        start.disabled = false;
        start.textContent = 'Start oefenreeks';
        leerpad.disabled = false;
      })
      .catch(() => {
        const fout = wortel.querySelector<HTMLElement>('#fout')!;
        fout.hidden = false;
        fout.textContent = 'De klank kon niet geladen worden. Herlaad de app.';
      });
    start.addEventListener('click', toonOefenen);

    wortel.querySelectorAll<HTMLButtonElement>('[data-groep="toonladder"]').forEach((knop) =>
      knop.addEventListener('click', () => {
        stopVoorbeeld();
        instellingen = { ...instellingen, toonladder: knop.dataset.waarde! };
        opslag.bewaarInstellingen(instellingen);
        toonStart();
      }),
    );
    const instrument = wortel.querySelector<HTMLSelectElement>('#instrument')!;
    instrument.addEventListener('change', () => {
      kiesInstrument(instrument.value);
      toonStart();
    });
    wortel.querySelector('#beluister')!.addEventListener('click', () => {
      if (toonladder) void speelVoorbeeld(planToonladder(toonladder));
    });

    const weg = (actie: () => void) => () => {
      stopVoorbeeld();
      actie();
    };
    wortel.querySelector('#instellingen')!.addEventListener('click', weg(toonInstellingenScherm));
    wortel.querySelector('#resultaten')!.addEventListener('click', weg(toonResultaten));
    wortel.querySelector('#over')!.addEventListener(
      'click',
      weg(() => toonOver(wortel, __APP_VERSIE__, toonStart)),
    );
  }

  function toonInstellingenScherm(): void {
    toonInstellingen(
      wortel,
      instellingen,
      (nieuw, gewijzigd) => {
        if (gewijzigd === 'instrument') return kiesInstrument(nieuw.instrument);
        instellingen = nieuw;
        opslag.bewaarInstellingen(nieuw);
      },
      () => {
        stopVoorbeeld();
        toonStart();
      },
    );
  }

  function toonResultaten(): void {
    toonHistoriek(
      wortel,
      opslag.laadHistoriek(),
      () => {
        opslag.wisHistoriek();
        toonResultaten();
      },
      toonStart,
    );
  }

  function toonOefenen(): void {
    stopVoorbeeld();
    // Intervallen die vaak fout gaan, komen vaker terug.
    const reeks = new Reeks(instellingen, Math.random, intervalGewichten(opslag.laadHistoriek()));
    toonOefenscherm(wortel, {
      klank,
      instellingen,
      bron: reeks,
      bijEinde: () => {
        const samenvatting = reeks.samenvatting();
        opslag.voegReeksToe(samenvatting);
        toonReeksResultaat(wortel, samenvatting, { nieuweReeks: toonOefenen, start: toonStart });
      },
      bijStoppen: toonStart,
      bijInstrument: wisselInstrument,
    });
  }

  /** Het leerpad volgt de gekozen toonladder; bij 'gemengd' de eerste. */
  const leerToonladder = () => gekozenToonladder() ?? TOONLADDERS[0]!;

  function toonLeerpadScherm(): void {
    stopVoorbeeld();
    toonLeerpad(wortel, leerToonladder(), opslag.laadLeerpad(), toonLeerstap, toonStart);
  }

  function toonLeerstap(index: number): void {
    const stap = LEERSTAPPEN[index];
    if (!stap) return toonLeerpadScherm();
    const reeks = new Leerreeks(stap, leerToonladder());
    toonOefenscherm(wortel, {
      klank,
      instellingen,
      bron: reeks,
      titel: (nummer, totaal) => `Stap ${index + 1} · vraag ${nummer} van ${totaal}`,
      bijEinde: () => {
        const voortgang = werkVoortgangBij(opslag.laadLeerpad(), stap.id, reeks.score);
        opslag.bewaarLeerpad(voortgang);
        toonLeerResultaat(
          wortel,
          {
            stap,
            nummer: index + 1,
            score: reeks.score,
            hints: reeks.hints,
            beste: voortgang[stap.id]!.beste,
          },
          {
            volgendeStap: index + 1 < LEERSTAPPEN.length ? () => toonLeerstap(index + 1) : null,
            opnieuw: () => toonLeerstap(index),
            leerpad: toonLeerpadScherm,
          },
        );
      },
      bijStoppen: toonLeerpadScherm,
      bijInstrument: wisselInstrument,
    });
  }

  toonStart();
}
