import type { Move } from './roverRules'

/** The moves he picked, and where the next one goes. */
export class RoverPlan {
  readonly moves: Move[] = []
  /** Between 0 and the number of moves. */
  cursor = 0
  /** The move that went wrong last time. Any change to the plan clears it. */
  bad?: number

  add(move: Move): void {
    this.moves.splice(this.cursor++, 0, move)
    this.bad = undefined
  }

  /** The next move goes in the gap, so he can swap a move, or squeeze one in. */
  take(index: number): void {
    this.moves.splice(index, 1)
    this.cursor = index
    this.bad = undefined
  }

  toEnd(): void {
    this.cursor = this.moves.length
  }
}
