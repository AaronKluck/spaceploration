import { MathUtils } from 'three'
import type { Way } from './rollBoard'

export const QUARTER = Math.PI / 2
/** He sees where things would land once he has turned it this far. */
const PEEK = 0.2
/** Letting go beyond this really turns it. */
const ENOUGH = 0.72
/** When he turns it back, it catches where it began. His finger has to go this much farther to turn it the other way. */
export const CATCH = 0.65

/** His finger on the wheel. The wheel follows it for a quarter turn and stops there, however far the finger goes around. */
export class RollGrip {
  /** How far his finger has pulled, never more than a quarter. To the right is less than nothing. */
  private pulled = 0
  /** The side he has turned it to, 1 or -1. Nothing until he has gone far enough to mean it. */
  private side = 0

  /** `last` is the angle of his finger around the middle, or nothing while it is too close to the middle to tell. */
  constructor(private last: number | undefined) {}

  /** Adds up small steps, because after half a circle the short way from where he began is the other way around. */
  follow(now: number | undefined): void {
    if (now !== undefined && this.last !== undefined) {
      const step = MathUtils.euclideanModulo(now - this.last + Math.PI, Math.PI * 2) - Math.PI
      this.pull(step)
    }
    this.last = now
  }

  /** How far the wheel has turned. It stays where it began while his finger is only a little past that. */
  get turned(): number {
    return this.pulled * this.side < 0 ? 0 : this.pulled
  }

  /** The way he is turning it, once it is far enough to show what would happen. */
  get peeks(): Way | undefined {
    return this.beyond(PEEK)
  }

  /** The way it turns if he lets go now, or nothing if it rolls back. */
  get turns(): Way | undefined {
    return this.beyond(ENOUGH)
  }

  private pull(step: number): void {
    this.pulled = MathUtils.clamp(this.pulled + step, -QUARTER, QUARTER)
    if (!this.side && this.peeks) this.side = Math.sign(this.pulled)
    const past = -this.pulled * this.side
    if (past <= CATCH) return
    this.side *= -1
    this.pulled = this.side * (past - CATCH)
  }

  private beyond(far: number): Way | undefined {
    if (Math.abs(this.turned) < far) return undefined
    return this.turned < 0 ? 'right' : 'left'
  }
}
