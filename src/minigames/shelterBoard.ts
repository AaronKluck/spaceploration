/** Squares are numbered row by row, with room for ten in a row: 23 is the third row and the fourth column. */
export type Square = number
/** How often a piece is turned to the right. From 4 on it is flipped over first, like a pancake. */
export type Turn = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
/** How many ways up a piece can go: only one, four by turning, or eight if it also flips. */
export type Turns = 1 | 4 | 8

export const square = (x: number, y: number): Square => y * 10 + x
export const spot = (at: Square): [x: number, y: number] => [at % 10, Math.floor(at / 10)]

/** A piece of the cover. Its squares start at 0 in both directions. */
export interface Piece {
  squares: [x: number, y: number][]
  /** Which of its squares is clear, if one is. */
  clear?: number
}

export interface Board {
  wide: number
  tall: number
  /** Every square that needs a cover. */
  frame: ReadonlySet<Square>
  /** Plants that need light, so a clear square has to go above each one. */
  plants: ReadonlySet<Square>
  pieces: Piece[]
}

/** Where a piece is: the square of its top left corner, and which way up. */
export interface Put {
  at: Square
  turn: Turn
}

/** One entry for every piece, empty while it is still beside the frame. */
export type State = readonly (Put | undefined)[]

export const startOf = ({ pieces }: Board): State => pieces.map(() => undefined)

/** The piece that way up. The squares keep their order. */
export function turned({ squares, clear }: Piece, turn: Turn): Piece {
  const wide = Math.max(...squares.map(([x]) => x))
  let now: Piece['squares'] = turn < 4 ? squares : squares.map(([x, y]) => [wide - x, y])
  for (let i = 0; i < turn % 4; i++) {
    const tall = Math.max(...now.map(([, y]) => y))
    now = now.map(([x, y]) => [tall - y, x])
  }
  return { squares: now, clear }
}

/** The squares it covers there. */
export function coveredBy(piece: Piece, { at, turn }: Put): Square[] {
  const [x, y] = spot(at)
  return turned(piece, turn).squares.map(([a, b]) => (x + a > 9 ? -1 : square(x + a, y + b)))
}

/** Which piece is on each square. */
export function cover({ pieces }: Board, state: State): Map<Square, number> {
  const on = new Map<Square, number>()
  state.forEach((put, i) => put && coveredBy(pieces[i], put).forEach((at) => on.set(at, i)))
  return on
}

/** A piece only goes where the frame is still open. */
export function fits(board: Board, state: State, piece: number, put: Put): boolean {
  const on = cover(board, state)
  return coveredBy(board.pieces[piece], put).every((at) => board.frame.has(at) && (!on.has(at) || on.get(at) === piece))
}

export const moved = (state: State, piece: number, put?: Put): State => state.map((old, i) => (i === piece ? put : old))

export const holes = (board: Board, state: State): Square[] => {
  const on = cover(board, state)
  return [...board.frame].filter((at) => !on.has(at))
}

/** Plants that sit in the dark now. */
export function dark(board: Board, state: State): Square[] {
  const [on, lit] = [cover(board, state), clearSquares(board, state)]
  return [...board.plants].filter((at) => on.has(at) && !lit.has(at))
}

export function clearSquares({ pieces }: Board, state: State): Set<Square> {
  return new Set(state.flatMap((put, i) => (put && pieces[i].clear !== undefined ? [coveredBy(pieces[i], put)[pieces[i].clear]] : [])))
}

export const isWon = (board: Board, state: State): boolean => !holes(board, state).length && !dark(board, state).length
