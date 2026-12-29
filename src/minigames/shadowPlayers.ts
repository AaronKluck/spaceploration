/** Pretend players for the two shadows. They only see what he sees. */
import { isWon, moved, startOf, type Board, type State } from './shadowBoard'
import { answers, bestPut, buildObvious, buildTallest, putsFor } from './shadowThinking'

type Random = () => number
/** Builds everything before it has seen a shadow. */
export type Player = (board: Board, random: Random) => State

const pick = <T>(list: T[], random: Random): T => list[Math.floor(random() * list.length)]

/** Works everything out in its head. */
export const thinker: Player = (board) => answers(board, 1)[0]

/** Puts every piece anywhere it fits. */
export const guesser: Player = (board, random) => board.pieces.reduce<State>((state, _, i) => moved(state, i, pick(putsFor(board, state, i), random)), startOf(board))

/** Never lets a shadow get out of a picture, and puts the biggest piece first, but does not think ahead. */
export const looker: Player = buildObvious

/** The same, but starts with the tallest piece, as the ship tells him. */
export const tallestFirst: Player = buildTallest

/**
 * Sees the shadows on the walls all the time, and gives up after this many moves. It takes any piece, and puts it where it
 * fills the most. When it is stuck, it takes a piece away. A careless one puts pieces anywhere.
 */
export function playLive(board: Board, most: number, random: Random, isCareless = false): boolean {
  let state = startOf(board)
  for (let i = 0; i < most; i++) {
    const loose = state.flatMap((put, piece) => (put ? [] : [piece]))
    const piece = pick(loose, random)
    const puts = piece === undefined ? [] : putsFor(board, state, piece)
    const next = !puts.length ? state : isCareless ? moved(state, piece, pick(puts, random)) : bestPut(board, state, piece, random)
    state = next === state ? moved(state, pick(state.flatMap((put, one) => (put ? [one] : [])), random)) : next
    if (isWon(board, state)) return true
  }
  return false
}
