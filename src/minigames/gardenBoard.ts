/**
 * The shadow garden. Two suns shine across it: the big golden one from the back left, and the small red one from the back
 * right. So everything tall throws two shadows. `x` counts away from the golden sun, and `y` away from the red one.
 */
export type Square = number
export const square = (x: number, y: number): Square => y * 10 + x
export const spot = (at: Square): [x: number, y: number] => [at % 10, Math.floor(at / 10)]

/** Something tall. Each of its shadows is `long` squares long. */
export interface Tall {
  at: Square
  long: number
}

/** What grows or lives on a square, and which suns it needs. */
export type Wish = 'glimmer' | 'flower' | 'ember'

export interface Board {
  /** Squares across and down. */
  size: number
  /** They were here first, and throw shadows, too. */
  rocks: Tall[]
  wishes: Map<Square, Wish>
  /** How long the shadows of the trees will be that he plants. */
  seeds: number[]
}

/** Where he planted each seed. */
export type State = (Square | undefined)[]

/** Which suns are hidden behind something. */
export const GOLD = 1
export const RED = 2
/** Glimmers only wake up in the dark, flowers want both suns, and embers only the red one. */
export const WANTS: Record<Wish, number> = { glimmer: GOLD | RED, flower: 0, ember: GOLD }

/** Which suns it hides from one square. */
export function hiddenBy({ at, long }: Tall, from: Square): number {
  const [[x, y], [a, b]] = [spot(at), spot(from)]
  if (y === b && a > x && a <= x + long) return GOLD
  return x === a && b > y && b <= y + long ? RED : 0
}

const treesIn = ({ seeds }: Board, state: State): Tall[] => state.flatMap((at, i) => (at === undefined ? [] : [{ at, long: seeds[i] }]))

/** Which suns are hidden from one square, by the rocks and by these trees. */
export const hiddenAt = (board: Board, state: State, at: Square): number =>
  [...board.rocks, ...treesIn(board, state)].reduce((suns, tall) => suns | hiddenBy(tall, at), 0)

export const isFree = (board: Board, state: State, at: Square): boolean => {
  const [x, y] = spot(at)
  return x < board.size && y < board.size && !board.wishes.has(at) && !state.includes(at) && !board.rocks.some((rock) => rock.at === at)
}

/** Everybody who does not get the light or the dark they need. */
export const unhappy = (board: Board, state: State): Square[] =>
  [...board.wishes].flatMap(([at, wish]) => (hiddenAt(board, state, at) === WANTS[wish] ? [] : [at]))

export const isWon = (board: Board, state: State): boolean => !unhappy(board, state).length
