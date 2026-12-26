import { MathUtils } from 'three'

const SECONDS = 1.1

/** Turns the rings to where they will be next when he switches it on, and back again when he switches it off. */
export class RingPeek {
  isOn = false
  private way = 0

  /** Moves on, and says how far the rings are turned: from 0 to 1. */
  update(dt: number): number {
    this.way = MathUtils.clamp(this.way + (this.isOn ? dt : -dt) / SECONDS, 0, 1)
    return MathUtils.smootherstep(this.way, 0, 1)
  }

  /** True once the rings are where he wants them. */
  get isThere(): boolean {
    return this.way === (this.isOn ? 1 : 0)
  }
}
