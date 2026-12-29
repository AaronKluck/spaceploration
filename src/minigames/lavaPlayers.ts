/** Pretend players for the lava stones. They only see what he sees. */
import { after, hopsFrom, isWon, startOf, waiting, type Board, type Hop, type State } from './lavaBoard'
import { hopsToGo, isTrap, keyOf } from './lavaThinking'

/** Hops that this player likes equally well. */
export type Player = (board: Board, state: State, hops: Hop[]) => Hop[]

export const guesser: Player = (_board, _state, hops) => hops

/** Always goes to the nearest little one, and does not look at what sinks. */
export const runner: Player = (board, state, hops) => {
  const far = hops.map((hop) => {
    const next = after(board, state, hop)
    return waiting(board, next).length < waiting(board, state).length || isWon(board, next) ? 0 : 1 + hopsToGo(board, next)
  })
  return hops.filter((_, i) => far[i] === Math.min(...far))
}

const safe = (board: Board, state: State, hops: Hop[]): Hop[] => {
  const fine = hops.filter((hop) => !isTrap(board, state, hop))
  return fine.length ? fine : hops
}

/** Hops anywhere, but never where a red cross would be. */
export const dodger: Player = (board, state, hops) => safe(board, state, hops)

/** Goes to the nearest little one, and never where a red cross would be. */
export const looker: Player = (board, state, hops) => runner(board, state, safe(board, state, hops))

/** The same, but when two hops are just as good, it takes the lonely stone: the one with the fewest others next to it. */
export const loner: Player = (board, state, hops) => {
  const liked = looker(board, state, hops)
  const others = liked.map((hop) => hopsFrom(board, after(board, state, hop)).length)
  return liked.filter((_, i) => others[i] === Math.min(...others))
}

/** Exactly how likely this player is to win on one try. */
export function chance(board: Board, player: Player): number {
  const known = new Map<number, number>()
  const from = (state: State): number => {
    if (isWon(board, state)) return 1
    const key = keyOf(state)
    const old = known.get(key)
    if (old !== undefined) return old
    const hops = hopsFrom(board, state)
    const liked = hops.length ? player(board, state, hops) : []
    const odds = liked.reduce((sum, hop) => sum + from(after(board, state, hop)), 0) / (liked.length || 1)
    known.set(key, odds)
    return odds
  }
  return from(startOf(board))
}
