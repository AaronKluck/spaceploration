import { noiseAt, note, soundTime } from '../core/sound'
import type { Drum } from './drumBoard'

/** Seconds for one beat. Once around the wheel is four of them and a bit. */
export const BEAT = 0.36
/** Sounds are ordered this much ahead of time, so that they are never late. */
const AHEAD = 0.12

/** Joins in when he gets a song right, twice around the wheel. */
const LEAD = [1047, 0, 1175, 1319, 0, 1047, 880, 0, 1047, 784, 0, 0, 1047, 0, 1175, 1319, 0, 1568, 1319, 0, 1175, 1047, 0, 0]
const BASS = [131, 0, 0, 165, 0, 0, 98, 0, 0, 110, 0, 0]

/** A small bell: high, and it rings on. */
function ting(at: number, loud: number): void {
  note(at, 2093, 2090, 0.7, 'sine', 0.24 * loud)
  note(at, 5776, 5770, 0.35, 'sine', 0.1 * loud)
}

/** Two hands: only noise, and very short. */
function clap(at: number, loud: number): void {
  for (const late of [0, 0.013, 0.027]) noiseAt(at + late, 1500, 1300, 0.02, 'bandpass', 1.6 * loud)
  noiseAt(at + 0.04, 1500, 1000, 0.13, 'bandpass', 1.6 * loud)
}

/** Two small hand drums, the second one lower. */
function bongos(at: number, loud: number): void {
  note(at, 640, 470, 0.13, 'sine', 0.52 * loud)
  note(at + 0.14, 430, 300, 0.2, 'sine', 0.65 * loud)
  for (const late of [0, 0.14]) noiseAt(at + late, 2500, 800, 0.02, 'lowpass', 0.26 * loud)
}

/** The biggest drum there is. The knock at the start is what a small speaker can play of it. */
function boom(at: number, loud: number): void {
  note(at, 150, 42, 0.6, 'sine', loud)
  note(at, 520, 110, 0.22, 'triangle', 0.75 * loud)
  noiseAt(at, 1100, 100, 0.16, 'lowpass', 1.3 * loud)
}

/** Every planet has a different kind of sound, and not only a different note, so that he can tell them apart in a song. */
const SOUNDS: Record<Drum, (at: number, loud: number) => void> = { e: ting, f: clap, g: bongos, h: boom }

export const hit = (drum: Drum, at: number, loud: number): void => SOUNDS[drum](at, loud)

/** The star gets darker, or it has a flare and nobody can see. This says how many circles there are, and not whose. */
export function starSound(circles: number | undefined, at: number, loud: number): void {
  if (circles === undefined) return noiseAt(at, 500, 2200, 0.3, 'bandpass', 0.9 * loud)
  if (circles) note(at, circles > 1 ? 330 : 247, circles > 1 ? 300 : 225, 0.12 + circles * 0.05, 'triangle', (0.25 + circles * 0.13) * loud)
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
