import { after, isWon, movesFrom, startOf, type Board, type Move, type State } from './furnaceBoard'

/** Lanes can trade places without changing anything. */
export const keyOf = ({ lanes, heat, burps }: State): string => `${lanes.map((lane) => lane.join('')).sort().join(' ')}/${heat}/${burps}`

/** Moves that do not only trade the places of two lanes. */
export function realMoves(board: Board, state: State): Move[] {
  const free = state.lanes.findIndex((lane) => !lane.length)
  return movesFrom(board, state).filter(({ from, to }) => to === 'out' || state.lanes[to].length || (to === free && state.lanes[from].length > 1))
}

/** Remembers what it has worked out about one star. */
export class FurnaceMind {
  private readonly known = new Map<string, boolean>()

  constructor(readonly board: Board) {}

  /** Can he still win from here? */
  canWin(state: State): boolean {
    if (isWon(this.board, state)) return true
    const key = keyOf(state)
    const old = this.known.get(key)
    if (old !== undefined) return old
    const can = realMoves(this.board, state).some((move) => this.canWin(after(this.board, state, move)!.state))
    this.known.set(key, can)
    return can
  }

  /** Nothing moves anymore. Or the flames are gone, and the squeezes that are left can't win: then he would drag pieces around, and they would all jump back. */
  isStuck(state: State): boolean {
    return !movesFrom(this.board, state).length || (!state.heat && !this.canWin(state))
  }

  /** The next move of a way that wastes no heat. */
  best(state: State): Move | undefined {
    for (let heat = 0; heat <= state.heat; heat++) if (this.canWin({ ...state, heat })) return this.way({ ...state, heat })[0]
    return undefined
  }

  /** One way to win from here. */
  way(state: State): Move[] {
    if (isWon(this.board, state)) return []
    const move = realMoves(this.board, state).find((one) => this.canWin(after(this.board, state, one)!.state))
    return move ? [move, ...this.way(after(this.board, state, move)!.state)] : []
  }
}

/** The least heat that is enough, or nothing if `most` is not. */
export function heatFor(board: Board, most: number): number | undefined {
  for (let heat = 0; heat <= most; heat++) if (new FurnaceMind({ ...board, heat }).canWin(startOf({ ...board, heat }))) return heat
  return undefined
}
