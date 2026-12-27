/** Pretend players, to check that thinking wins and tapping does not. */
import { afterSteps, afterThrow, chunksOn, hit, isClear, winners, type Board, type Spot } from './ringBoard'
import { broken, hitsAtOnce, topBy, type Deal } from './ringDeal'

/** He gets the same board twice. After that, it is a new one. */
export const CHANCES = 2

/** Picks the chunk to hit next. */
export type Player = (board: Board, left: number, turning: boolean) => Spot

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]

/** Follows every chain reaction to its end, for all the snowballs. */
export const thinker: Player = (board, left, turning) => pick(winners(board, left, turning))
/** Finds the biggest crash, but does not think about the snowball after it. */
export const crasher: Player = (board) => pick(topBy(board, broken))
/** Only looks where the first pieces go. */
export const glancer: Player = (board) => pick(topBy(board, hitsAtOnce))
/** Believes the dotted lines, which show this many steps, and takes the most orange rings. Does not think any further. */
export const looker =
  (steps: number): Player =>
  (board) =>
    pick(topBy(board, (now, spot) => -chunksOn(afterSteps(now, hit(now, spot).waves, steps)).length))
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
