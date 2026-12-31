import { save } from '../save/save'

/** Little synthesized sound effects, so there are no audio files to load. */
let ctx: AudioContext | null = null
let master: GainNode
let noise: AudioBuffer

/** Browsers only allow sound after a press, so the title button calls this. */
export function wakeSound(): void {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.35
    master.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  void ctx.resume()
}

const ready = (): boolean => ctx !== null && save.sound

function tone(from: number, to: number, at: number, length: number, type: OscillatorType, volume = 0.5): void {
  const t = ctx!.currentTime + at
  const osc = ctx!.createOscillator()
  const gain = ctx!.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + length)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(master)
  osc.start(t)
  osc.stop(t + length + 0.05)
}

function hiss(length: number, from: number, to: number, volume: number, at = 0, type: BiquadFilterType = 'lowpass'): void {
  const t = ctx!.currentTime + at
  const source = ctx!.createBufferSource()
  source.buffer = noise
  source.loop = true
  const filter = ctx!.createBiquadFilter()
  filter.type = type
  filter.frequency.setValueAtTime(from, t)
  filter.frequency.exponentialRampToValueAtTime(to, t + length)
  const gain = ctx!.createGain()
  gain.gain.setValueAtTime(volume, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  source.connect(filter).connect(gain).connect(master)
  source.start(t)
  source.stop(t + length)
}

const effects = {
  snap: () => {
    tone(320, 180, 0, 0.07, 'square', 0.3)
    tone(900, 600, 0.03, 0.05, 'triangle', 0.4)
  },
  pop: () => tone(300, 700, 0, 0.1, 'sine', 0.5),
  tap: () => tone(520, 640, 0, 0.07, 'sine', 0.35),
  beep: () => tone(440, 440, 0, 0.18, 'triangle', 0.5),
  drum: () => {
    tone(170, 60, 0, 0.35, 'sine', 0.9)
    tone(95, 45, 0.02, 0.4, 'triangle', 0.6)
  },
  ping: () => tone(1500, 1450, 0, 0.45, 'sine', 0.3),
  robot: () => [660, 990, 660, 1320].forEach((f, i) => tone(f, f, i * 0.13, 0.1, 'square', 0.12)),
  go: () => tone(880, 880, 0, 0.4, 'triangle', 0.5),
  boom: () => {
    hiss(1.3, 1800, 60, 1)
    tone(140, 35, 0, 0.7, 'sine', 0.9)
  },
  zap: () => {
    ;[0, 0.12, 0.3, 0.38, 0.7].forEach((at) => tone(1900, 160, at, 0.11, 'sawtooth', 0.22))
    hiss(0.9, 5200, 900, 0.35)
  },
  crunch: () => hiss(0.18, 2600, 300, 0.7),
  thunk: () => tone(150, 90, 0, 0.12, 'triangle', 0.6),
  puff: () => hiss(0.5, 900, 150, 0.5),
  hum: () => tone(210, 240, 0, 3.5, 'sine', 0.22),
  tweet: () => [0, 0.16, 0.42].forEach((at) => tone(2300, 3100, at, 0.09, 'sine', 0.22)),
  boing: () => {
    tone(180, 520, 0, 0.16, 'sine', 0.6)
    tone(500, 210, 0.16, 0.24, 'sine', 0.5)
  },
  whoops: () => {
    ;[392, 370, 349].forEach((f, i) => tone(f, f * 0.98, i * 0.26, 0.24, 'sawtooth', 0.16))
    tone(330, 262, 0.78, 0.7, 'sawtooth', 0.16)
  },
  sparkle: () => [784, 988, 1319].forEach((f, i) => tone(f, f, i * 0.07, 0.22, 'sine', 0.35)),
  /** Many tiny glass bells. */
  chimes: () => Array.from({ length: 22 }, (_, i) => [1319, 1568, 1760, 2093, 2349, 2637][(i * 5) % 6]).forEach((f, i) => tone(f, f, i * 0.13 + ((i * 7) % 5) * 0.03, 0.5, 'sine', 0.1)),
  fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, i * 0.13, 0.3, 'triangle', 0.45)),
}

export function play(name: keyof typeof effects): void {
  if (ready()) effects[name]()
}

/** The clock of the sound card, in seconds. Nothing while there is no sound. */
export const soundTime = (): number | undefined => (ready() ? ctx!.currentTime : undefined)

/** One note at a moment on that clock, so that music stays even when the picture stutters. It slides if it ends somewhere else. */
export function note(at: number, from: number, to: number, length: number, type: OscillatorType, volume: number): void {
  if (ready()) tone(from, to, Math.max(0, at - ctx!.currentTime), length, type, volume)
}

/** The same for a noise without a pitch, like a clap. The filter slides from one pitch to the other. */
export function noiseAt(at: number, from: number, to: number, length: number, type: BiquadFilterType, volume: number): void {
  if (ready()) hiss(length, from, to, volume, Math.max(0, at - ctx!.currentTime), type)
}

let engine: GainNode | null = null

/** The rocket rumble, from 0 (off) to 1. Call as often as you like. */
export function rumble(level: number): void {
  if (!ctx) return
  if (!engine) {
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 260
    engine = ctx.createGain()
    engine.gain.value = 0
    source.connect(filter).connect(engine).connect(master)
    source.start()
  }
  engine.gain.setTargetAtTime(save.sound ? level * 1.4 : 0, ctx.currentTime, 0.06)
}
