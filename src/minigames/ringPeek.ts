import { MathUtils } from 'three'

const THERE_SECONDS = 1.1
const BACK_SECONDS = 0.95
/** After a quick tap, the rings still stay turned this long. */
const LEAST_LOOK = 1.3

/** Turns the rings to where they will be next, for as long as he holds the button, and then back again. */
export class RingPeek {
  held = true
  private way = 0
  private looked = 0

  /** Moves on, and says how far the rings are turned: from 0 to 1. */
  update(dt: number): number {
    const stays = this.held || this.looked < LEAST_LOOK
    this.way = MathUtils.clamp(this.way + (stays ? dt / THERE_SECONDS : -dt / BACK_SECONDS), 0, 1)
    if (this.way === 1) this.looked += dt
    return MathUtils.smootherstep(this.way, 0, 1)
  }

  get isOver(): boolean {
    return this.way === 0
  }
}
