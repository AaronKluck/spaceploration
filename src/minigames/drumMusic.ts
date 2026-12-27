import { note, soundTime } from '../core/sound'
import { BEATS, EVERY, type Drum } from './drumBoard'

/** Seconds for one beat. Once around the wheel is four of them and a bit. */
export const BEAT = 0.36
/** Sounds are ordered this much ahead of time, so that they are never late. */
const AHEAD = 0.12

/** Every planet has its own little tune, all from the same five notes, so that any of them sound good together. */
const TUNES: Record<Drum, { notes: number[]; type: OscillatorType; length: number; volume: number }> = {
  e: { notes: [784, 880, 1047, 880, 784, 659], type: 'triangle', length: 0.16, volume: 0.3 },
  f: { notes: [523, 392, 440, 392], type: 'triangle', length: 0.3, volume: 0.42 },
  g: { notes: [330, 392, 294], type: 'square', length: 0.22, volume: 0.13 },
  h: { notes: [131, 98], type: 'sine', length: 0.75, volume: 0.75 },
}
/** Joins in when he gets a song right, twice around the wheel. */
const LEAD = [1047, 0, 1175, 1319, 0, 1047, 880, 0, 1047, 784, 0, 0, 1047, 0, 1175, 1319, 0, 1568, 1319, 0, 1175, 1047, 0, 0]
const BASS = [131, 0, 0, 165, 0, 0, 98, 0, 0, 110, 0, 0]

/** The planet hits its drum. `beat` counts on from song to song. */
export function hit(drum: Drum, beat: number, at: number, loud: number): void {
  const { notes, type, length, volume } = TUNES[drum]
  const pitch = notes[Math.floor((beat % BEATS) / EVERY[drum])]
  note(at, pitch, pitch * 0.985, length, type, volume * loud)
  note(at, pitch * 3, pitch * 2, 0.03, 'triangle', 0.16 * loud)
}

/** The star gets darker: a soft thump, and a deeper one for two planets. */
export function thump(dark: number, at: number, loud: number): void {
  note(at, dark > 1 ? 120 : 150, 42, 0.16 + dark * 0.06, 'sine', (0.35 + dark * 0.2) * loud)
}

export const bonk = (at: number): void => {
  note(at, 190, 120, 0.2, 'sawtooth', 0.2)
  note(at, 203, 128, 0.2, 'square', 0.12)
}

/** The whole band, for a song that is right. */
export function band(beat: number, at: number): void {
  const lead = LEAD[beat % LEAD.length]
  const bass = BASS[beat % BASS.length]
  if (lead) note(at, lead, lead, 0.26, 'triangle', 0.3)
  if (bass) note(at, bass, bass, 0.34, 'sine', 0.6)
  note(at, 7200, 5200, 0.035, 'square', beat % 3 ? 0.02 : 0.05)
}

/** Counts the beats, and orders every sound a bit before its time. */
export class Beats {
  /** How many beats have gone by. */
  now = 0
  private ordered = 0
  private passed = 0
  /** What the sound card's clock said at the first beat. */
  private zero?: number

  /** `play` gets every beat just before it comes, with its moment on the sound card's clock. `pass` gets it when it is here. */
  constructor(
    private readonly play: (beat: number, at: number) => void,
    private readonly pass: (beat: number) => void,
  ) {}

  /** Starts over at the top of the wheel, after a moment of silence. */
  restart(silence: number): void {
    this.now = -silence / BEAT
    this.ordered = 0
    this.passed = 0
  }

  update(dt: number): void {
    this.now += dt / BEAT
    this.follow()
    while (this.ordered * BEAT < this.now * BEAT + AHEAD) {
      if (this.zero !== undefined) this.play(this.ordered, this.zero + this.ordered * BEAT)
      this.ordered++
    }
    while (this.passed <= this.now) this.pass(this.passed++)
  }

  /** Two clocks never agree for long. Small differences are evened out slowly, so that nobody hears it. */
  private follow(): void {
    const time = soundTime()
    if (time === undefined) return void (this.zero = undefined)
    const zero = time - this.now * BEAT
    this.zero = this.zero === undefined || Math.abs(zero - this.zero) > 0.1 ? zero : this.zero + (zero - this.zero) * 0.05
  }
}
