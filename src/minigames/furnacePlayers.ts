/** Pretend players for the star furnace. They only see what he sees. */
import { after, isWon, movesFrom, startOf, type Board, type Move, type State } from './furnaceBoard'
import { FurnaceMind, keyOf, realMoves } from './furnaceThinking'

/** Moves that this player likes equally well. */
export type Player = (board: Board, state: State, moves: Move[]) => Move[]

const some = (liked: Move[], all: Move[]): Move[] => (liked.length ? liked : all)
const squeezes = (board: Board, state: State, moves: Move[]): Move[] => moves.filter((move) => after(board, state, move)!.made.length)

/** Moves anything anywhere. */
export const guesser: Player = (_board, _state, moves) => moves

/** Squeezes whatever it can, and otherwise moves anything anywhere. */
export const grabber: Player = (board, state, moves) => some(squeezes(board, state, moves), moves)

/** The same, but it looks one step ahead: it makes room for the next squeeze. */
export const looker: Player = (board, state, moves) => {
  const now = squeezes(board, state, moves)
  if (now.length) return now
  return some(
    moves.filter((move) => {
      const next = after(board, state, move)!.state
      return isWon(board, next) || squeezes(board, next, movesFrom(board, next)).length
    }),
    moves,
  )
}

/** Knows the trick: like the looker, but it keeps the heavy pieces inside and the light ones outside. */
export const layerer: Player = (board, state, moves) => {
  const liked = looker(board, state, moves)
  const wrong = liked.map((move) => outOfOrder(after(board, state, move)!.state))
  return liked.filter((_, i) => wrong[i] === Math.min(...wrong))
}

/** How many pieces have a lighter one somewhere under them. */
const outOfOrder = ({ lanes }: State): number => lanes.flatMap((lane) => lane.filter((piece, i) => piece > Math.min(...lane.slice(0, i)))).length

/** Never goes where a red cross would be. */
export const careful = (player: Player): Player => {
  const minds = new WeakMap<Board, FurnaceMind>()
  return (board, state, moves) => {
    if (!minds.has(board)) minds.set(board, new FurnaceMind(board))
    return player(board, state, some(moves.filter((move) => minds.get(board)!.canWin(after(board, state, move)!.state)), moves))
  }
}

/** Exactly how likely this player is to win on one try. */
export function chance(board: Board, player: Player): number {
  const known = new Map<string, number>()
  const from = (state: State): number => {
    if (isWon(board, state)) return 1
    const key = keyOf(state)
    const old = known.get(key)
    if (old !== undefined) return old
    // Someone who taps anywhere also shuffles empty lanes around, but that only makes it worse.
    const moves = realMoves(board, state)
    const liked = moves.length ? player(board, state, moves) : []
    const odds = liked.reduce((sum, move) => sum + from(after(board, state, move)!.state), 0) / (liked.length || 1)
    known.set(key, odds)
    return odds
  }
  return from(startOf(board))
}
