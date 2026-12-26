import { MathUtils } from 'three'
import { aimAt, apart, bearing, moonAt, probeAt, type Board } from './flybyBoard'
import type { Shot } from './flybyPlan'

/** Seconds from one stop to the next, and how long the robot shows each picture. */
const LEG = 0.95
const LOOK = 0.75

/** Plays one flight past Pluto: the robot turns toward every picture, takes it, and goes on. */
export class FlybyFlight {
  /** Where the robot is: 0 at the first stop. In between, it is a fraction. */
  at = 0
  /** Which way its camera points, in degrees. */
  aim: number
  /** It is past the last stop. */
  over = false
  private clock = -0.6
  private next = 0
  private look = 0

  constructor(
    private readonly board: Board,
    readonly shots: Shot[],
  ) {
    this.aim = this.aimOf(shots[0])
  }

  /** Gives back the picture that it takes right now, if any. */
  update(dt: number): Shot | undefined {
    // The robot never stops, but it looks a bit slower while it shows a picture.
    this.look -= dt
    if (this.look > 0) return
    const last = this.board.stops - 1
    const legs = dt / LEG
    this.clock += legs
    this.at = MathUtils.clamp(this.clock, 0, last)
    const shot = this.shots[this.next]
    if (!shot) return void (this.over = this.clock >= last + 0.4)
    this.turn(shot, legs)
    return this.at >= shot.stop ? this.snap(shot) : undefined
  }

  /** The robot turns as fast as it can. If that is not fast enough, the picture is blurry. */
  private turn(shot: Shot, legs: number): void {
    const want = this.aimOf(shot)
    const off = apart(want, this.aim)
    const most = Math.min(this.board.turn, 180) * legs
    this.aim = off <= most ? want : this.aim + most * (apart(this.aim + most, want) < off ? 1 : -1)
  }

  private snap(shot: Shot): Shot {
    this.next++
    this.look = LOOK
    this.at = shot.stop
    if (shot.trouble !== 'blurry') this.aim = this.aimOf(shot)
    return shot
  }

  private aimOf({ aimed, stop }: Shot): number {
    return aimAt(this.board, aimed, stop)
  }
}

/** What hid the moon: Charon, if it is in the way, or Pluto. */
export function inFrontOf(board: Board, { aimed, stop }: Shot): 'charon' | 'heart' {
  const toCharon = bearing(probeAt(board, stop), moonAt(board, 'charon', stop))
  return aimed !== 'charon' && apart(toCharon, aimAt(board, aimed, stop)) < 14 ? 'charon' : 'heart'
}
