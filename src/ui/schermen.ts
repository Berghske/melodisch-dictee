// De eenvoudige schermen rond het oefenscherm: instellingen, resultaat van
// een reeks, historiek en Over.
import { INSTRUMENTEN } from '../audio/instrumenten';
import {
  TEMPO_MAX,
  TEMPO_MIN,
  type Instellingen,
  type Vooraf,
} from '../muziek/instellingen';
import {
  LEERSTAPPEN,
  SLAAGGRENS,
  VRAGEN_PER_STAP,
  isGeslaagd,
  isOpen,
  stapUitleg,
  type Leerstap,
  type Leervoortgang,
} from '../muziek/leerpad';
import type { ReeksSamenvatting } from '../muziek/reeks';
import { intervalOverzicht, type IntervalRegel } from '../muziek/statistiek';
import { TOONLADDERS, type Toonladder } from '../muziek/toonladders';

export function toonladderNaam(id: string): string {
  return id === 'gemengd' ? 'gemengd' : (TOONLADDERS.find((t) => t.id === id)?.naam ?? id);
}

const procent = (deel: number, geheel: number) =>
  geheel ? `${Math.round((deel / geheel) * 100)} %` : '–';

function kop(titel: string): string {
  return `
    <header class="kop">
      <button class="kopknop" data-terug aria-label="Terug">‹</button>
      <div class="koptitel">${titel}</div>
      <div></div>
    </header>`;
}

function bijTerug(wortel: HTMLElement, terug: () => void): void {
  wortel.querySelector('[data-terug]')!.addEventListener('click', terug);
}

/* ---------- Instellingen ---------- */

interface Keuze<T> {
  waarde: T;
  tekst: string;
}

export const TOONLADDERKEUZES: Keuze<string>[] = [
  ...TOONLADDERS.map((t) => ({ waarde: t.id, tekst: t.naam })),
  { waarde: 'gemengd', tekst: 'gemengd' },
];

/** Keuzelijst voor de klank, met de piano's en de andere instrumenten gegroepeerd. */
export function instrumentSelect(huidig: string, klasse = 'keuzelijst'): string {
  const groep = (soort: 'piano' | 'ander', titel: string) =>
    `<optgroup label="${titel}">${INSTRUMENTEN.filter((i) => i.groep === soort)
      .map((i) => `<option value="${i.id}" ${i.id === huidig ? 'selected' : ''}>${i.naam}</option>`)
      .join('')}</optgroup>`;
  return `<select class="${klasse}" id="instrument" aria-label="Klank">
      ${groep('piano', 'Piano')}${groep('ander', 'Ander instrument')}
    </select>`;
}

/** De keuzelijst met titel, voor het startscherm en de instellingen. */
export function instrumentKeuze(huidig: string): string {
  return `
    <section class="veld">
      <h2><label for="instrument">Klank</label></h2>
      ${instrumentSelect(huidig)}
    </section>`;
}

export function keuzegroep<T extends string | number>(
  naam: string,
  titel: string,
  keuzes: Keuze<T>[],
  huidig: T,
): string {
  const knoppen = keuzes
    .map(
      (k) =>
        `<button class="knop keuze ${k.waarde === huidig ? 'gekozen' : ''}" data-groep="${naam}"
           data-waarde="${k.waarde}" aria-pressed="${k.waarde === huidig}">${k.tekst}</button>`,
    )
    .join('');
  return `<section class="veld"><h2>${titel}</h2><div class="keuzes">${knoppen}</div></section>`;
}

