import { allSpots, canHoldMirror, isSolved, litBy, tapSpot, trace, type Board, type Mirrors, type Turn } from './mirrorBoard'
import { deal, FLASHES, type Deal } from './mirrorDeal'
import { solutions } from './mirrorThinking'

/** Pretend players, to check that thinking wins and tapping does not. Each says how the mirrors stand for the next flash. */
export type Player = (board: Board) => Mirrors

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]

/** Uses only what is on the screen, and thinks all the way to the end. */
export const thinker: Player = (board) => pick(solutions(board))

/** Taps anywhere, a few times. */
export const guesser: Player = (board) => {
  let mirrors: Mirrors = new Map()
  for (let taps = 4 + Math.floor(Math.random() * 12); taps; taps--) mirrors = tapSpot(board, mirrors, pick(allSpots())) ?? mirrors
  return mirrors
}

/** Knows that mirrors go where the light is, and uses them all, but does not look where it goes next. */
export const follower: Player = (board) => {
  let mirrors: Mirrors = new Map()
  while (mirrors.size < board.mirrors) {
    const { spots, bounces } = trace(board, mirrors)
    const free = spots.slice((bounces.at(-1) ?? -1) + 1).filter((s) => canHoldMirror(board, s) && !mirrors.has(s))
    if (!free.length) return mirrors
    mirrors = new Map(mirrors).set(pick(free), pick<Turn>(['\\', '/']))
  }
  return mirrors
}

/** Always aims at more ice with the very next mirror, but never plans further than that. */
export const oneStep: Player = (board) => {
  let mirrors: Mirrors = new Map()
  while (mirrors.size < board.mirrors) {
    const { spots, bounces } = trace(board, mirrors)
    const free = spots.slice((bounces.at(-1) ?? -1) + 1).filter((s) => canHoldMirror(board, s) && !mirrors.has(s))
    const tries = free.flatMap((s) => (['\\', '/'] as const).map((turn) => new Map(mirrors).set(s, turn)))
    if (!tries.length) return mirrors
    const score = (m: Mirrors) => litBy(board, trace(board, m)).length
    const best = Math.max(...tries.map(score))
    mirrors = pick(tries.filter((m) => score(m) === best))
  }
  return mirrors
}

/** True if one of the flashes lights up all the ice. */
export function wins({ board }: Deal, player: Player): boolean {
  for (let flash = 0; flash < FLASHES; flash++) if (isSolved(board, player(board))) return true
  return false
}

export const winRate = (mirrors: number, player: Player, games: number): number =>
  Array.from({ length: games }, () => wins(deal(mirrors), player)).filter(Boolean).length / games
