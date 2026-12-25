import { MathUtils, Vector3, type Group } from 'three'
import type { SlingshotRules } from '../content/place'
import { planet } from '../world/planets'
import { Dots } from './slingDots'
import { near, STEP, whereAt, type Circle, type Level, type Point } from './slingGravity'
import { farWorld, Gate } from './slingModels'

/** How far behind the board the next world is. */
const DEPTH = 7
/** Things that are not in this level shrink to this size. */
const GONE = 0.001
const BLUE = '#1f8fff'
/** The moon in the middle of a moving gate. */
const RIDER = 0.5
/** The dots ahead of a moving gate show this many seconds of its way. */
const AHEAD = 2.4

/** Glides something part of the way to its place and size. */
export function glide(thing: Group, { x, y }: Point, z: number, size: number, part: number): void {
  thing.position.lerp(new Vector3(x, y, z), part)
  thing.scale.setScalar(MathUtils.lerp(thing.scale.x, size, part))
  thing.visible = thing.scale.x > 0.02
}

/** Everything that can be a moon. A moving gate has one in the middle, and it comes first. */
const moonsIn = ({ orbit, gate, moons }: Level): Circle[] => (orbit ? [{ ...gate, r: RIDER }, ...moons] : moons)

/** The rings, the moons and the next world. Each level puts them in other places. */
export class SlingPieces {
  readonly gate = new Gate()
  /** The ring that he has to go through first, in some levels. */
  readonly stop = new Gate(BLUE)
  readonly far: Group
  /** Seconds since he let go. Moons only move while a probe flies. */
  clock = 0
  private readonly moons: Group[]
  /** Where a moving gate is going. */
  private readonly ahead = new Dots('#fff6c9', 0.09, 0.3, true, 0.9)
  private level!: Level
  /** Which moon comes first, so that each level shows other ones. */
  private firstMoon = 0
  private showFar = false

  constructor(board: Group, { moons, onward }: SlingshotRules) {
    this.moons = moons.map((id) => planet(id).group)
    this.far = farWorld(onward.ball, onward.ring)
    board.add(this.gate.group, this.stop.group, this.far, ...this.moons, this.ahead.mesh)
  }

  setLevel(level: Level, firstMoon: number, showFar: boolean): void {
    // The gate rides with the first moon, and the second one is closer to the planet, like Europa and Io.
    Object.assign(this, { level, firstMoon: level.orbit ? 0 : firstMoon, showFar, clock: 0 })
    this.gate.open = !level.stop
    this.showWay(level)
  }

  private showWay(level: Level): void {
    if (!level.orbit) return this.ahead.hide()
    const way = Array.from({ length: AHEAD / STEP }, (_, i) => whereAt(level, level.gate, i * STEP))
    this.ahead.show(way.filter((spot) => near(spot, level.gate) > level.gate.r + 0.2))
  }

  /** The next world waits behind the last gate, and a moving gate has a moon in it. */
  get destination(): Vector3 | undefined {
    return this.showFar ? this.far.position : this.level.orbit && this.gate.group.position
  }

  /** On a tall screen the board is turned, but worlds stay upright. */
  keepUpright(turned: number): void {
    for (const world of [this.far, ...this.moons]) world.rotation.z = -turned
  }

  update(dt: number): void {
    for (const ring of [this.gate, this.stop]) ring.update(dt)
  }

  /** Moves everything toward where it belongs. The camera is this far `away`. */
  settle(part: number, away: number): void {
    const { gate, stop } = this.level
    this.place(this.gate.group, gate, part)
    glide(this.stop.group, stop ?? this.stop.group.position, 0, stop?.r ?? GONE, part)
    // Seen through the last gate, so it must be farther from the middle than the gate.
    const spread = 1 + DEPTH / away
    glide(this.far, { x: gate.x * spread, y: gate.y * spread }, -DEPTH, this.showFar ? 0.45 * spread : GONE, part)
    this.settleMoons(part)
  }

  private settleMoons(part: number): void {
    const inLevel = moonsIn(this.level)
    for (const [i, group] of this.moons.entries()) {
      const moon = inLevel[MathUtils.euclideanModulo(i - this.firstMoon, this.moons.length)]
      if (moon) this.place(group, moon, part)
      else glide(group, group.position, -3, GONE, part)
    }
  }

  /** What gravity moves is always exactly where it should be. The rest glides. */
  private place(group: Group, thing: Circle, part: number): void {
    const moving = this.level.orbit && this.clock > 0
    glide(group, whereAt(this.level, thing, this.clock), 0, thing.r, moving ? 1 : part)
  }
}
