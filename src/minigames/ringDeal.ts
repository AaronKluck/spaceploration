/** Makes boards for the ring puzzle, and only keeps the ones that take some thought. No 3D in here. */
import type { IceBoard } from '../content/place'
import { afterThrow, chunksOn, hit, isClear, LANES, SLOTS, spotAt, winners, type Board, type Spot, type Thing } from './ringBoard'

/** Someone who throws at anything may win one try at most this often, for one, two and three snowballs. */
const LUCK = [0.17, 0.06, 0.03]
/** The same for a board where the biggest crash is a good start. There, less is left for the next snowball, so luck goes farther. */
const BIG_FIRST_LUCK = 0.12
const ENOUGH_TRIES = 4000

export interface Deal {
  board: Board
  rules: IceBoard
  /** One way to clear it: which chunk to hit with each snowball. */
  answer: Spot[]
}

export function deal(rules: IceBoard, random: () => number = Math.random): Deal {
  const { throws, turning = false } = rules
  let spare: Deal | undefined
  for (let i = 0; i < ENOUGH_TRIES; i++) {
    const board = scatter(rules, random)
    const first = board && fairStarts(board, rules)
    if (!board || !first) continue
    const answer = solve(board, throws, turning)!
    spare = { board, rules, answer }
    if (rules.crossing ? isCrossing(board, first) : isTricky(board, first, rules)) return spare
  }
  if (!spare) throw new Error('No board like this can be cleared')
  return spare
}

/** Every chunk he can start with, or nothing if the board takes more snowballs than this, or fewer. */
function fairStarts(board: Board, { throws, turning }: IceBoard): Spot[] | undefined {
  for (let fewer = 1; fewer < throws; fewer++) if (winners(board, fewer, turning).length) return undefined
  const starts = winners(board, throws, turning)
  return starts.length ? starts : undefined
}

function scatter({ chunks, solid, moons = 0 }: IceBoard, random: () => number): Board | undefined {
  const things: Thing[] = [...Array<Thing>(moons).fill('moon'), ...Array<Thing>(solid).fill('solid'), ...Array<Thing>(chunks - solid).fill('cracked')]
  const spots = new Set<Spot>()
  while (spots.size < things.length) spots.add(spotAt(Math.floor(random() * LANES), Math.floor(random() * SLOTS)))
  const board: Board = new Map([...spots].map((spot, i) => [spot, things[i]]))
  // Spread over all the lanes, or half of the board is empty.
  const crowd = Array.from({ length: LANES }, (_, lane) => [...spots].filter((spot) => Math.floor(spot / SLOTS) === lane).length)
  return Math.min(...crowd) < 1 || Math.max(...crowd) > 5 ? undefined : board
}

/** How often someone clears the board who throws at any chunk. */
export function luck(board: Board, throws: number, turning = false): number {
  if (isClear(board)) return 1
  if (!throws) return 0
  const chunks = chunksOn(board)
  return chunks.reduce((sum, spot) => sum + luck(afterThrow(board, spot, turning), throws - 1, turning), 0) / chunks.length
}

/** Only one chunk works, and it hits ice both closer to Saturn and farther out. He can see that from the dotted lines. */
function isCrossing(board: Board, starts: Spot[]): boolean {
  const ways = hit(board, starts[0]).waves[0].pieces.filter(({ hits }) => hits !== undefined).map(({ way }) => way)
  return starts.length === 1 && ways.includes('in') && ways.includes('out')
}

function isTricky(board: Board, starts: Spot[], { throws, turning, bigFirst }: IceBoard): boolean {
  if (bigFirst) return luck(board, throws, turning) <= BIG_FIRST_LUCK && topBy(board, broken).every((spot) => starts.includes(spot))
  // With several snowballs, the biggest crash right away must not be the way to win. With one, neither must the most pieces that hit something.
  return luck(board, throws, turning) <= LUCK[throws - 1] && !topBy(board, throws > 1 ? broken : hitsAtOnce).some((spot) => starts.includes(spot))
}

/** The chunks with the highest score. */
export function topBy(board: Board, score: (board: Board, spot: Spot) => number): Spot[] {
  const scored = chunksOn(board).map((spot) => ({ spot, points: score(board, spot) }))
  const most = Math.max(...scored.map(({ points }) => points))
  return scored.filter(({ points }) => points === most).map(({ spot }) => spot)
}

/** How many chunks one snowball breaks, chain reaction and all. */
export const broken = (board: Board, spot: Spot): number => chunksOn(board).length - chunksOn(hit(board, spot).after).length

/** How many chunks the first pieces reach. */
export function hitsAtOnce(board: Board, spot: Spot): number {
  const [{ pieces }] = hit(board, spot).waves
  return new Set(pieces.flatMap(({ hits }) => hits ?? [])).size
}

export function solve(board: Board, throws: number, turning = false): Spot[] | undefined {
  if (isClear(board)) return []
  if (!throws) return undefined
  for (const spot of chunksOn(board)) {
    const rest = solve(afterThrow(board, spot, turning), throws - 1, turning)
    if (rest) return [spot, ...rest]
  }
  return undefined
}
