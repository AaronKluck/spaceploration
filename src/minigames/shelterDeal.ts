import type { Cover } from '../content/stops'
import { spot, square, startOf, turned, type Board, type Piece, type Square, type State, type Turn } from './shelterBoard'
import { answers, looksLike, putsFor, turnsOf } from './shelterThinking'

type Random = () => number

/** Steps he has on top of the fewest it takes. A mistake costs two: he puts the piece down, and takes it back. */
const SPARE = { first: 2, each: 2, most: 4 }
/** After this many flares, a piece is put down for him, and one more after each flare after that. */
const FIRST_HELP = 3
/** He always does this many himself, or two if he is really stuck. */
const HIS_OWN = 3
const STUCK = 6
/** Not more than this share of the places for the first piece may be right. */
const LUCKIEST = 0.22
/** At least this much of the box around the frame has to be frame, so that it looks like a shield and not like a snake. */
const FULL = 0.74

export interface Deal {
  board: Board
  mayTurn: boolean
  /** One way to win. */
  answer: State
}

const needed = ({ answer }: Deal): number => answer.filter(Boolean).length

/** How many pieces he gets for free. */
export const helpFor = (deal: Deal, misses: number): number => Math.min(Math.max(0, misses - FIRST_HELP + 1), needed(deal) - (misses < STUCK ? HIS_OWN : HIS_OWN - 1))

export const stepsFor = (deal: Deal, misses: number): number => needed(deal) - helpFor(deal, misses) + Math.min(SPARE.first + misses * SPARE.each, SPARE.most)

/** The frame with the free pieces in it. */
export function openingOf(deal: Deal, misses: number): State {
  const used = deal.answer.flatMap((put, i) => (put ? [i] : []))
  const free = new Set(used.slice(0, helpFor(deal, misses)))
  return deal.answer.map((put, i) => (free.has(i) ? put : undefined))
}

/** A new frame that needs thought. */
export function deal(rules: Cover, random: Random = Math.random): Deal {
  for (;;) {
    const made = tryDeal(rules, random)
    if (made) return made
  }
}

export function tryDeal(rules: Cover, random: Random): Deal | undefined {
  const { pieces: count, turning = false, extra = 0, plants = 0 } = rules
  const any = (n: number): number => Math.floor(random() * n)
  const { wide, tall } = rules.size
  const parts: Square[][] = []
  const used = new Set<Square>()
  while (parts.length < count) {
    const part = grow(used, 3 + any(count > 4 ? 2 : 3), wide, tall, any)
    if (!part) return undefined
    parts.push(part)
  }
  if (!isShield(used)) return undefined

  const clear = parts.map((part, i) => (i < plants ? any(part.length) : undefined))
  const spare = Array.from({ length: extra }, () => grow(new Set(), 3 + any(3), wide, tall, any)!)
  const solved = [...parts, ...spare].map((part, i): Piece => pieceOf(part, i < count ? clear[i] : plants ? any(part.length) : undefined))
  // Two of the same would make it easier, and a spare one like that would not be a riddle at all.
  if (solved.some((a, i) => solved.slice(i + 1).some((b) => looksLike({ squares: a.squares }, { squares: b.squares })))) return undefined

  // Shuffled, and lying around any way up.
  const order = solved.map((_, i) => [random(), i]).sort(([a], [b]) => a - b).map(([, i]) => i)
  const pieces = order.map((i) => (turning ? turned(solved[i], any(4) as Turn) : solved[i]))
  const [left, top] = cornerOf([...used])
  const shift = (at: Square): Square => at - square(left, top)
  const frame = new Set([...used].map(shift))
  const board: Board = {
    wide: Math.max(...[...frame].map((at) => spot(at)[0])) + 1,
    tall: Math.max(...[...frame].map((at) => spot(at)[1])) + 1,
    frame,
    plants: new Set(parts.slice(0, plants).map((part, i) => shift(part[clear[i]!]))),
    pieces,
  }
  if (turning && pieces.every((piece) => turnsOf(piece).length < 3)) return undefined
  const ways = answers(board, startOf(board), turning, rules.ways + 1)
  if (!ways.length || ways.length > rules.ways) return undefined
  const firsts = pieces.reduce((sum, _, i) => sum + putsFor(board, startOf(board), i, turning).length, 0)
  if (count * ways.length > firsts * LUCKIEST) return undefined
  return { board, mayTurn: turning, answer: ways[0] }
}

/** A lump of squares that touches what is there already. */
function grow(used: Set<Square>, size: number, wide: number, tall: number, any: (n: number) => number): Square[] | undefined {
  const free = (from: Iterable<Square>): Square[] => [...from].flatMap((at) => around(at, wide, tall)).filter((at) => !used.has(at))
  const starts = used.size ? free(used) : [square(any(wide), any(tall))]
  if (!starts.length) return undefined
  const part = [starts[any(starts.length)]]
  used.add(part[0])
  while (part.length < size) {
    const more = free(part)
    if (!more.length) return undefined
    const at = more[any(more.length)]
    part.push(at)
    used.add(at)
  }
  return part
}

const around = (at: Square, wide: number, tall: number): Square[] => {
  const [x, y] = spot(at)
  return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < wide && b < tall).map(([a, b]) => square(a, b))
}

const cornerOf = (squares: Square[]): [number, number] => [Math.min(...squares.map((at) => spot(at)[0])), Math.min(...squares.map((at) => spot(at)[1]))]

function pieceOf(part: Square[], clear?: number): Piece {
  const [left, top] = cornerOf(part)
  return { squares: part.map((at) => [spot(at)[0] - left, spot(at)[1] - top]), clear }
}

/** Nearly full, and no hole in the middle that belongs to nobody. */
function isShield(used: Set<Square>): boolean {
  const [xs, ys] = [0, 1].map((i) => [...used].map((at) => spot(at)[i]))
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  if (used.size < FULL * (right - left + 1) * (bottom - top + 1)) return false
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (!used.has(square(x, y)) && x > left && x < right && y > top && y < bottom) return false
    }
  }
  return true
}
