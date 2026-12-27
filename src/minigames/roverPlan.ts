import type { Move } from './roverRules'

/** The moves he picked. The next one always goes at the end. */
export class RoverPlan {
  readonly moves: Move[] = []
  /** The move that goes wrong, if he can see that by now. Any change to the plan clears it. */
  bad?: number

  add(move: Move): void {
    this.moves.push(move)
    this.bad = undefined
  }

  /** Takes out a move, and every move after it. */
  take(index: number): void {
    this.moves.splice(index)
    this.bad = undefined
  }
}
