/** Which way a world is turned. Nothing here is drawn, so it can be tested. */
import { Euler, Quaternion, Vector2, Vector3 } from 'three'
import { latLon } from '../world/features'
import type { World } from '../world/worlds'

const UP = new Vector3(0, 1, 0)
/** From the world toward him. */
const FRONT = new Vector3(0, 0, 1)
/** How far the world turns for each pixel, in radians. */
const PER_PIXEL = 0.006
const DRIFT = 0.06

/** The way a world is turned when he first sees it up close. */
export function firstTurn({ lean, tilt, above }: World, face: number): Turn {
  return lean === undefined ? new Turn(latLon(0, face), 0, 0, above) : new Turn(latLon(0, face), tilt, lean, above)
}

/** Drags always turn the world the way he sees them, so he can keep going over the poles and back up the other side. */
export class Turn {
  readonly now = new Quaternion()
  /** While his finger is on it, it only moves with his finger. */
  held = false
  private aim: Quaternion | null = null
  /** How fast it is still going after a flick: sideways and up or down. */
  private readonly speed = new Vector2()

  /** A world that lies on its side has a big `tilt`, and its upper end leans toward us or away. */
  constructor(front: Vector3, tilt = 0, lean = 0, above = 0.1) {
    // North up, usually seen from a little above.
    this.now.setFromAxisAngle(UP, Math.atan2(front.z, front.x) - Math.PI / 2)
    this.now.premultiply(new Quaternion().setFromEuler(new Euler(0, lean, tilt)))
    this.roll(0, above)
  }

  /** The direction from the world's center to the spot facing him. */
  get middle(): Vector3 {
    return FRONT.clone().applyQuaternion(this.now.clone().invert())
  }

  drag(dx: number, dy: number, coast: boolean): void {
    this.aim = null
    this.roll(dx * PER_PIXEL, dy * PER_PIXEL)
    this.speed.set(dx, dy).multiplyScalar(coast ? 0.25 : 0)
  }

  /** Brings a spot to the middle, the short way. */
  toward(at: Vector3): void {
    const seen = at.clone().normalize().applyQuaternion(this.now)
    this.aim = new Quaternion().setFromUnitVectors(seen, FRONT).multiply(this.now)
  }

  /** Which way he has to go on the screen to get from the middle to this spot: 0 is right, and a quarter turn is up. */
  wayTo(at: Vector3): number {
    const seen = at.clone().applyQuaternion(this.now)
    return Math.atan2(seen.y, seen.x)
  }

  /** Spins like a top, for a silly ending. */
  whirl(): void {
    this.aim = null
    this.speed.set(16, 0)
  }

  /** `idle` lets it turn slowly on its own axis. */
  update(dt: number, idle: boolean): void {
    // If he stops before letting go, there is no flick.
    if (this.held) return void this.speed.multiplyScalar(Math.exp(-12 * dt))
    if (this.aim) return void this.now.slerp(this.aim, 1 - Math.exp(-4 * dt))
    this.roll(this.speed.x * dt, this.speed.y * dt)
    this.speed.multiplyScalar(Math.exp(-2.5 * dt))
    if (idle) this.now.multiply(new Quaternion().setFromAxisAngle(UP, DRIFT * dt))
  }

  private roll(sideways: number, down: number): void {
    const axis = new Vector3(down, sideways, 0)
    const angle = axis.length()
    if (angle) this.now.premultiply(new Quaternion().setFromAxisAngle(axis.divideScalar(angle), angle)).normalize()
  }
}
