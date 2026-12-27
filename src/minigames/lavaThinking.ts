import { after, cutOff, hopsFrom, isWon, waiting, type Board, type Hop, type State } from './lavaBoard'

/** Remembers what it has worked out about one board. */
export class LavaMind {
  private readonly known = new Map<number, boolean>()

  constructor(readonly board: Board) {}

  /** Can he still win from here? */
  canWin(state: State): boolean {
    if (isWon(this.board, state)) return true
    const key = keyOf(state)
    const old = this.known.get(key)
    if (old !== undefined) return old
    const can = !cutOff(this.board, state).length && hopsFrom(this.board, state).some((hop) => this.canWin(after(this.board, state, hop)))
    this.known.set(key, can)
    return can
  }

  /** One way to win from here. */
  way(state: State): Hop[] {
    if (isWon(this.board, state)) return []
    const hop = hopsFrom(this.board, state).find((one) => this.canWin(after(this.board, state, one)))
    return hop ? [hop, ...this.way(after(this.board, state, hop))] : []
  }
}

export const keyOf = ({ at, up }: State): number => at * 2 ** 31 + up

/** Hopping there cuts something off at once. */
export const isTrap = (board: Board, state: State, hop: Hop): boolean => {
  const next = after(board, state, hop)
  return !isWon(board, next) && (cutOff(board, next).length > 0 || !hopsFrom(board, next).length)
}

/** How many hops it is to the nearest little one, or home if he has them all. */
export function hopsToGo(board: Board, state: State): number {
  const goals = waiting(board, state)
  const wanted = new Set(goals.length ? goals : [board.home])
  let edge = [state.at]
  const seen = new Set(edge)
  for (let far = 0; edge.length; far++) {
    if (edge.some((i) => wanted.has(i))) return far
    edge = edge.flatMap((from) => board.hops[from].map(({ to }) => to)).filter((to) => !seen.has(to) && (wanted.has(to) || (to !== board.home && board.bits[to].some((bit) => state.up & bit))) && !!seen.add(to))
  }
  return Infinity
}
