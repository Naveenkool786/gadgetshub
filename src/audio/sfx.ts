/**
 * Sound effects synthesized with the Web Audio API: no audio files to
 * download or license. The AudioContext is created lazily on the first
 * sound, which always follows a user gesture (browser autoplay rules).
 *
 * Mute state is saved in LocalStorage and exposed as a tiny external store
 * so React can subscribe with useSyncExternalStore.
 */

export type SfxName =
  | 'click'
  | 'swap'
  | 'invalid'
  | 'match'
  | 'upgrade'
  | 'line'
  | 'bomb'
  | 'rainbow'
  | 'wrap'
  | 'shuffle'
  | 'win'
  | 'lose'
  | 'coin';

const MUTE_KEY = 'gadgetshub.muted';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = readMuted();
const listeners = new Set<() => void>();

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    // ignore
  }
  listeners.forEach((fn) => fn());
}

export function subscribeMuted(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function audio(): AudioContext | null {
  if (muted) return null;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.5, slideTo?: number): void {
  const a = ctx!;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(master!);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

function noise(start: number, dur: number, vol = 0.5, cutoff = 1200): void {
  const a = ctx!;
  const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(filter).connect(g).connect(master!);
  src.start(start);
}

/** Major-pentatonic steps so rising combo chains always sound pleasant. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const note = (base: number, step: number) => base * Math.pow(2, SCALE[Math.min(step, SCALE.length - 1)] / 12);

export function playSfx(name: SfxName, chain = 1): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  switch (name) {
    case 'click':
      tone(880, t, 0.06, 'triangle', 0.25);
      break;
    case 'swap':
      tone(420, t, 0.09, 'triangle', 0.3, 620);
      break;
    case 'invalid':
      tone(220, t, 0.09, 'square', 0.15);
      tone(180, t + 0.09, 0.12, 'square', 0.15);
      break;
    case 'match': {
      const f = note(523, chain - 1);
      tone(f, t, 0.14, 'triangle', 0.4);
      tone(f * 1.5, t + 0.04, 0.12, 'sine', 0.2);
      break;
    }
    case 'upgrade':
      [0, 4, 7, 12].forEach((s, i) => tone(660 * Math.pow(2, s / 12), t + i * 0.05, 0.12, 'sine', 0.3));
      break;
    case 'line':
      tone(1200, t, 0.25, 'sawtooth', 0.18, 300);
      noise(t, 0.2, 0.25, 3000);
      break;
    case 'bomb':
      tone(120, t, 0.4, 'sine', 0.7, 40);
      noise(t, 0.45, 0.6, 700);
      break;
    case 'rainbow':
      for (let i = 0; i < 8; i++) tone(440 * Math.pow(2, (i * 2) / 12), t + i * 0.04, 0.18, 'sine', 0.25);
      break;
    case 'wrap':
      noise(t, 0.06, 0.4, 4000);
      tone(1500, t, 0.05, 'square', 0.08);
      break;
    case 'shuffle':
      for (let i = 0; i < 6; i++) noise(t + i * 0.05, 0.04, 0.2, 2500);
      break;
    case 'coin':
      tone(988, t, 0.08, 'square', 0.15);
      tone(1319, t + 0.08, 0.2, 'square', 0.15);
      break;
    case 'win':
      [0, 4, 7, 12, 16].forEach((s, i) => tone(523 * Math.pow(2, s / 12), t + i * 0.11, 0.3, 'triangle', 0.35));
      break;
    case 'lose':
      [7, 4, 0, -5].forEach((s, i) => tone(392 * Math.pow(2, s / 12), t + i * 0.16, 0.3, 'triangle', 0.3));
      break;
  }
}
