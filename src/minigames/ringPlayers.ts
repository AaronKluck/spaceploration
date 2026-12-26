/** Pretend players, to check that thinking wins and tapping does not. */
import { afterThrow, chunksOn, isClear, winners, type Board, type Spot } from './ringBoard'
import { broken, hitsAtOnce, type Deal } from './ringDeal'

/** He gets the same board twice. After that, it is a new one. */
export const CHANCES = 2

/** Picks the chunk to hit next. */
export type Player = (board: Board, left: number, turning: boolean) => Spot

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]
const best = (board: Board, score: (spot: Spot) => number): Spot => {
  const chunks = chunksOn(board)
  const most = Math.max(...chunks.map(score))
  return pick(chunks.filter((spot) => score(spot) === most))
}

/** Follows every chain reaction to its end, for all the snowballs. */
export const thinker: Player = (board, left, turning) => pick(winners(board, left, turning))
/** Finds the biggest crash, but does not think about the snowball after it. */
export const crasher: Player = (board) => best(board, (spot) => broken(board, spot))
/** Only looks where the first pieces go, which the dotted lines show. */
export const glancer: Player = (board) => best(board, (spot) => hitsAtOnce(board, spot))
/** Throws at anything. */
export const guesser: Player = (board) => pick(chunksOn(board))

/** True if he clears the board within his two chances. */
export function wins({ board, rules }: Deal, player: Player): boolean {
  const { throws, turning = false } = rules
  for (let chance = 0; chance < CHANCES; chance++) {
    let now = board
    for (let left = throws; left && !isClear(now); left--) now = afterThrow(now, player(now, left, turning), turning)
    if (isClear(now)) return true
  }
  return false
}

/** How often this player clears boards like these. */
export const winRate = (deals: Deal[], player: Player, tries = 5): number =>
  deals.reduce((sum, it) => sum + Array.from({ length: tries }, () => wins(it, player)).filter(Boolean).length / tries, 0) / deals.length
