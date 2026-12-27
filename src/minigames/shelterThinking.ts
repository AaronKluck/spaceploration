import { cover, coveredBy, dark, holes, moved, square, turned, type Board, type Piece, type Put, type Square, type State, type Turn, type Turns } from './shelterBoard'

const look = ({ squares, clear }: Piece): string => squares.map(([x, y], i) => `${x},${y}${i === clear ? '!' : ''}`).sort().join(' ')

/** The ways up that make a piece look different. */
export function turnsOf(piece: Piece, turns: Turns): Turn[] {
  const seen = new Set<string>()
  return ([0, 1, 2, 3, 4, 5, 6, 7] as Turn[]).slice(0, turns).filter((turn) => {
    const name = look(turned(piece, turn))
    return !seen.has(name) && seen.add(name)
  })
}

/** The next way up that looks different. A square has none, so it stays as it is. */
export function nextTurn(piece: Piece, turn: Turn, turns: Turns): Turn {
  const ways = turnsOf(piece, turns)
  return ways[(ways.indexOf(turn) + 1) % ways.length]
}

export const looksLike = (a: Piece, b: Piece, turns: Turns): boolean => turnsOf(b, turns).some((turn) => look(turned(b, turn)) === look(a))

/** Every place where a piece fits now. */
export function putsFor(board: Board, state: State, piece: number, turns: Turns): Put[] {
  const on = cover(board, state)
  const isOpen = (at: Square): boolean => board.frame.has(at) && (on.get(at) ?? piece) === piece
  const puts: Put[] = []
  for (const turn of turnsOf(board.pieces[piece], turns)) {
    const { squares } = turned(board.pieces[piece], turn)
    for (let y = 0; y < board.tall; y++) {
      for (let x = 0; x < board.wide; x++) {
        if (squares.every(([a, b]) => isOpen(square(x + a, y + b)))) puts.push({ at: square(x, y), turn })
      }
    }
  }
  return puts
}

/** One place for one piece. Every square of the frame is a bit in `mask`, because dealing has to try a lot of them quickly. */
interface Place {
  piece: number
  put: Put
  mask: number
}

/** Ways to finish the cover from here without moving anything, up to `most` of them. */
export function answers(board: Board, state: State, turns: Turns, most = 1): State[] {
  const found: State[] = []
  if (dark(board, state).length) return found
  const bits = new Map([...board.frame].sort((a, b) => a - b).map((at, i) => [at, 1 << i]))
  const maskOf = (squares: Square[]): number => squares.reduce((mask, at) => mask | bits.get(at)!, 0)
  const places = placesByFirst(board, state, turns, maskOf)
  /** Fills the first hole in every way there is. */
  const next = (now: State, open: number): void => {
    if (!open) return void found.push(now)
    for (const { piece, put, mask } of places[firstOf(open)]) {
      if (found.length >= most) return
      if (!now[piece] && !(mask & ~open)) next(moved(now, piece, put), open & ~mask)
    }
  }
  next(state, maskOf(holes(board, state)))
  return found
}

/** Which bit is the first one that is on. */
const firstOf = (mask: number): number => 31 - Math.clz32(mask & -mask)

/** Every place for the pieces that are left, sorted by the first square it covers. */
function placesByFirst(board: Board, state: State, turns: Turns, maskOf: (squares: Square[]) => number): Place[][] {
  const places: Place[][] = Array.from(board.frame, () => [])
  board.pieces.forEach((shape, piece) => {
    if (state[piece]) return
    for (const { put, squares } of lightPuts(board, shape, putsFor(board, state, piece, turns))) {
      const mask = maskOf(squares)
      places[firstOf(mask)].push({ piece, put, mask })
    }
  })
  return places
}

/** Only the places where this piece leaves no plant in the dark. */
const lightPuts = (board: Board, piece: Piece, puts: Put[]) =>
  puts.map((put) => ({ put, squares: coveredBy(piece, put) })).filter(({ squares }) => squares.every((at, n) => !board.plants.has(at) || n === piece.clear))
