import { built, fits, isWon, moved, partsAt, picturesOf, startOf, turned, type Board, type Piece, type Put, type State, type Turn } from './shadowBoard'

const TURNS: Turn[] = [0, 1, 2, 3]

const looks = (piece: Piece): string => piece.map(({ x, y, high }) => `${x}${y}${high}`).sort().join()

/** The ways to turn a piece that do not look the same. */
export const turnsOf = (piece: Piece): Turn[] => TURNS.filter((turn) => TURNS.findIndex((other) => looks(turned(piece, other)) === looks(turned(piece, turn))) === turn)

/** The next way he sees when he taps it. */
export const nextTurn = (piece: Piece, turn: Turn): Turn => TURNS.map((i) => ((turn + 1 + i) % 4) as Turn).find((next) => looks(turned(piece, next)) !== looks(turned(piece, turn))) ?? turn

export const looksLike = (a: Piece, b: Piece): boolean => TURNS.some((turn) => looks(turned(a, turn)) === looks(b))

/** Everywhere this piece fits. With `isGood`, only where no shadow gets out of a picture. */
export function putsFor(board: Board, state: State, piece: number, isGood = false): Put[] {
  const { size, gold, red, pieces } = board
  const spots = Array.from({ length: size * size }, (_, i) => ({ x: i % size, y: Math.floor(i / size) }))
  return turnsOf(pieces[piece])
    .flatMap((turn) => spots.map((spot) => ({ ...spot, turn })))
    .filter((put) => fits(board, state, piece, put) && (!isGood || partsAt(pieces[piece], put).every(({ x, y, high }) => high <= gold[x] && high <= red[y])))
}

/** Every way to fill both pictures, up to `most`. It stops as soon as they are full, so some use fewer pieces than others. */
export function answers(board: Board, most: number): State[] {
  const { pieces, size, gold, red, taken } = board
  // Everything as bits, because there are many ways to try: the squares it covers, and the columns that it fills to the top.
  const goal = [...gold, ...red].reduce((bits, high, i) => bits | (high ? 1 << i : 0), 0)
  const start = startOf(board)
  const places = pieces.map((piece, i) =>
    putsFor(board, start, i, true).map((put) => {
      const parts = partsAt(piece, put)
      return { put, squares: parts.reduce((bits, { x, y }) => bits | (1 << (y * size + x)), 0), fills: parts.reduce((bits, { x, y, high }) => bits | (high === gold[x] ? 1 << x : 0) | (high === red[y] ? 1 << (size + y) : 0), 0) }
    }),
  )
  const found: State[] = []
  const place = (i: number, squares: number, fills: number, state: State): void => {
    if (found.length >= most) return
    if (fills === goal) return void found.push(state)
    if (i === pieces.length) return
    for (const one of places[i]) if (!(one.squares & squares)) place(i + 1, squares | one.squares, fills | one.fills, moved(state, i, one.put))
    place(i + 1, squares, fills, state)
  }
  place(0, [...taken].reduce((bits, at) => bits | (1 << at), 0), 0, start)
  return found
}

/** How many squares of both pictures are full. */
export function filled(board: Board, state: State): number {
  const { gold, red } = picturesOf(board.size, built(board, state))
  return [...gold, ...red].reduce((sum, high) => sum + high, 0)
}

const volume = (piece: Piece): number => piece.reduce((sum, { high }) => sum + high, 0)

const height = (piece: Piece): number => Math.max(...piece.map(({ high }) => high))

/** The obvious way, without thinking ahead: the biggest piece first, and always where it fills the most of both pictures. */
export const buildObvious = (board: Board, random: () => number): State => buildFrom(board, volume, random)

/** The trick that the ship tells him: the tallest piece first. */
export const buildTallest = (board: Board, random: () => number): State => buildFrom(board, height, random)

function buildFrom(board: Board, size: (piece: Piece) => number, random: () => number): State {
  const order = board.pieces.map((_, i) => i).sort((a, b) => size(board.pieces[b]) - size(board.pieces[a]))
  return order.reduce((state, piece) => (isWon(board, state) ? state : bestPut(board, state, piece, random)), startOf(board))
}

/** Puts this piece where it fills the most, or leaves it out if it fits nowhere. */
export function bestPut(board: Board, state: State, piece: number, random: () => number): State {
  const ways = putsFor(board, state, piece, true).map((put) => moved(state, piece, put))
  if (!ways.length) return state
  const scores = ways.map((way) => filled(board, way))
  const best = ways.filter((_, i) => scores[i] === Math.max(...scores))
  return best[Math.floor(random() * best.length)]
}
