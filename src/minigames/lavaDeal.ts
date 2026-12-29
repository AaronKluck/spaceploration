import type { Field } from '../content/stops'
import { boardOf, hopsFrom, startOf, type Board, type Kind, type Stone } from './lavaBoard'
import { chance, guesser, looker, runner } from './lavaPlayers'
import { LavaMind } from './lavaThinking'

type Random = () => number

/** Tapping anywhere may not win more often than this. */
const GUESSING = 0.2
/** On the easy fields, running to the nearest little one without looking still has to go wrong sometimes. */
const CARELESS = 0.8

/** A new field that needs thought. */
export function deal(rules: Field, random: Random = Math.random): Board {
  for (;;) {
    const made = tryDeal(rules, random)
    if (made) return made
  }
}

/** Makes the next field a little at a time while he plays. */
export class DealAhead {
  private made?: Board

  constructor(private readonly rules: Field) {}

  work(ms: number): void {
    const end = performance.now() + ms
    while (!this.made && performance.now() < end) this.made = tryDeal(this.rules, Math.random)
  }

  finish(): Board {
    return this.made ?? deal(this.rules)
  }
}

export function tryDeal(rules: Field, random: Random): Board | undefined {
  const { thick = 0, jets = 0, fair = 0, luck = 1 } = rules
  const cells = lump(rules, random)
  if (!cells) return undefined
  const any = shuffled(cells.map((_, i) => i), random)
  const [home, start, ...rest] = any
  const kinds: Kind[] = [...Array<Kind>(jets).fill('jet'), ...Array<Kind>(thick).fill('thick')]
  const special = new Map(rest.slice(0, kinds.length).map((i, n) => [i, kinds[n]]))
  const babies = new Set(rest.filter((i) => special.get(i) !== 'jet').slice(-rules.babies))
  const stones = cells.map(([x, y], i): Stone => ({ x, y, kind: i === home ? 'home' : (special.get(i) ?? 'thin'), baby: babies.has(i) }))
  // Home is on the shore, and he starts far away from it.
  const [h, s] = [stones[home], stones[start]]
  if (Math.abs(h.x - s.x) + Math.abs(h.y - s.y) < 2) return undefined
  const board = boardOf(stones, start)
  if (board.hops[home].length > 2 || board.hops.some((hops, i) => stones[i].kind !== 'jet' && !hops.length)) return undefined
  // Every jet throws him somewhere.
  if (stones.some(({ kind }, i) => kind === 'jet' && !board.hops.flat().some(({ tap }) => tap === i))) return undefined
  const first = startOf(board)
  if (hopsFrom(board, first).length < 2 || !new LavaMind(board).canWin(first)) return undefined
  if (chance(board, guesser) > GUESSING) return undefined
  // What is new has to matter.
  if (jets && canWinWith(stones, start, ({ kind }) => kind !== 'jet')) return undefined
  if (thick && canWinWith(stones, start, () => true, true)) return undefined
  if (rules.gentle) return chance(board, looker) > 0.999 && chance(board, runner) < CARELESS ? board : undefined
  const looks = chance(board, looker)
  return looks >= fair && looks <= luck ? board : undefined
}

/** Is there a way with only some of the stones, or if none of them hold him twice? */
function canWinWith(stones: Stone[], start: number, isKept: (stone: Stone) => boolean, isThin = false): boolean {
  const kept = stones.filter(isKept).map((stone): Stone => (isThin && stone.kind === 'thick' ? { ...stone, kind: 'thin' } : stone))
  const board = boardOf(kept, kept.findIndex(({ x, y }) => x === stones[start].x && y === stones[start].y))
  return new LavaMind(board).canWin(startOf(board))
}

/** Squares that all touch, and fill the whole width and height. */
function lump({ size: { wide, tall }, stones }: Field, random: Random): [number, number][] | undefined {
  const all = Array.from({ length: wide * tall }, (_, i): [number, number] => [i % wide, Math.floor(i / wide)])
  const cells = [all[Math.floor(random() * all.length)]]
  while (cells.length < stones + 1) {
    const edge = all.filter(([x, y]) => !cells.some(([a, b]) => a === x && b === y) && cells.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1))
    cells.push(edge[Math.floor(random() * edge.length)])
  }
  const isFull = [wide, tall].every((most, i) => new Set(cells.map((at) => at[i])).size === most)
  return isFull ? cells : undefined
}

function shuffled<T>(list: T[], random: Random): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
