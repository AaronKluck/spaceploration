import { coveredBy, dark, fits, holes, moved, square, turned, type Board, type Piece, type Put, type State, type Turn } from './shelterBoard'

const look = ({ squares, clear }: Piece): string => squares.map(([x, y], i) => `${x},${y}${i === clear ? '!' : ''}`).sort().join(' ')

/** The turns that make a piece look different. */
export function turnsOf(piece: Piece): Turn[] {
  const seen = new Set<string>()
  return ([0, 1, 2, 3] as Turn[]).filter((turn) => {
    const name = look(turned(piece, turn))
    return !seen.has(name) && seen.add(name)
  })
}

export const looksLike = (a: Piece, b: Piece): boolean => turnsOf(b).some((turn) => look(turned(b, turn)) === look(a))

/** Every place where a piece fits now. */
export function putsFor(board: Board, state: State, piece: number, mayTurn: boolean): Put[] {
  const puts: Put[] = []
  for (const turn of mayTurn ? turnsOf(board.pieces[piece]) : [0 as Turn]) {
    for (let y = 0; y < board.tall; y++) {
      for (let x = 0; x < board.wide; x++) {
        const put = { at: square(x, y), turn }
        if (fits(board, state, piece, put)) puts.push(put)
      }
    }
  }
  return puts
}

/** Ways to finish the cover from here without moving anything, up to `most` of them. */
export function answers(board: Board, state: State, mayTurn: boolean, most = 1): State[] {
  const found: State[] = []
  if (dark(board, state).length) return found
  const open = new Set(holes(board, state))
  const frame = [...board.frame].sort((a, b) => a - b)
  const choices = board.pieces.map((piece, i) => (state[i] ? [] : lightPuts(board, piece, putsFor(board, state, i, mayTurn))))
  /** Fills the first hole in every way there is. */
  const next = (now: State): void => {
    const first = frame.find((at) => open.has(at))
    if (first === undefined) return void found.push(now)
    choices.forEach((puts, i) => {
      if (now[i]) return
      for (const { put, squares } of puts) {
        if (found.length >= most) return
        if (!squares.includes(first) || squares.some((at) => !open.has(at))) continue
        squares.forEach((at) => open.delete(at))
        next(moved(now, i, put))
        squares.forEach((at) => open.add(at))
      }
    })
  }
  next(state)
  return found
}

/** Only the places where this piece leaves no plant in the dark. */
const lightPuts = (board: Board, piece: Piece, puts: Put[]) =>
  puts.map((put) => ({ put, squares: coveredBy(piece, put) })).filter(({ squares }) => squares.every((at, n) => !board.plants.has(at) || n === piece.clear))
