import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { START_HEIGHT, type Landing } from './landRules'

const FIELD_OF_VIEW = 40
/** How much of the picture's half height fits at a distance of 1. */
const VIEW = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2))

/** High up, it follows the lander. Close to the ground, it frames the landing spot. */
export class LandCamera {
  readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 500)
  private readonly look = new Vector3(0, START_HEIGHT, 0)
  private readonly wantLook = new Vector3()
  private distance = 15

  /** `sides` is how far to each side must stay in view, if he can steer. */
  constructor(private readonly sides = 0) {}

  update({ mode, height, x }: Landing, jump: number, dt: number): void {
    const landed = mode === 'landed'
    // Follow a very high jump, and back up to keep the ground in view too.
    const high = Math.max(0, jump - 4)
    if (landed) this.wantLook.set(x + 1, 1.7 + jump * 0.35 + high * 0.15, 0)
    else this.wantLook.set(0, height * 0.86 + 1.6, 0)
    this.look.lerp(this.wantLook, 1 - Math.exp(-5 * dt))
    const near = landed ? 9 + high * 2 : 11 + Math.min(6, height * 0.5)
    const wide = landed ? 0 : this.sides / VIEW / this.camera.aspect
    const want = Math.max(near / MathUtils.clamp(this.camera.aspect, 0.6, 1), wide)
    this.distance = MathUtils.damp(this.distance, want, 2.5, dt)
    this.aim(landed ? 0 : 0.1)
  }

  /** Turns a place along the ground into a spot on the screen, and back. */
  screenAt = (x: number): number => (((x - this.look.x) / this.halfWidth + 1) / 2) * innerWidth
  placeAt = (screenX: number): number => this.look.x + ((screenX / innerWidth) * 2 - 1) * this.halfWidth

  private get halfWidth(): number {
    return this.distance * VIEW * this.camera.aspect
  }

  /** `lift` raises the picture, to keep the landing spot above the button. */
  private aim(lift: number): void {
    this.camera.position.set(this.look.x, this.look.y + this.distance * 0.16, this.distance)
    this.camera.lookAt(this.look)
    this.camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * lift, innerWidth, innerHeight)
  }
}
