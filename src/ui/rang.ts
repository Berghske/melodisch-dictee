// Rang-icoon voor het leerpad: een medaille die rijker wordt naarmate het
// niveau stijgt. Vier rangen (brons, zilver, goud, paars) met elk drie treden.
import { rang } from '../muziek/leerpad';

const KLEUREN = [
  { rand: '#9a5a2b', vlak: '#e3b088' }, // Leerling: brons
  { rand: '#7b8896', vlak: '#dde3ea' }, // Gezel: zilver
  { rand: '#c08a12', vlak: '#f8dc7c' }, // Meester: goud
  { rand: '#5a3fb8', vlak: '#c9b9f7' }, // Virtuoos: paars
];

const GOUD = '#d9a520';

function ster(cx: number, cy: number, r: number): string {
  const punten: string[] = [];
  for (let i = 0; i < 10; i++) {
    const straal = i % 2 === 0 ? r : r * 0.45;
    const hoek = (Math.PI / 5) * i - Math.PI / 2;
    punten.push(`${(cx + straal * Math.cos(hoek)).toFixed(1)},${(cy + straal * Math.sin(hoek)).toFixed(1)}`);
  }
  return `<polygon points="${punten.join(' ')}"/>`;
}

function stralen(aantal: number, kleur: string): string {
  let uit = '';
  for (let i = 0; i < aantal; i++) {
    const hoek = ((Math.PI * 2) / aantal) * i - Math.PI / 2;
    const c = Math.cos(hoek);
    const s = Math.sin(hoek);
    uit += `<line x1="${(32 + 24 * c).toFixed(1)}" y1="${(34 + 24 * s).toFixed(1)}" x2="${(32 + 30 * c).toFixed(1)}" y2="${(34 + 30 * s).toFixed(1)}"/>`;
  }
  return `<g stroke="${kleur}" stroke-width="3" stroke-linecap="round">${uit}</g>`;
}

/** SVG van de medaille voor dit niveau (1 tot 12). */
export function rangIcoon(niveau: number): string {
  const { rang: r, trede, naam } = rang(niveau);
  const k = KLEUREN[r]!;
  const sterren = Array.from({ length: trede }, (_, i) =>
    ster(32 + (i - (trede - 1) / 2) * 13, 68, 5.5),
  ).join('');
  return `
    <svg class="rangicoon" viewBox="0 0 64 76" role="img" aria-label="${naam}">
      ${r >= 2 ? stralen(r === 3 ? 16 : 12, k.rand) : ''}
      <circle cx="32" cy="34" r="21" fill="${k.vlak}" stroke="${k.rand}" stroke-width="3.5"/>
      ${r >= 1 ? `<circle cx="32" cy="34" r="16.5" fill="none" stroke="${k.rand}" stroke-width="1.2"/>` : ''}
      <g fill="#1c2733" stroke="#1c2733">
        <ellipse cx="28.5" cy="41" rx="5.4" ry="4" transform="rotate(-20 28.5 41)" stroke="none"/>
        <line x1="33.4" y1="40" x2="33.4" y2="23" stroke-width="2"/>
        <path d="M33.4 23 q8 2 6.5 10" fill="none" stroke-width="2.4" stroke-linecap="round"/>
      </g>
      ${
        r === 3
          ? `<path d="M20 4 l5 6 l7 -9 l7 9 l5 -6 l-2.5 12 h-19 z" fill="${GOUD}" stroke="#8a6508" stroke-width="1.2" stroke-linejoin="round"/>`
          : ''
      }
      <g fill="${r === 0 ? k.rand : r === 1 ? k.rand : GOUD}">${sterren}</g>
    </svg>`;
}
