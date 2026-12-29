/** Stones in a lava sea. The rules only, without any pictures. */

/** `thin` sinks when he hops off, and `thick` only the second time. A `jet` never sinks, but he can't stay on it. */
export type Kind = 'thin' | 'thick' | 'jet' | 'home'

export interface Stone {
  x: number
  y: number
  kind: Kind
  /** A little one waits here. */
  baby?: boolean
}

export interface Board {
  stones: Stone[]
  start: number
  home: number
  /** Where he can go from every stone. */
  hops: Hop[][]
  /** The bits of `State.up` that belong to a stone, one for every time it still holds. */
  bits: number[][]
}

/** `tap` is the stone next to him, and `to` is where he ends up. They are different if a jet throws him on. */
export interface Hop {
  tap: number
  to: number
}

/** `up` has a bit for every time that a stone still holds him. */
export interface State {
  at: number
  up: number
}

const HOLDS: Record<Kind, number> = { thin: 1, thick: 2, jet: 0, home: 0 }
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]]

export function boardOf(stones: Stone[], start: number): Board {
  const find = (x: number, y: number): number => stones.findIndex((one) => one.x === x && one.y === y)
  const hops = stones.map(({ x, y }) =>
    WAYS.flatMap(([dx, dy]): Hop[] => {
      const tap = find(x + dx, y + dy)
      if (tap < 0) return []
      if (stones[tap].kind !== 'jet') return [{ tap, to: tap }]
      const to = find(x + dx * 2, y + dy * 2)
      return to < 0 || stones[to].kind === 'jet' ? [] : [{ tap, to }]
    }),
  )
  let bit = 0
  const bits = stones.map(({ kind }) => Array.from({ length: HOLDS[kind] }, () => 1 << bit++))
  return { stones, start, home: stones.findIndex(({ kind }) => kind === 'home'), hops, bits }
}

export const startOf = ({ start, bits }: Board): State => ({ at: start, up: bits.flat().reduce((all, bit) => all | bit, 0) })

/** How many more times a stone holds him. */
export const holds = ({ bits }: Board, { up }: State, i: number): number => bits[i].filter((bit) => up & bit).length

/** The little ones that he has not picked up yet. */
export const waiting = (board: Board, state: State): number[] =>
  board.stones.flatMap(({ baby }, i) => (baby && i !== state.at && holds(board, state, i) === board.bits[i].length ? [i] : []))

/** Home only counts with everybody on board. */
export function hopsFrom(board: Board, state: State): Hop[] {
  const isAll = !waiting(board, state).length
  return board.hops[state.at].filter(({ to }) => (to === board.home ? isAll : holds(board, state, to) > 0))
}

/** The stone he leaves holds one time less. */
export function after({ bits }: Board, { at, up }: State, { to }: Hop): State {
  const used = bits[at].find((bit) => up & bit)
  return { at: to, up: used ? up & ~used : up }
}

export const isWon = ({ home }: Board, { at }: State): boolean => at === home

/** The little ones he can't get to any more, and home. He can see this without thinking ahead. */
export function cutOff(board: Board, state: State): number[] {
  if (isWon(board, state)) return []
  const left = waiting(board, state)
  const reached = new Set([state.at])
  const all = [state.at]
  // He can't go home yet, and the stone he is on will be gone, unless it is a thick one.
  const isLast = left.length > 0 && holds(board, state, state.at) < 2
  for (const from of all) {
    for (const { to } of board.hops[from]) {
      if (reached.has(to) || (to !== board.home && !holds(board, state, to)) || (isLast && to === board.home && from === state.at)) continue
      reached.add(to)
      if (to !== board.home) all.push(to)
    }
  }
  return [...left, board.home].filter((i) => !reached.has(i))
}
