import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { Landing } from './landRules'

const FIELD_OF_VIEW = 40
/** Beyond the far side of the sky, even when the camera backs up. */
const FARTHEST = 1200
/** How much of the picture's half height fits at a distance of 1. */
const VIEW = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2))
/** The cliff must always fit from side to side. */
const SIDES = 9

/** Keeps the lander and everything below it in view, so he can plan. Then it frames the landing spot. */
export class LandCamera {
  readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, FARTHEST)
  private readonly look = new Vector3()
  private readonly wantLook = new Vector3()
  private distance = 0

  update(landing: Landing, jump: number, dt: number): void {
    const want = landing.mode === 'landed' ? this.frameLanded(landing.x, jump) : this.frameWay(landing.height)
    // Start in the right place, then move smoothly.
    const first = !this.distance
    this.distance = first ? want : MathUtils.damp(this.distance, want, 2.5, dt)
    this.look.lerp(this.wantLook, first ? 1 : 1 - Math.exp(-4 * dt))
    this.camera.position.set(this.look.x, this.look.y + this.distance * 0.12, this.distance)
    this.camera.lookAt(this.look)
  }

  /** Turns a place along the cliff into a spot on the screen, and back. */
  screenAt = (x: number): number => (((x - this.look.x) / this.halfWidth + 1) / 2) * innerWidth
  placeAt = (screenX: number): number => this.look.x + ((screenX / innerWidth) * 2 - 1) * this.halfWidth

  private get halfWidth(): number {
    return this.distance * VIEW * this.camera.aspect
  }

  /** Room is left at the top for the speech bubble, and at the bottom for the controls. */
  private frameWay(height: number): number {
    const tall = this.camera.aspect < 1
    const [above, below] = tall ? [0.27, 0.25] : [0.16, 0.13]
    const needed = Math.max(11, height + 3.5) / (1 - above - below)
    const distance = Math.max(needed / 2, SIDES / this.camera.aspect) / VIEW
    const all = distance * VIEW * 2
    this.wantLook.set(0, all * (0.5 - below), 0)
    return distance
  }

  /** Follows a very high jump, and backs up to keep the ground in view too. */
  private frameLanded(x: number, jump: number): number {
    const high = Math.max(0, jump - 4)
    this.wantLook.set(x + 1, 1.7 + jump * 0.35 + high * 0.15, 0)
    return (9 + high * 2) / MathUtils.clamp(this.camera.aspect, 0.6, 1)
  }
}
