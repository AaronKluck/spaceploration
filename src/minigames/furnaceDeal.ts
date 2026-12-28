import type { Core } from '../content/stops'
import { after, IRON, movesFrom, startOf, type Board, type Piece } from './furnaceBoard'
import { careful, chance, guesser, looker } from './furnacePlayers'
import { heatFor } from './furnaceThinking'

type Random = () => number

/** No star needs more heat than this. */
const MOST_HEAT = 6
/** Moving things anywhere may not win more often than this. */
const GUESSING = 0.2

/** A new star that needs thought, if this try finds one. */
export function tryDeal(rules: Core, random: Random): Board | undefined {
  const { lanes: count, deep, stuff, lumps = 0, burps = 0, spare, luck = 1, guess = GUESSING } = rules
  const lanes: Piece[][] = Array.from({ length: count }, () => [])
  for (const piece of shuffled([...stuff, ...Array<Piece>(lumps).fill(IRON)], random)) {
    // Nothing is squeezed together already.
    const open = lanes.filter((lane) => lane.length < deep && (piece === IRON || lane.at(-1) !== piece))
    if (!open.length) return undefined
    open[Math.floor(random() * open.length)].push(piece)
  }
  const plain: Board = { lanes, deep, goal: rules.goal, heat: 0, burps }
  const least = heatFor(plain, MOST_HEAT)
  if (least === undefined || least < (rules.least ?? 0)) return undefined
  const board = { ...plain, heat: least + spare }
  const start = startOf(board)
  if (rules.covered && movesFrom(board, start).some((move) => after(board, start, move)!.made.length)) return undefined
  if (chance(board, guesser) > guess) return undefined
  if (rules.gentle) return chance(board, careful(looker)) > 0.999 ? board : undefined
  return chance(board, looker) <= luck ? board : undefined
}

export function deal(rules: Core, random: Random = Math.random): Board {
  if (rules.made) {
    const board = read(rules, rules.made[Math.floor(random() * rules.made.length)])
    return { ...board, lanes: shuffled(board.lanes, random) }
  }
  for (;;) {
    const board = tryDeal(rules, random)
    if (board) return board
  }
}

/** A star as text: its lanes, from the middle outward, and then its heat. */
export const written = ({ lanes, heat }: Board): string => [...lanes.map((lane) => lane.join('') || '-'), heat].join(' ')

export function read({ deep, goal, burps = 0 }: Core, text: string): Board {
  const parts = text.split(' ')
  return { lanes: parts.slice(0, -1).map((lane) => (lane === '-' ? [] : [...lane].map(Number))), deep, goal, burps, heat: Number(parts.at(-1)) }
}

function shuffled<T>(list: T[], random: Random): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
