/** One round of the slingshot game: a few probes, and one gate after another. No 3D in here. */
import type { SlingTwist } from '../content/place'
import { fly, near, type Flight, type Level, type Point, type Shot } from './slingGravity'
import { dealLevels, type Lesson } from './slingLevels'

/** The probes he gets, and what happens when they are gone. */
export interface Box {
  start: number
  /** New ones for every gate he gets through. */
  bonus: number
  /** He cannot save up more than this, so they still matter late in a long run. */
  most: number
  /** A gate stops growing after this many misses. */
  help: number
  /** Without any left, he goes back just one gate. Otherwise he starts over. */
  backOne: boolean
}
const BOXES: Record<SlingTwist, Box> = {
  bend: { start: 5, bonus: 3, most: Infinity, help: 6, backOne: false },
  stop: { start: 8, bonus: 4, most: 10, help: 9, backOne: true },
  orbit: { start: 6, bonus: 3, most: 10, help: 9, backOne: true },
}
/** How far ahead of the probe he can see its path before he lets go. */
const PREVIEW = { from: 2.8, to: 5.8 }
/** After each miss at the same gate, he sees a bit farther, and the gate grows. */
const HELP = { preview: 0.5, gate: 0.06 }
/** One lost round helps as much as this many misses. */
const ROUND_HELP = 3

/** A shot he took, kept on the screen so that the next one can be better on purpose. */
export interface Memory {
  shot: Shot
  flight: Flight
}

export class SlingRound {
  at = 0
  probes: number
  /** How many rounds he has lost. */
  private lost = 0
  /** Misses at each gate. The more there are, the more help he gets there. */
  private misses: number[]
  /** The last shot at each gate. A lost round does not forget them, so he can do again what worked before. */
  private readonly memories: (Memory | undefined)[] = []

  constructor(
    readonly lessons: Lesson[],
    private readonly box = BOXES.bend,
  ) {
    this.probes = box.start
    this.misses = lessons.map(() => 0)
  }

  static deal(twist: SlingTwist, random?: () => number): SlingRound {
    return new SlingRound(dealLevels(twist, random), BOXES[twist])
  }

  /** Goes on in the middle of a long run, with a few more probes than at the start, because the gates are harder there. */
  goOnAt(done: number): void {
    this.at = done
    if (done) this.probes = this.refilled(this.box.start)
  }

  get lesson(): Lesson {
    return this.lessons[this.at]
  }

  get won(): boolean {
    return this.at === this.lessons.length
  }

  get over(): boolean {
    return !this.won && !this.probes
  }

  /** Losing here costs him just the gate before this one. */
  get goesBackOne(): boolean {
    return this.box.backOne && this.at > 0
  }

  /** How many gates he has for good. Losing takes one away at once, so he cannot get around that by leaving. */
  get kept(): number {
    return this.over && this.goesBackOne ? this.at - 1 : this.at
  }

  get last(): Memory | undefined {
    return this.memories[this.at]
  }

  private get help(): number {
    return Math.min(this.box.help, this.misses[this.at])
  }

  /** The level with its gate at the size it has now. */
  get level(): Level {
    const { level } = this.lesson
    return { ...level, gate: { ...level.gate, r: level.gate.r + this.help * HELP.gate } }
  }

  /** The start of the path, as he sees it while he aims. */
  preview(shot: Shot): Point[] {
    const { path } = fly(this.level, shot)
    const farthest = Math.min(PREVIEW.to, PREVIEW.from + this.help * HELP.preview)
    let long = 0
    const end = path.findIndex((p, i) => i > 0 && (long += near(p, path[i - 1])) > farthest)
    return end < 0 ? path : path.slice(0, end)
  }

  /** Uses up a probe, and says how it will fly. Call `finish` once it has landed somewhere. */
  shoot(shot: Shot): Flight {
    this.probes--
    const flight = fly(this.level, shot)
    this.memories[this.at] = { shot, flight }
    return flight
  }

  finish({ end }: Flight): void {
    if (end !== 'gate') return void this.misses[this.at]++
    this.at++
    if (!this.won) this.probes = this.refilled(this.probes)
  }

  private refilled(probes: number): number {
    return Math.min(this.box.most, probes + this.box.bonus)
  }

  /** A new box, with one probe more than last time. */
  again(): void {
    this.lost++
    this.probes = Math.min(this.box.most, this.box.start + this.lost)
    if (this.goesBackOne) this.at--
    else if (!this.box.backOne) this.startOver()
  }

  /** Every gate starts out bigger now. */
  private startOver(): void {
    this.at = 0
    this.misses = this.lessons.map(() => this.lost * ROUND_HELP)
  }
}

