import { Group, MathUtils, type Raycaster } from 'three'
import type { World } from '../content/places'
import { Flame } from '../world/effects'
import { explorer, parachute } from '../world/props'
import { jumpOff, type Landing } from './landRules'
import { landerModel } from './landScenery'

/** A bit smaller than life, to fit through the holes. */
const SIZE = 0.82
const CHUTE_SIZE = 1.4
/** Where the parachute hangs, and how long it is still seen after it lets go. */
const CHUTE_ABOVE = 2.6 * SIZE
const DRIFT_SECONDS = 4

/** The lander you see: it follows the rules, with fire, a parachute and a tumble when it bounces. */
export class LanderActor {
  readonly group = new Group()
  private readonly flame = new Flame(1.1)
  /** Not part of the lander, so it can drift away on its own. */
  readonly chute = parachute()
  /** From 0, packed away, to 1, wide open. */
  private chuteOpen = 0
  /** For how many seconds it has been drifting away. */
  private chuteAway = 0
  private spin = 0
  private tumbled = 0
  private tilt = 0
  private clock = 0

  constructor() {
    this.group.scale.setScalar(SIZE)
    this.flame.group.position.y = 0.55
    this.group.add(landerModel(), this.flame.group)
  }

  openChute(): void {
    this.chuteOpen = 0.01
    this.chuteAway = 0
  }

  /** Spins head over heels. */
  tumble(): void {
    this.spin = 9
  }

  reset(): void {
    this.chuteOpen = this.spin = this.tumbled = 0
  }

  update(landing: Landing, dt: number): void {
    this.clock += dt
    const sway = landing.mode === 'ready' ? Math.sin(this.clock * 1.4) * 0.2 : 0
    this.spin *= Math.exp(-0.6 * dt)
    this.tumbled += this.spin * dt
    // It leans into a turn.
    this.tilt = MathUtils.damp(this.tilt, landing.sideSpeed * -0.07, 8, dt)
    this.group.rotation.z = this.tumbled + this.tilt
    this.group.position.set(landing.x + sway, landing.height, this.inFront(landing, dt))
    this.flame.power(landing.firing ? 1 : 0)
    this.showChute(landing, dt)
  }

  /** On the way back up, it flies in front of the cliff instead of through it. */
  private inFront({ mode }: Landing, dt: number): number {
    return MathUtils.damp(this.group.position.z, mode === 'bounce' ? 5 : 0, 5, dt)
  }

  private showChute({ chuteHolds }: Landing, dt: number): void {
    if (this.chuteOpen) this.chuteOpen = Math.min(1, this.chuteOpen + dt * 3)
    if (this.chuteOpen && !chuteHolds) this.chuteAway += dt
    this.chute.visible = this.chuteOpen > 0 && this.chuteAway < DRIFT_SECONDS
    this.chute.scale.setScalar(CHUTE_SIZE * SIZE * Math.max(0.01, this.chuteOpen))
    if (chuteHolds) this.wearChute()
    else this.driftAway(dt)
  }

  private wearChute(): void {
    this.chute.position.set(0, CHUTE_ABOVE, 0).applyQuaternion(this.group.quaternion).add(this.group.position)
    this.chute.quaternion.copy(this.group.quaternion)
  }

  /** The wind carries the parachute to the nearest side, in front of the cliff. */
  private driftAway(dt: number): void {
    const side = this.chute.position.x < 0 ? -1 : 1
    this.chute.position.x += side * 4 * dt
    this.chute.position.y -= 1.5 * dt
    this.chute.position.z += 1.5 * dt
    this.chute.rotation.z = MathUtils.damp(this.chute.rotation.z, side * -0.6, 2, dt)
  }
}

/** The astronaut or robot who climbs out after a landing, and jumps when tapped. */
export class Jumper {
  readonly body: Group
  /** How high he is right now. */
  height = 0
  private speed = 0
  private clock = 0
  private readonly leap: ReturnType<typeof jumpOff>

  constructor({ weight, explorer: who }: World) {
    this.body = explorer(who)
    this.leap = jumpOff(weight)
    this.body.visible = false
  }

  climbOut(x: number): void {
    this.body.visible = true
    this.body.position.set(x + 1.7, 0, 2)
  }

  touchedBy = (ray: Raycaster): boolean => this.body.visible && ray.intersectObject(this.body, true).length > 0

  /** False if he is already in the air. */
  jump(): boolean {
    if (this.height > 0) return false
    this.speed = this.leap.speed
    this.height = 0.001
    return true
  }

  /** True at the moment his feet touch the ground again. */
  update(dt: number): boolean {
    this.clock += dt
    this.body.rotation.y = 0.2 + Math.sin(this.clock * 1.2) * 0.25
    if (this.height === 0) return false
    this.speed -= this.leap.pull * dt
    this.height = this.body.position.y = Math.max(0, this.height + this.speed * dt)
    return this.height === 0
  }
}
