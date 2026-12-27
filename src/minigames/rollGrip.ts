import { MathUtils } from 'three'
import type { Way } from './rollBoard'

export const QUARTER = Math.PI / 2
/** He sees where things would land once he has turned it this far. */
const PEEK = 0.2
/** Letting go beyond this really turns it. */
const ENOUGH = 0.72

/** His finger on the wheel. The wheel follows it for a quarter turn and stops there, however far the finger goes around. */
export class RollGrip {
  /** How far he has turned the wheel, never more than a quarter. To the right is less than nothing. */
  turned = 0

  /** `last` is the angle of his finger around the middle, or nothing while it is too close to the middle to tell. */
  constructor(private last: number | undefined) {}

  /** Adds up small steps, because after half a circle the short way from where he began is the other way around. */
  follow(now: number | undefined): void {
    if (now !== undefined && this.last !== undefined) {
      const step = MathUtils.euclideanModulo(now - this.last + Math.PI, Math.PI * 2) - Math.PI
      this.turned = MathUtils.clamp(this.turned + step, -QUARTER, QUARTER)
    }
    this.last = now
  }

  /** The way he is turning it, once it is far enough to show what would happen. */
  get peeks(): Way | undefined {
    return this.beyond(PEEK)
  }

  /** The way it turns if he lets go now, or nothing if it rolls back. */
  get turns(): Way | undefined {
    return this.beyond(ENOUGH)
  }

  private beyond(far: number): Way | undefined {
    if (Math.abs(this.turned) < far) return undefined
    return this.turned < 0 ? 'right' : 'left'
  }
}
