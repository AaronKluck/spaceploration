import { hiddenAt, hiddenBy, isFree, square, unhappy, WANTS, type Board, type Square, type State, type Tall, type Wish } from './gardenBoard'

type Random = () => number

/** One garden to finish. */
export interface Garden {
  /** Squares across and down. */
  size: number
  /** How long the shadows of the trees are, one number for every seed. */
  seeds: number[]
  rocks?: number
  glimmers: number
  flowers: number
  embers?: number
  /** The most ways to do it. */
  ways: number
}

export interface Deal {
  board: Board
  answer: State
}

export const emptyState = ({ seeds }: Board): State => seeds.map(() => undefined)

const squaresIn = (size: number): Square[] => Array.from({ length: size * size }, (_, i) => square(i % size, Math.floor(i / size)))

/** Every way to plant the seeds, up to `most`. Two trees of the same size are the same way. */
export function answers(board: Board, most: number): State[] {
  const { size, seeds, wishes, rocks } = board
  const wished = [...wishes]
  // Two bits for each of them, one for each sun. A tree may only hide a sun that somebody wants hidden.
  const goal = wished.reduce((bits, [, wish], i) => bits | (WANTS[wish] << (2 * i)), 0)
  const hides = (tall: Tall): number => wished.reduce((bits, [at], i) => bits | (hiddenBy(tall, at) << (2 * i)), 0)
  const start = rocks.reduce((bits, rock) => bits | hides(rock), 0)
  if (start & ~goal) return []
  const free = squaresIn(size).filter((at) => isFree(board, [], at))
  const places = new Map([...new Set(seeds)].map((long) => [long, free.map((at) => ({ at, bits: hides({ at, long }) })).filter(({ bits }) => !(bits & ~goal))]))
  const found: State[] = []
  const state = emptyState(board)
  const plant = (i: number, bits: number): void => {
    if (found.length >= most) return
    if (i === seeds.length) return void (bits === goal && found.push([...state]))
    const from = i && seeds[i] === seeds[i - 1] ? state[i - 1]! : -1
    for (const place of places.get(seeds[i])!) {
      if (place.at <= from || state.includes(place.at)) continue
      state[i] = place.at
      plant(i + 1, bits | place.bits)
    }
    state[i] = undefined
  }
  plant(0, start)
  return found
}

/** A new garden that needs thought. */
export function deal(rules: Garden, random: Random = Math.random): Deal {
  for (;;) {
    const made = tryDeal(rules, random)
    if (made) return made
  }
}

/** Plants the trees first, and then looks where everybody would be happy. */
export function tryDeal({ size, seeds, rocks = 0, glimmers, flowers, embers = 0, ways }: Garden, random: Random): Deal | undefined {
  const take = (from: Square[]): Square => from.splice(Math.floor(random() * from.length), 1)[0]
  const open = squaresIn(size)
  const board: Board = { size, seeds: [...seeds].sort((a, b) => a - b), wishes: new Map(), rocks: Array.from({ length: rocks }, (): Tall => ({ at: take(open), long: 2 })) }
  const answer: State = board.seeds.map(() => take(open))
  for (const [wish, count] of Object.entries({ glimmer: glimmers, ember: embers, flower: flowers }) as [Wish, number][]) {
    for (let i = 0; i < count; i++) {
      const good = open.filter((at) => hiddenAt(board, answer, at) === WANTS[wish] && !board.wishes.has(at))
      if (!good.length) return undefined
      board.wishes.set(take(good), wish)
    }
  }
  // Every tree has to matter, or one of them would only be in the way.
  if (answer.some((_, i) => !unhappy(board, answer.map((at, j) => (i === j ? undefined : at))).length)) return undefined
  const found = answers(board, ways + 1)
  return found.length > ways ? undefined : { board, answer }
}