export function toonInstellingen(
  wortel: HTMLElement,
  instellingen: Instellingen,
  bewaar: (nieuw: Instellingen, gewijzigd: keyof Instellingen) => void,
  terug: () => void,
): void {
  let huidig = { ...instellingen };

  function teken(): void {
    wortel.innerHTML = `
      <div class="scherm lijst">
        ${kop('Instellingen')}
        ${keuzegroep(
          'toonladder',
          'Toonladder',
          TOONLADDERKEUZES,
          huidig.toonladder,
        )}
        ${instrumentKeuze(huidig.instrument)}
        ${keuzegroep(
          'niveau',
          'Niveau',
          [
            { waarde: 1, tekst: '1 · enkel secundes' },
            { waarde: 2, tekst: '2 · met drieklanksprongen' },
          ],
          huidig.niveau,
        )}
        <section class="veld">
          <h2>Tempo: <span id="tempoTekst">${huidig.tempo}</span> slagen per minuut</h2>
          <input id="tempo" class="schuif" type="range" min="${TEMPO_MIN}" max="${TEMPO_MAX}"
                 step="2" value="${huidig.tempo}" aria-label="Tempo" />
        </section>
        ${keuzegroep<Vooraf>(
          'vooraf',
          'Vooraf spelen',
          [
            { waarde: 'uit', tekst: 'niets' },
            { waarde: 'toonladder', tekst: 'toonladder' },
            { waarde: 'drieklank', tekst: 'drieklank' },
          ],
          huidig.vooraf,
        )}
        ${keuzegroep(
          'aantalSetjes',
          'Setjes per oefenreeks',
          [5, 10, 15, 20].map((n) => ({ waarde: n, tekst: String(n) })),
          huidig.aantalSetjes,
        )}
        ${keuzegroep(
          'directeFeedback',
          'Feedback',
          [
            { waarde: 'uit', tekst: 'na het hele setje' },
            { waarde: 'aan', tekst: 'meteen per noot' },
          ],
          huidig.directeFeedback ? 'aan' : 'uit',
        )}
        ${keuzegroep(
          'nootHoren',
          'Gekozen noot laten horen',
          [
            { waarde: 'uit', tekst: 'nee' },
            { waarde: 'aan', tekst: 'ja' },
          ],
          huidig.nootHoren ? 'aan' : 'uit',
        )}
        <p class="zacht klein">Deze hulp geldt voor het vrije oefenen en voor het leerpad.</p>
      </div>`;
    bijTerug(wortel, terug);

    const tempo = wortel.querySelector<HTMLInputElement>('#tempo')!;
    tempo.addEventListener('input', () => {
      huidig = { ...huidig, tempo: Number(tempo.value) };
      wortel.querySelector('#tempoTekst')!.textContent = tempo.value;
      bewaar(huidig, 'tempo');
    });

    const instrument = wortel.querySelector<HTMLSelectElement>('#instrument')!;
    instrument.addEventListener('change', () => {
      huidig = { ...huidig, instrument: instrument.value };
      bewaar(huidig, 'instrument');
    });

    wortel.querySelectorAll<HTMLButtonElement>('[data-groep]').forEach((knop) =>
      knop.addEventListener('click', () => {
        const groep = knop.dataset.groep as keyof Instellingen;
        const ruw = knop.dataset.waarde!;
        const waarde =
          groep === 'niveau' || groep === 'aantalSetjes'
            ? Number(ruw)
            : groep === 'directeFeedback' || groep === 'nootHoren'
              ? ruw === 'aan'
              : ruw;
        huidig = { ...huidig, [groep]: waarde };
        const scroll = window.scrollY;
        teken();
        window.scrollTo(0, scroll);
        bewaar(huidig, groep);
      }),
    );
  }

  teken();
}

/* ---------- Resultaten ---------- */

function cijfers(s: { juisteNoten: number; totaalNoten: number; volledigJuist: number; aantalSetjes: number }): string {
  return `
    <div class="cijfers">
      <div><strong>${s.juisteNoten} / ${s.totaalNoten}</strong><span>noten juist</span></div>
      <div><strong>${s.volledigJuist} / ${s.aantalSetjes}</strong><span>setjes volledig juist</span></div>
    </div>`;
}

function intervalLijst(regels: IntervalRegel[], leeg: string): string {
  if (!regels.length) return `<p class="zacht">${leeg}</p>`;
  return `<ul class="intervallen">${regels
    .map(
      (r) => `
      <li>
        <div class="intervalkop"><span>${r.interval}</span>
          <span>${r.fout} van ${r.pogingen} fout</span></div>
        <div class="staaf"><div style="width:${Math.round(r.foutgraad * 100)}%"></div></div>
      </li>`,
    )
    .join('')}</ul>`;
}

