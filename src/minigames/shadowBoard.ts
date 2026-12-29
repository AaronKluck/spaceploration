/**
 * Two shadows. He puts pieces on a floor with a wall on both sides at the back. The golden sun throws one shadow of all of
 * them on one wall, and the red sun throws another one on the other wall. Each wall has a picture for its shadow to fill.
 */

/** The number of a square on the floor: `y * size + x`. The golden sun shines along y, and the red one along x. */
export type Square = number

/** Something to put on the floor: the squares it stands on, and how high it is on each. */
export type Piece = { x: number; y: number; high: number }[]

/** Quarter turns to the right. */
export type Turn = 0 | 1 | 2 | 3

/** Where a piece is: the back left corner of the box around it, and which way it is turned. */
export interface Put {
  x: number
  y: number
  turn: Turn
}

/** Where each piece is. One without a place is still beside the floor. */
export type State = (Put | undefined)[]

/** How high the shadow is on every column of a wall. */
export type Picture = number[]

export interface Board {
  /** Squares across and down. */
  size: number
  /** How high the walls are. */
  tall: number
  gold: Picture
  red: Picture
  /** There is a puddle, so nothing can stand on it. */
  taken: Set<Square>
  pieces: Piece[]
}

export const startOf = ({ pieces }: Board): State => pieces.map(() => undefined)

export const moved = (state: State, piece: number, put?: Put): State => state.map((old, i) => (i === piece ? put : old))

const across = (piece: Piece, side: 'x' | 'y'): number => Math.max(...piece.map((part) => part[side])) + 1

/** The piece turned to the right, with its corner still at 0. */
export function turned(piece: Piece, turn: Turn): Piece {
  let now = piece
  for (let i = 0; i < turn; i++) {
    const deep = across(now, 'y')
    now = now.map(({ x, y, high }) => ({ x: deep - 1 - y, y: x, high }))
  }
  return now
}

/** The squares that this piece covers there, and how high it is on each. */
export const partsAt = (piece: Piece, { x, y, turn }: Put): Piece => turned(piece, turn).map((part) => ({ x: part.x + x, y: part.y + y, high: part.high }))

/** Every part of every piece on the floor. */
export const built = ({ pieces }: Board, state: State): Piece => state.flatMap((put, i) => (put ? partsAt(pieces[i], put) : []))

export function picturesOf(size: number, parts: Piece): { gold: Picture; red: Picture } {
  const [gold, red] = [Array(size).fill(0), Array(size).fill(0)]
  for (const { x, y, high } of parts) {
    gold[x] = Math.max(gold[x], high)
    red[y] = Math.max(red[y], high)
  }
  return { gold, red }
}

/** Whether there is room for a piece. Its own old place does not count. */
export function fits(board: Board, state: State, piece: number, put: Put): boolean {
  const full = new Set(built(board, moved(state, piece)).map(({ x, y }) => y * board.size + x))
  return partsAt(board.pieces[piece], put).every(({ x, y }) => x >= 0 && y >= 0 && x < board.size && y < board.size && !full.has(y * board.size + x) && !board.taken.has(y * board.size + x))
}

export function isWon(board: Board, state: State): boolean {
  const { gold, red } = picturesOf(board.size, built(board, state))
  return gold.every((high, x) => high === board.gold[x]) && red.every((high, y) => high === board.red[y])
}
