// Klank met echte samples via de Web Audio API.
// Per instrument is er een sample om de paar halve tonen; tussenliggende
// noten worden hoogstens een hele toon of anderhalve toon verstemd.
import type { Instrument } from './instrumenten';

/** Uitsterftijd na het einde van een noot, in seconden. */
const UITKLINKTIJD = 0.3;

interface Sample {
  midi: number;
  buffer: AudioBuffer;
  /** Begin van de klank in de buffer (stilte vooraan overslaan), in seconden. */
  begin: number;
  /** Versterking die alle samples even luid maakt. */
  versterking: number;
}

/** Meet de piek en zoekt waar de klank begint, zodat elke noot meteen start. */
function analyseer(buffer: AudioBuffer): { begin: number; versterking: number } {
  const data = buffer.getChannelData(0);
  let piek = 0;
  for (let i = 0; i < data.length; i += 3) {
    const waarde = Math.abs(data[i]!);
    if (waarde > piek) piek = waarde;
  }
  if (piek === 0) return { begin: 0, versterking: 1 };
  const drempel = piek * 0.02;
  let begin = 0;
  for (let i = 0; i < data.length; i++) {
    if (Math.abs(data[i]!) > drempel) {
      begin = Math.max(0, i / buffer.sampleRate - 0.003);
      break;
    }
  }
  // 0,6 laat ruimte voor de overlap van een uitklinkende en een nieuwe noot.
  return { begin, versterking: Math.min(12, 0.6 / piek) };
}

export class Klank {
  private ctx: AudioContext | null = null;
  private uitgang: GainNode | null = null;
  private geladen = new Map<string, Promise<Sample[]>>();
  private samples: Sample[] = [];
  private gevraagd = '';
  private klinkend = new Set<{ bron: AudioBufferSourceNode; gain: GainNode }>();

  /** @param basisUrl map met de samplemappen, met afsluitende schuine streep. */
  constructor(private readonly basisUrl: string) {}

  /** Huidige tijd van de audioklok, in seconden. */
  get nu(): number {
    return this.ctx?.currentTime ?? 0;
  }

  private context(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' });
      this.uitgang = this.ctx.createGain();
      this.uitgang.gain.value = 0.9;
      this.uitgang.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /**
   * Laadt en decodeert alle samples van een instrument vooraf en maakt het
   * actief. Een instrument dat al geladen is, blijft in het geheugen.
   */
  async laad(instrument: Instrument): Promise<void> {
    this.gevraagd = instrument.id;
    let belofte = this.geladen.get(instrument.id);
    if (!belofte) {
      belofte = this.laadSamples(instrument);
      this.geladen.set(instrument.id, belofte);
      belofte.catch(() => this.geladen.delete(instrument.id));
    }
    const samples = await belofte;
    // Alleen het laatst gevraagde instrument wordt actief.
    if (this.gevraagd === instrument.id) this.samples = samples;
  }

  private laadSamples(instrument: Instrument): Promise<Sample[]> {
    const ctx = this.context();
    return Promise.all(
      instrument.samples.map(async ({ midi, bestand }) => {
        const url = `${this.basisUrl}${instrument.map}/${bestand}.mp3`;
        const antwoord = await fetch(url);
        if (!antwoord.ok) throw new Error(`Sample ${url} niet gevonden`);
        const buffer = await ctx.decodeAudioData(await antwoord.arrayBuffer());
        return { midi, buffer, ...analyseer(buffer) };
      }),
    );
  }

  /**
   * Browsers starten audio pas na een aanraking. Roep dit op in de
   * klik-handler van een knop, vóór het afspelen.
   */
  async ontgrendel(): Promise<void> {
    const ctx = this.context();
    if (ctx.state !== 'running') await ctx.resume();
  }

  /**
   * Plant één noot in op de audioklok.
   * @param start tijdstip op de audioklok (zie `nu`), in seconden
   * @param duur lengte van de noot in seconden; daarna klinkt ze kort uit
   */
  speelNoot(midi: number, start: number, duur: number): void {
    const ctx = this.ctx;
    const uitgang = this.uitgang;
    let sample = this.samples[0];
    if (!ctx || !uitgang || !sample) return;
    for (const s of this.samples) {
      if (Math.abs(s.midi - midi) < Math.abs(sample.midi - midi)) sample = s;
    }

    const bron = ctx.createBufferSource();
    bron.buffer = sample.buffer;
    bron.playbackRate.value = 2 ** ((midi - sample.midi) / 12);
    const gain = ctx.createGain();
    const einde = start + duur;
    gain.gain.setValueAtTime(sample.versterking, start);
    gain.gain.setValueAtTime(sample.versterking, einde);
    gain.gain.linearRampToValueAtTime(0, einde + UITKLINKTIJD);
    bron.connect(gain).connect(uitgang);
    bron.start(start, sample.begin);
    bron.stop(einde + UITKLINKTIJD + 0.05);

    const item = { bron, gain };
    this.klinkend.add(item);
    bron.onended = () => {
      this.klinkend.delete(item);
      gain.disconnect();
    };
  }

  /** Stopt alles wat klinkt of ingepland is, met een korte uitfade. */
  stopAlles(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const nu = ctx.currentTime;
    for (const { bron, gain } of this.klinkend) {
      gain.gain.cancelScheduledValues(nu);
      gain.gain.setValueAtTime(gain.gain.value, nu);
      gain.gain.linearRampToValueAtTime(0, nu + 0.05);
      bron.stop(nu + 0.06);
    }
  }
}
