/** The landing rules, without any 3D, so they can be tested on their own. */
import { COLUMNS, isDeadEnd, nearestColumn, ROW, STONE, stonesOf, type Maze, type Spot, type Stone } from './landMaze'

/** How far above the top ledge he starts, and where the parachute comes in. */
const ABOVE = { start: 10, green: 8.8, late: 5.8, chuteOff: 1.2 }
/** The engine slows the fall this hard. */
const THRUST = 5.2
/** However weak the gravity, the lander is pulled down this hard, so landing never takes forever. */
const LEAST_PULL = 0.8
const FASTEST = 5
const CHUTE_SPEED = 2.4
/** After a miss, he is thrown all the way back up in this many seconds. */
const BOUNCE_SECONDS = 3.2
/** Steering: the fastest it goes sideways, and how quickly it gets there. */
const SIDE_SPEED = 5
const SIDE_PUSH = 14
/** He hops off a ledge for this long, which is enough to reach the next column. */
const HOP_SECONDS = 2.2
/** After hitting a wall, it needs this many seconds before it flies where he points again. */
const DIZZY_SECONDS = 0.7
/** The lander as a ball, for bumping into things. */
const BODY = { size: 0.85, middle: 1.1 }
/** Seconds of burning in one fuel cell. */
const CELL = 0.5
/** What a good flight burns for each ledge, where the pull is 1. */
const CELLS_PER_LEDGE = 1.35
/** A bump knocks this many cells off. The spare ones allow for one bump, but not two. */
export const BUMP_CELLS = 2
const SPARE_CELLS = 4

type Mode = 'ready' | 'chute' | 'fall' | 'bounce' | 'landed'
type Miss = 'noFuel' | 'deadEnd' | 'tooFast'
/** Something that just happened, for the screen to show and say. */
export type News = 'go' | 'chuteGood' | 'chuteLate' | 'bump' | Miss | 'landed' | 'again'

const clamp = (n: number, most: number): number => Math.max(-most, Math.min(most, n))

export class Landing {
  mode: Mode = 'ready'
  height = 0
  /** How fast it is going down. */
  speed = 0
  /** How far it is to the side, and how fast it is going there. */
  x = 0
  sideSpeed = 0
  /** The parachute lets go just above the first ledge, or at the first bump. */
  chuteHolds = false
  /** The column he points at. When he lets go, there is none, and the lander just falls. */
  column?: number
  readonly stones: Stone[]
  private readonly pull: number
  private readonly top: number
  private fuel = 0
  private misses = 0
  private holding = false
  private dizzy = 0
  /** From 0 to 1 on the way back up, and where that began. */
  private rise = 0
  private fellAt = { x: 0, height: 0 }

  constructor(
    gravity: number,
    private readonly air: boolean,
    private readonly maze: Maze,
  ) {
    this.pull = Math.max(LEAST_PULL, gravity)
    this.top = maze.rows * ROW
    this.stones = stonesOf(maze)
    this.getReady()
  }

  get firing(): boolean {
    return this.holding && this.mode === 'fall' && this.fuel > 0
  }

  /** Every miss makes the next try a bit easier. */
  get safeSpeed(): number {
    return 3.4 + this.misses * 0.5
  }

  /** How many fuel cells he starts with, and how many are left. */
  get tank(): number {
    return SPARE_CELLS + Math.round(this.maze.rows * this.pull * CELLS_PER_LEDGE) + Math.min(4, this.misses)
  }

  get cells(): number {
    return Math.ceil(this.fuel / CELL - 0.001)
  }

  /** After two misses, lights show the start of the way down. Each miss after that shows more. */
  get hint(): Spot[] {
    return this.maze.route.slice(1, 1 + Math.max(0, this.misses - 1) * 2)
  }

  get canOpenChute(): boolean {
    return this.mode === 'chute' && this.height < this.top + ABOVE.green
  }

  private getReady(): void {
    this.mode = 'ready'
    this.height = this.top + ABOVE.start
    this.column = undefined
    this.x = COLUMNS[this.maze.start]
    this.speed = this.sideSpeed = 0
    this.fuel = this.tank * CELL
  }

  /** The button went down or up. */
  press(down: boolean): News | undefined {
    this.holding = down && this.mode === 'fall'
    if (!down) return
    if (this.mode === 'ready') return this.go()
    if (this.canOpenChute) return this.openChute('chuteGood')
  }

  private go(): News {
    this.mode = this.air ? 'chute' : 'fall'
    this.speed = 1
    return 'go'
  }

  update(dt: number): News | undefined {
    if (this.mode === 'bounce') return this.bounce(dt)
    if (this.mode !== 'chute' && this.mode !== 'fall') return
    this.steer(dt)
    if (this.mode === 'chute') return this.drop(dt)
    return this.fall(dt)
  }

