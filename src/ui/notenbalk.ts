// Notenbalk met solsleutel, getekend in SVG.
// Verticale plaats: diatonische stappen vanaf do4 (zie Noot.balkpositie).
// De onderste lijn (mi4, positie 2) ligt op y = 40, elke stap is 5 hoog.

export interface BalkSlot {
  /** Plaats van de noot; null = nog niet ingevuld. */
  positie: number | null;
  soort?: 'gewoon' | 'juist' | 'fout';
  /** Fout antwoord dat vaag naast de juiste noot getoond wordt. */
  spook?: number | null;
  label?: string;
  sublabel?: string;
}

export interface BalkOpties {
  /** Slot dat nu klinkt. */
  klinkt: number | null;
  /** Slot dat klaarstaat om ingevuld te worden. */
  cursor: number | null;
  /** Kruisen of mollen bij de sleutel. */
  voortekening?: { soort: 'kruis' | 'mol'; posities: number[] };
}

const VOORTEKEN_X = 39;

function kruis(x: number, vy: number): string {
  return (
    `<g class="voorteken">` +
    `<line class="dun" x1="${x - 2}" x2="${x - 2}" y1="${vy - 7.5}" y2="${vy + 8}"/>` +
    `<line class="dun" x1="${x + 2}" x2="${x + 2}" y1="${vy - 8}" y2="${vy + 7.5}"/>` +
    `<line class="dik" x1="${x - 4.6}" x2="${x + 4.6}" y1="${vy - 1.6}" y2="${vy - 4}"/>` +
    `<line class="dik" x1="${x - 4.6}" x2="${x + 4.6}" y1="${vy + 4}" y2="${vy + 1.6}"/></g>`
  );
}

function mol(x: number, vy: number): string {
  return (
    `<g class="voorteken">` +
    `<line class="dun" x1="${x - 2.6}" x2="${x - 2.6}" y1="${vy - 13}" y2="${vy + 4.4}"/>` +
    `<path class="buik" d="M${x - 2.6} ${vy - 1.6} C${x + 0.5} ${vy - 5.6} ${x + 5} ${vy - 3} ` +
    `${x + 2} ${vy + 0.8} L${x - 2.6} ${vy + 4.4}"/></g>`
  );
}

const EERSTE_X = 62;
const SLOT_BREEDTE = 36;
const SOLSLEUTEL =
  'M22 33 C18 33 16 29 19 26 C23 22 30 26 29 33 C28 40 18 42 13 37 ' +
  'C7 31 11 20 18 12 C24 5 28 -2 26 -9 C25 -14 20 -13 19 -6 ' +
  'C18 2 21 20 24 44 C25 52 20 56 15 53';

const y = (positie: number) => 50 - 5 * positie;

function hulplijnen(x: number, positie: number): string {
  const lijnen: number[] = [];
  for (let p = 0; p >= positie; p -= 2) lijnen.push(p);
  for (let p = 12; p <= positie; p += 2) lijnen.push(p);
  return lijnen
    .map((p) => `<line class="hulplijn" x1="${x - 10}" x2="${x + 10}" y1="${y(p)}" y2="${y(p)}"/>`)
    .join('');
}

function noot(x: number, positie: number, klasse: string): string {
  const ny = y(positie);
  // Stok omhoog onder de middelste lijn (si4), anders omlaag.
  const stok =
    positie < 6
      ? `<line class="stok" x1="${x + 5.7}" x2="${x + 5.7}" y1="${ny - 1}" y2="${ny - 30}"/>`
      : `<line class="stok" x1="${x - 5.7}" x2="${x - 5.7}" y1="${ny + 1}" y2="${ny + 30}"/>`;
  return (
    `<g class="noot ${klasse}">${hulplijnen(x, positie)}` +
    `<ellipse cx="${x}" cy="${ny}" rx="6.4" ry="4.5" transform="rotate(-20 ${x} ${ny})"/>${stok}</g>`
  );
}

export function tekenNotenbalk(slots: BalkSlot[], opties: BalkOpties): string {
  const breedte = EERSTE_X + slots.length * SLOT_BREEDTE - 8;
  let inhoud = '';
  slots.forEach((slot, i) => {
    const x = EERSTE_X + i * SLOT_BREEDTE;
    const klassen = ['slot'];
    if (opties.klinkt === i) klassen.push('klinkt');
    if (opties.cursor === i) klassen.push('cursor');
    inhoud += `<g class="${klassen.join(' ')}" data-slot="${i}">`;
    inhoud += `<rect class="vak" x="${x - 16}" y="-20" width="32" height="92" rx="6"/>`;
    if (slot.positie === null) {
      inhoud += `<text class="vraagteken" x="${x}" y="26">?</text>`;
    } else {
      if (slot.spook != null) inhoud += noot(x, slot.spook, 'spook');
      inhoud += noot(x, slot.positie, slot.soort ?? 'gewoon');
    }
    if (slot.label) {
      inhoud += `<text class="label ${slot.soort ?? ''}" x="${x}" y="86">${slot.label}</text>`;
    }
    if (slot.sublabel) {
      inhoud += `<text class="sublabel" x="${x}" y="97">${slot.sublabel}</text>`;
    }
    inhoud += '</g>';
  });

  const lijnen = [0, 10, 20, 30, 40]
    .map((ly) => `<line class="lijn" x1="4" x2="${breedte}" y1="${ly}" y2="${ly}"/>`)
    .join('');

  return (
    `<svg class="notenbalk" viewBox="0 -24 ${breedte + 4} 126" role="img" aria-label="Notenbalk">` +
    lijnen +
    `<path class="sleutel" d="${SOLSLEUTEL}"/><circle class="sleutelpunt" cx="15.5" cy="51" r="2.6"/>` +
    (opties.voortekening?.posities ?? [])
      .map((p, i) =>
        (opties.voortekening!.soort === 'kruis' ? kruis : mol)(VOORTEKEN_X + i * 9, y(p)),
      )
      .join('') +
    `<line class="scheiding" x1="${EERSTE_X + 18}" x2="${EERSTE_X + 18}" y1="0" y2="40"/>` +
    inhoud +
    '</svg>'
  );
}
