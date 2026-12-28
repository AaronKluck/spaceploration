import type { PieceKind, Tower } from '../content/stops'
import { built, isWon, moved, picturesOf, startOf, turned, type Board, type Piece, type Square, type State, type Turn } from './shadowBoard'
import { answers, buildObvious, looksLike, putsFor } from './shadowThinking'

type Random = () => number

export interface Deal {
  board: Board
  /** One way to win. */
  answer: State
}

/** How often the clouds can open for one tower. */
export const SHINES = 3
/** He always puts this many pieces down himself. */
const HIS_OWN = { few: 1, many: 2 }

/** How many pieces it takes. */
const needed = ({ answer }: Deal): number => answer.filter(Boolean).length

/** When he sees the shadows all the time: how often he can put a piece down before both suns are gone. */
export const movesFor = (deal: Deal): number => needed(deal) * 4

/** The floor with the ship's pieces on it: one more after every sunset, but he always does the last ones. */
export function openingOf(deal: Deal, sunsets: number): State {
  const mine = needed(deal) > 2 ? HIS_OWN.many : HIS_OWN.few
  const used = deal.answer.flatMap((put, i) => (put ? [i] : []))
  const placed = new Set(used.slice(0, Math.min(sunsets, used.length - mine)))
  return deal.answer.map((put, i) => (placed.has(i) ? put : undefined))
}

const row = (...highs: number[]): Piece => highs.map((high, x) => ({ x, y: 0, high }))
const corner = (...[a, b, c]: number[]): Piece => [{ x: 0, y: 0, high: a }, { x: 1, y: 0, high: b }, { x: 0, y: 1, high: c }]

const PIECES: Record<PieceKind, Piece[]> = {
  post: [row(1), row(2), row(3)],
  wall: [row(1, 1), row(2, 2), row(1, 1, 1)],
  stairs: [row(1, 2), row(1, 3), row(2, 3), row(1, 2, 3), row(2, 1, 2)],
  corner: [corner(1, 1, 1), corner(2, 1, 1), corner(3, 1, 2), corner(1, 2, 2)],
}

/** How often the obvious way is tried to find out how easy a tower is. */
const LOOKS = 24

/** New pictures that need thought. */
export function deal(rules: Tower, random: Random = Math.random): Deal {
  for (;;) {
    const made = tryDeal(rules, random)
    if (made) return made
  }
}

/** Makes the next one a little at a time while he plays, because a hard one can take many tries. */
export class DealAhead {
  private made?: Deal

  constructor(private readonly rules: Tower) {}

  work(ms: number): void {
    const end = performance.now() + ms
    while (!this.made && performance.now() < end) this.made = tryDeal(this.rules, Math.random)
  }

  finish(): Deal {
    return this.made ?? deal(this.rules)
  }
}

/** Builds something at random, and paints its shadows on the walls. */
export function tryDeal({ size, tall, kinds, extra = 0, taken = 0, ways = 1, luck = 1, isTurned = true }: Tower, random: Random): Deal | undefined {
  const any = (n: number): number => Math.floor(random() * n)
  const pieces = [...kinds, ...Array.from({ length: extra }, () => kinds[any(kinds.length)])].map((kind) => {
    const all = PIECES[kind].filter((piece) => piece.every(({ x, y, high }) => high <= tall && x < size && y < size))
    return turned(all[any(all.length)], any(4) as Turn)
  })
  if (pieces.some((a, i) => pieces.slice(i + 1).some((b) => looksLike(a, b)))) return undefined
  const board: Board = { size, tall, gold: [], red: [], pieces, taken: new Set() }
  while (board.taken.size < taken) board.taken.add(any(size * size) as Square)

  let answer = startOf(board)
  for (let i = 0; i < kinds.length; i++) {
    const puts = putsFor(board, answer, i).filter(({ turn }) => isTurned || !turn)
    if (!puts.length) return undefined
    answer = moved(answer, i, puts[any(puts.length)])
  }
  Object.assign(board, picturesOf(size, built(board, answer)))
  if (Math.max(...board.gold) < tall || Math.max(...board.red) < tall) return undefined

  // Every piece has to matter, so there is no way with fewer.
  const found = answers(board, ways + 1)
  if (found.length > ways || found.some((way) => way.filter(Boolean).length < kinds.length)) return undefined
  if (luck < 1 && luckOf(board, random) > luck) return undefined
  return { board, answer }
}

/** About how often the obvious way works, from 0 to 1. */
const luckOf = (board: Board, random: Random): number => Array.from({ length: LOOKS }, () => isWon(board, buildObvious(board, random))).filter(Boolean).length / LOOKS