  private steer(dt: number): void {
    this.dizzy -= dt
    const column = this.dizzy > 0 ? nearestColumn(this.x) : this.column
    const want = column === undefined ? 0 : clamp((COLUMNS[column] - this.x) * 3, SIDE_SPEED)
    this.sideSpeed += clamp(want - this.sideSpeed, SIDE_PUSH * dt)
    this.x += this.sideSpeed * dt
  }

  private openChute(news: News): News {
    this.mode = 'fall'
    this.speed = CHUTE_SPEED
    this.chuteHolds = true
    return news
  }

  private drop(dt: number): News | undefined {
    this.speed = Math.min(FASTEST, this.speed + 1.2 * dt)
    this.height -= this.speed * dt
    if (this.height < this.top + ABOVE.late) return this.openChute('chuteLate')
  }

  private fall(dt: number): News | undefined {
    this.changeSpeed(dt)
    if (this.firing) this.fuel = Math.max(0, this.fuel - dt)
    this.height -= this.speed * dt
    if (this.height < this.top + ABOVE.chuteOff) this.chuteHolds = false
    const stone = this.stones.find((s) => this.touches(s))
    if (stone) return this.bump(stone)
    if (this.height <= 0) return this.touchDown()
  }

  private changeSpeed(dt: number): void {
    // Every miss makes him a bit lighter.
    const eased = this.pull * Math.max(0.55, 1 - this.misses * 0.12)
    // The parachute always brings him back to the same slow speed.
    const pull = this.chuteHolds ? (CHUTE_SPEED - this.speed) * 3 : eased
    // The engine never shoots him back up into space.
    const slowest = this.height > this.top + ABOVE.start - 2 ? 0.4 : -1.2
    const push = this.firing && this.speed > slowest ? THRUST : 0
    this.speed = Math.min(FASTEST, this.speed + (pull - push) * dt)
  }

  private touches({ x, y }: Stone): boolean {
    return (this.x - x) ** 2 + (this.height + BODY.middle - y) ** 2 < (STONE + BODY.size) ** 2
  }

  /** Bounces off, and loses some fuel. In a dead end there is nothing left to try, so the round is over. */
  private bump(stone: Stone): News {
    if (isDeadEnd(this.maze, this.x, this.height + BODY.middle)) return this.miss('deadEnd')
    this.fuel = Math.max(0, this.fuel - BUMP_CELLS * CELL)
    if (!this.fuel) return this.miss('noFuel')
    this.bounceOff(stone)
    return 'bump'
  }

  private bounceOff(stone: Stone): void {
    this.chuteHolds = false
    const [dx, dy] = [this.x - stone.x, this.height + BODY.middle - stone.y]
    const [right, up] = [dx, dy].map((d) => d / Math.hypot(dx, dy))
    this.x = stone.x + right * (STONE + BODY.size)
    this.height = stone.y - BODY.middle + up * (STONE + BODY.size)
    this.sideSpeed = right * 3
    this.speed = up > 0 ? (-up * this.pull * HOP_SECONDS) / 2 : 2
    this.dizzy = Math.abs(right) * DIZZY_SECONDS
  }

  private touchDown(): News {
    this.height = 0
    if (this.speed > this.safeSpeed) return this.miss(this.fuel ? 'tooFast' : 'noFuel')
    this.mode = 'landed'
    this.sideSpeed = 0
    return 'landed'
  }

  private miss(news: Miss): News {
    this.misses++
    this.mode = 'bounce'
    this.speed = this.sideSpeed = this.rise = 0
    this.chuteHolds = false
    this.fellAt = { x: this.x, height: this.height }
    return news
  }

  /** Boing! All the way back to the top. */
  private bounce(dt: number): News | undefined {
    this.rise += dt / BOUNCE_SECONDS
    const t = 1 - (1 - Math.min(1, this.rise)) ** 2
    this.x = this.fellAt.x + (COLUMNS[this.maze.start] - this.fellAt.x) * t
    this.height = this.fellAt.height + (this.top + ABOVE.start - this.fellAt.height) * t
    if (this.rise < 1) return
    this.getReady()
    return 'again'
  }
}

const PUSH_OFF = 3.1
const LONGEST_JUMP = 8
/** On the smallest moons he would really jump much higher than this, but then he would be only a dot. */
const HIGHEST_JUMP = 45

/**
 * He pushes off equally hard everywhere, so real gravity decides how high he goes.
 * Where the jump would last very long, he goes just as high, but faster.
 */
export function jumpOff(weight: number): { speed: number; pull: number } {
  const pull = Math.max(9.8 * weight, PUSH_OFF ** 2 / 2 / HIGHEST_JUMP)
  const faster = Math.max(1, (2 * PUSH_OFF) / pull / LONGEST_JUMP)
  return { speed: PUSH_OFF * faster, pull: pull * faster ** 2 }
}
