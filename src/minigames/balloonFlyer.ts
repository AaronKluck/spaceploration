import { Group, MathUtils, Vector3, type Object3D, type Scene } from 'three'
import type { World } from '../content/place'
import { play } from '../core/sound'
import { balloon, type Balloon } from '../world/balloon'
import type { Puffs } from '../world/effects'
import { explorer } from '../world/props'
import type { Ending, Spot } from './balloonCourse'
import { playEnd, type End } from './balloonEnds'
import { glowWhenHot } from './balloonProps'
import type { BalloonView } from './balloonView'

/** Seconds to rise or sink one step, and to ride the wind for one stretch, however far that is. */
const [CLIMB, STRETCH] = [0.45, 1.5]
const LOAD = 0.62
/** How much room it takes, from the robot's feet to the top of the bag, and how far its middle is above the robot's head. */
const [WIDE, HIGH, MIDDLE] = [0.92, 1.75, 0.3]
const CONFETTI = ['#ffc21f', '#e8402f', '#2f7de1', '#5fc256']

/** The robot under its balloon: how it flies, and how the ride ends. */
export class BalloonFlyer {
  /** Where it is now. It can be between two spots. */
  readonly spot: Spot = { col: 0, row: 0 }
  /** Set once the ride is over, with the seconds since then. */
  end?: End
  private readonly balloon: Balloon
  private readonly buddy: Object3D
  private readonly glow: (heat: number) => void
  private steps: { to: Spot; seconds: number }[] = []
  private stepAge = 0
  private from: Spot = this.spot
  private arrive: (spot: Spot) => void = () => undefined
  private done: () => void = () => undefined
  private clock = 0
  private lean = 0
  private red = 0
  private fill = 1

  constructor(
    scene: Scene,
    private readonly view: BalloonView,
    private readonly puffs: Puffs,
    world: World,
  ) {
    this.buddy = explorer(world.explorer)
    this.buddy.scale.setScalar(LOAD)
    this.buddy.position.y = -0.9 * LOAD + 0.02
    this.glow = glowWhenHot(this.buddy)
    this.balloon = balloon(this.buddy)
    scene.add(this.group)
  }

  get group(): Group {
    return this.balloon.group
  }

  /** Whatever it carries hangs here, next to the robot. */
  get load(): Object3D {
    return this.buddy
  }

  /** Whole again, and ready to fly. */
  reset(): void {
    this.end = undefined
    this.group.rotation.set(0, 0, 0)
  }

  /** Flies along these spots. Calls `arrive` at each one, and `done` after the last. */
  follow(path: Spot[], arrive: (spot: Spot) => void, done: () => void): void {
    const start = { ...this.spot }
    const climbs = path.map(({ row }, i) => row !== (path[i - 1] ?? start).row)
    const wind = climbs.filter((up) => !up).length
    this.steps = path.map((to, i) => ({ to, seconds: climbs[i] ? CLIMB : STRETCH / wind }))
    this.stepAge = 0
    Object.assign(this, { from: start, arrive, done })
    if (climbs[0]) this.hiss(path[0].row > start.row)
  }

  /** Gas goes into the bag at the bottom, or out at the top. */
  private hiss(up: boolean): void {
    play('puff')
    const at = this.group.position.clone().add(new Vector3(0, (up ? 0.25 : 1.25) * this.group.scale.y, 0.2))
    this.puffs.burst(at, 10, 1.4, 0.22, ['#ffffff', '#d9c8ff'], 0.8)
  }

  finish(how: Ending, docked: boolean): void {
    const from = this.group.position.clone()
    this.end = { how, age: 0, from, docked }
    if (how === 'storm') play('puff')
    if (how === 'hot') {
      play('boing')
      this.puffs.burst(from, 30, 3.2, 0.5, ['#ffffff', '#ffd9b0'], 1.3)
    }
    if (docked) this.puffs.burst(from, 30, 3.5, 0.3, CONFETTI, 1.4)
  }

  /** `heat` goes from 0 to 1. */
  update(dt: number, heat: number): void {
    this.clock += dt
    const before = this.spot.col
    this.move(dt)
    this.swing(dt, this.spot.col - before)
    this.float()
    if (this.end) this.end.age += dt
    // Gas swells where the air is thin.
    const full = (this.end && playEnd(this.end, this.group, this.view, this.puffs)) ?? 0.84 + 0.08 * this.spot.row
    this.fill = MathUtils.damp(this.fill, full, 6, dt)
    this.balloon.bag.scale.setScalar(this.fill)
    this.warm(dt, this.end?.how === 'hot' ? 1.4 : heat)
  }

  private move(dt: number): void {
    if (!this.steps.length) return
    this.stepAge += dt
    while (this.steps.length && this.stepAge >= this.steps[0].seconds) this.reach()
    if (!this.steps.length) return this.done()
    const [{ to, seconds }] = this.steps
    const t = this.stepAge / seconds
    this.spot.col = MathUtils.lerp(this.from.col, to.col, t)
    this.spot.row = MathUtils.lerp(this.from.row, to.row, t)
  }

  private reach(): void {
    const { to, seconds } = this.steps.shift()!
    this.stepAge -= seconds
    this.from = to
    Object.assign(this.spot, to)
    this.arrive(to)
  }

  /** The robot hangs back when the wind takes the balloon. */
  private swing(dt: number, moved: number): void {
    const speed = dt ? moved / dt : 0
    this.lean = MathUtils.damp(this.lean, MathUtils.clamp(speed * 0.06, -0.3, 0.3), 5, dt)
    this.buddy.rotation.z = -this.lean + Math.sin(this.clock * 1.7) * 0.05
    this.buddy.rotation.y = 0.35 + Math.sin(this.clock * 0.8) * 0.15
    this.group.rotation.z = this.lean * 0.4
  }

  private float(): void {
    const { view, group, spot } = this
    const size = view.snug(WIDE, HIGH)
    view.at(spot.col, spot.row, group.position, 0.4)
    group.position.y += (Math.sin(this.clock * 1.4) * 0.03 - MIDDLE) * size
    group.scale.setScalar(size)
  }

  private warm(dt: number, heat: number): void {
    this.red = MathUtils.damp(this.red, heat * (0.55 + 0.15 * Math.sin(this.clock * 6)), 5, dt)
    this.glow(this.red)
    if (Math.random() < dt * heat * (this.end ? 40 : 7.5)) this.steam()
  }

  private steam(): void {
    const off = () => Math.random() - 0.5
    const at = this.group.position.clone().add(new Vector3(off() * 0.3, -0.1, 0.4))
    this.puffs.add(at, new Vector3(off() * 0.8, 1.6, 0.2), 0.24 * this.view.size, 0.8)
  }
}
