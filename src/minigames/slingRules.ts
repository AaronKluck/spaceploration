/** One round of the slingshot game: a few probes, and one gate after another. No 3D in here. */
import type { SlingTwist } from '../content/place'
import { fly, near, type Flight, type Level, type Point, type Shot } from './slingGravity'
import { dealLevels, type Lesson } from './slingLevels'

/** Two rings with one throw take more tries, because he has to find both his aim and his pull. */
const PROBES: Record<SlingTwist, number> = { bend: 5, stop: 10, orbit: 5 }
/** Every gate he gets through gives him some new probes. */
const BONUS = 3
/** How far ahead of the probe he can see its path before he lets go. */
const PREVIEW = 2.8
/** After each miss at the same gate, he sees a bit farther, and the gate grows. */
const HELP = { preview: 0.5, gate: 0.06, most: 6 }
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
  /** Misses at this gate. */
  private misses = 0
  /** The last shot at each gate. A lost round does not forget them, so he can do again what worked before. */
  private readonly memories: (Memory | undefined)[] = []

  constructor(
    readonly lessons: Lesson[],
    private readonly start = PROBES.bend,
  ) {
    this.probes = start
  }

  static deal(twist: SlingTwist, random?: () => number): SlingRound {
    return new SlingRound(dealLevels(twist, random), PROBES[twist])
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

  get last(): Memory | undefined {
    return this.memories[this.at]
  }

  private get help(): number {
    return Math.min(HELP.most, this.misses + this.lost * ROUND_HELP)
  }

  /** The level with its gate at the size it has now. */
  get level(): Level {
    const { level } = this.lesson
    return { ...level, gate: { ...level.gate, r: level.gate.r + this.help * HELP.gate } }
  }

  /** The start of the path, as he sees it while he aims. */
  preview(shot: Shot): Point[] {
    const { path } = fly(this.level, shot)
    const farthest = PREVIEW + this.help * HELP.preview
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
    if (end !== 'gate') return void this.misses++
    this.at++
    this.misses = 0
    if (!this.won) this.probes += BONUS
  }

  /** Back to the first gate, with one probe more than last time. */
  again(): void {
    this.lost++
    this.at = this.misses = 0
    this.probes = this.start + this.lost
  }
}

