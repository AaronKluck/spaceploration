/** Pretend players for the flare shelter. They only see what he sees. */
import { coveredBy, holes, isWon, moved, spot, square, type Board, type Put, type State } from './shelterBoard'
import { openingOf, stepsFor, type Deal } from './shelterDeal'
import { answers, putsFor } from './shelterThinking'

type Random = () => number
/** Puts a piece down, or takes one back if there is no `put`. */
export interface Move {
  piece: number
  put?: Put
}
export type Player = (deal: Deal, state: State, helped: number, random: Random) => Move

const pick = <T>(list: T[], random: Random): T => list[Math.floor(random() * list.length)]

const all = ({ board, mayTurn }: Deal, state: State): Move[] => state.flatMap((put, piece) => (put ? [] : putsFor(board, state, piece, mayTurn).map((to) => ({ piece, put: to }))))

/** Nothing fits any more, or the flare came in, so something has to come back. */
const takeBack = (deal: Deal, state: State, helped: number, random: Random): Move => {
  const opening = openingOf(deal, helped)
  return { piece: pick(state.flatMap((put, i) => (put && !opening[i] ? [i] : [])), random) }
}

/** Works out the whole cover in his head before the first piece. */
export const thinker: Player = (deal, state) => {
  const [answer] = answers(deal.board, state, deal.mayTurn)
  const piece = answer.findIndex((put, i) => put && !state[i])
  return { piece, put: answer[piece] }
}

/** Puts any piece anywhere it fits. */
export const guesser: Player = (deal, state, helped, random) => pick(all(deal, state), random) ?? takeBack(deal, state, helped, random)

/** How many sides of the piece touch something: another piece, or the edge of the frame. */
function snug({ pieces }: Board, open: Set<number>, { piece, put }: Move): number {
  const mine = new Set(coveredBy(pieces[piece], put!))
  let sides = 0
  let touching = 0
  for (const at of mine) {
    const [x, y] = spot(at)
    for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      const next = a < 0 || b < 0 || a > 9 ? -1 : square(a, b)
      if (mine.has(next)) continue
      sides++
      if (!open.has(next)) touching++
    }
  }
  return touching / sides
}

/** Puts a piece where it fits best, one after the other, and sees at once when a plant would be in the dark. */
export const nestler: Player = (deal, state, helped, random) => {
  const { board } = deal
  const open = new Set(holes(board, state))
  const moves = all(deal, state).filter(({ piece, put }) => coveredBy(board.pieces[piece], put!).every((at, n) => !board.plants.has(at) || n === board.pieces[piece].clear))
  if (!moves.length) return takeBack(deal, state, helped, random)
  const scores = moves.map((move) => snug(board, open, move))
  const best = Math.max(...scores)
  return pick(moves.filter((_, i) => scores[i] > best - 1e-6), random)
}

/** Plays one frame until it is covered, or until the player has put down `most` pieces and has had enough. */
export function wins(deal: Deal, player: Player, helped: number, most: number, random: Random): boolean {
  const opening = openingOf(deal, helped)
  const isFull = (state: State): boolean => state.filter((put, i) => put && !opening[i]).length >= stepsFor(deal, helped)
  let state = opening
  for (let puts = 0; puts < most; ) {
    const { piece, put } = isFull(state) ? takeBack(deal, state, helped, random) : player(deal, state, helped, random)
    state = moved(state, piece, put)
    if (put) puts++
    if (isWon(deal.board, state)) return true
  }
  return false
}