/** Resultaat van de reeks die net afgewerkt is. */
export function toonReeksResultaat(
  wortel: HTMLElement,
  s: ReeksSamenvatting,
  acties: { nieuweReeks: () => void; start: () => void },
): void {
  const fout = intervalOverzicht([s]).filter((r) => r.fout > 0);
  wortel.innerHTML = `
    <div class="scherm lijst">
      <h1>Resultaat</h1>
      ${cijfers(s)}
      <p class="zacht">${toonladderNaam(s.toonladder)} · niveau ${s.niveau} · tempo ${s.tempo} ·
        ${s.herbeluisterd} keer opnieuw beluisterd${s.hints ? ` · ${s.hints} keer hulp gebruikt` : ''}</p>
      <section class="veld">
        <h2>Fout in deze reeks</h2>
        ${intervalLijst(fout, 'Geen enkele fout. Knap!')}
      </section>
      <div class="onderaan">
        <button class="knop hoofd groot" id="nieuw">Nieuwe reeks</button>
        <button class="knop groot" id="start">Naar start</button>
      </div>
    </div>`;
  wortel.querySelector('#nieuw')!.addEventListener('click', acties.nieuweReeks);
  wortel.querySelector('#start')!.addEventListener('click', acties.start);
}

const datumTekst = (iso: string) =>
  new Date(iso).toLocaleString('nl-BE', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Historiek van alle reeksen en de intervallen die het vaakst fout gaan. */
export function toonHistoriek(
  wortel: HTMLElement,
  historiek: ReeksSamenvatting[],
  wis: () => void,
  terug: () => void,
): void {
  const recent = [...historiek].reverse().slice(0, 30);
  const rijen = recent
    .map(
      (s) => `
      <li>
        <div class="intervalkop"><span>${datumTekst(s.datum)}</span>
          <span>${s.juisteNoten}/${s.totaalNoten} noten · ${procent(s.juisteNoten, s.totaalNoten)}</span></div>
        <div class="zacht klein">${toonladderNaam(s.toonladder)} · niveau ${s.niveau} · tempo ${s.tempo} ·
          ${s.volledigJuist}/${s.aantalSetjes} setjes volledig juist</div>
      </li>`,
    )
    .join('');
  wortel.innerHTML = `
    <div class="scherm lijst">
      ${kop('Resultaten')}
      <section class="veld">
        <h2>Vaakst fout</h2>
        ${intervalLijst(intervalOverzicht(historiek), 'Nog geen gegevens. Werk eerst een oefenreeks af.')}
      </section>
      <section class="veld">
        <h2>Oefenreeksen${historiek.length > recent.length ? ` (laatste ${recent.length} van ${historiek.length})` : ''}</h2>
        ${recent.length ? `<ul class="intervallen">${rijen}</ul>` : '<p class="zacht">Nog geen oefenreeksen.</p>'}
      </section>
      ${historiek.length ? '<button class="knop" id="wis">Historiek wissen</button>' : ''}
    </div>`;
  bijTerug(wortel, terug);
  wortel.querySelector('#wis')?.addEventListener('click', () => {
    if (window.confirm('Alle resultaten op dit toestel wissen? Dit kan niet ongedaan gemaakt worden.')) {
      wis();
    }
  });
}

/* ---------- Leerpad ---------- */

/** Overzicht van de stappen, met per stap de beste score of een slotje. */
export function toonLeerpad(
  wortel: HTMLElement,
  toonladder: Toonladder,
  voortgang: Leervoortgang,
  kies: (index: number) => void,
  terug: () => void,
): void {
  const geslaagd = LEERSTAPPEN.filter((s) => isGeslaagd(voortgang, s.id)).length;
  const stappen = LEERSTAPPEN.map((stap, i) => {
    const open = isOpen(voortgang, i);
    const v = voortgang[stap.id];
    const stand = !open
      ? 'op slot'
      : v
        ? `${isGeslaagd(voortgang, stap.id) ? '✓ ' : ''}beste: ${procent(v.beste, 1)}`
        : 'nieuw';
    return `
      <li>
        <button class="knop stap ${isGeslaagd(voortgang, stap.id) ? 'geslaagd' : ''}" data-stap="${i}"
                ${open ? '' : 'disabled'}>
          <span class="stapnummer">${i + 1}</span>
          <span class="staptekst"><strong>${stap.titel}</strong>
            <span>${stapUitleg(stap, toonladder)}</span></span>
          <span class="stapstand">${stand}</span>
        </button>
      </li>`;
  }).join('');
  wortel.innerHTML = `
    <div class="scherm lijst">
      ${kop('Leerpad')}
      <p class="zacht">${toonladder.naam} · ${geslaagd} van ${LEERSTAPPEN.length} stappen geslaagd.
        Elke stap telt ${VRAGEN_PER_STAP} vragen; vanaf ${Math.round(SLAAGGRENS * 100)} % juist komt
        de volgende stap vrij.</p>
      <ul class="stappen">${stappen}</ul>
    </div>`;
  bijTerug(wortel, terug);
  wortel.querySelectorAll<HTMLButtonElement>('[data-stap]').forEach((knop) =>
    knop.addEventListener('click', () => kies(Number(knop.dataset.stap))),
  );
}

/** Resultaat van één beurt van een stap. */
export function toonLeerResultaat(
  wortel: HTMLElement,
  gegevens: { stap: Leerstap; nummer: number; score: number; hints: number; beste: number },
  acties: { volgendeStap: (() => void) | null; opnieuw: () => void; leerpad: () => void },
): void {
  const { stap, score } = gegevens;
  const geslaagd = score >= SLAAGGRENS;
  const grens = Math.round(SLAAGGRENS * 100);
  const boodschap = geslaagd
    ? acties.volgendeStap
      ? 'Geslaagd! De volgende stap is vrij.'
      : 'Geslaagd! Dit was de laatste stap: je kan het volledige dictee.'
    : `Nog niet geslaagd: je hebt ${grens} % nodig. Probeer het gerust opnieuw.`;
  wortel.innerHTML = `
    <div class="scherm lijst">
      <h1>Stap ${gegevens.nummer}: ${stap.titel}</h1>
      <div class="cijfers">
        <div><strong>${procent(score, 1)}</strong><span>juist</span></div>
        <div><strong>${procent(gegevens.beste, 1)}</strong><span>beste score</span></div>
      </div>
      <p class="uitslag ${geslaagd ? 'juist' : ''}">${boodschap}</p>
      ${gegevens.hints ? `<p class="zacht">${gegevens.hints} keer hulp gebruikt.</p>` : ''}
      <div class="onderaan">
        ${geslaagd && acties.volgendeStap ? '<button class="knop hoofd groot" id="verder">Volgende stap</button>' : ''}
        <button class="knop groot ${geslaagd && acties.volgendeStap ? '' : 'hoofd'}" id="opnieuw">Opnieuw</button>
        <button class="knop groot" id="leerpad">Naar het leerpad</button>
      </div>
    </div>`;
  wortel.querySelector('#verder')?.addEventListener('click', () => acties.volgendeStap?.());
  wortel.querySelector('#opnieuw')!.addEventListener('click', acties.opnieuw);
  wortel.querySelector('#leerpad')!.addEventListener('click', acties.leerpad);
}

/* ---------- Over ---------- */

export function toonOver(wortel: HTMLElement, versie: string, terug: () => void): void {
  wortel.innerHTML = `
    <div class="scherm lijst">
      ${kop('Over')}
      <section class="veld">
        <h2>Melodisch dictee</h2>
        <p>Oefenapp voor het melodisch dictee van de notenleer. Versie ${versie}.
          Gemaakt en onderhouden door Kristof Van den Bergh.</p>
        <p>Alles blijft op dit toestel: geen account, geen server. Na de eerste keer laden werkt de app
          ook zonder internet.</p>
      </section>
      <section class="veld">
        <h2>Klanken</h2>
        <p>Alle klanken zijn opnames van echte instrumenten of komen uit een vrije soundfont. De
          mp3-bestanden zijn ongewijzigd overgenomen; de app verstemt ze bij het afspelen voor de
          tussenliggende noten.</p>
        <ul class="intervallen">
          ${INSTRUMENTEN.map(
            (i) => `
            <li>
              <div class="intervalkop"><span>${i.naam}</span>
                <span><a href="${i.licentie.url}" target="_blank" rel="noopener">${i.licentie.naam}</a></span></div>
              <div class="zacht klein">${i.bron}
                (<a href="${i.bronUrl}" target="_blank" rel="noopener">bron</a>)</div>
            </li>`,
          ).join('')}
        </ul>
      </section>
    </div>`;
  bijTerug(wortel, terug);
}
