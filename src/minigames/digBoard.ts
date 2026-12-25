/** The digging puzzle, without any 3D, so it can be tested on its own. */

export const COLS = 8
export const ROWS = 4
export const ICE = 5

export interface Cell {
  col: number
  row: number
  ice: boolean
  open: boolean
}

export type Board = Cell[][]

/** Row 0 is the surface. Ice is never on the surface, and never touches other ice sideways. */
export function newBoard(random: () => number = Math.random): Board {
  const board: Board = Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLS }, (_, col) => ({ col, row, ice: false, open: false })),
  )
  const spots = board.slice(1).flat()
  let left = ICE
  while (left > 0 && spots.length) {
    const [cell] = spots.splice(Math.floor(random() * spots.length), 1)
    if (board[cell.row][cell.col - 1]?.ice || board[cell.row][cell.col + 1]?.ice) continue
    cell.ice = true
    left--
  }
  return board
}

const nextTo = (board: Board, c: Cell): Cell[] =>
  [board[c.row - 1]?.[c.col], board[c.row + 1]?.[c.col], board[c.row][c.col - 1], board[c.row][c.col + 1]].filter(Boolean)

/** A block can be dug if it is on the surface or beside a hole. */
export const reachable = (board: Board, c: Cell): boolean =>
  !c.open && (c.row === 0 || nextTo(board, c).some((n) => n.open))

/** Frosty blocks have ice right beside them. */
export const frosty = (board: Board, c: Cell): boolean => c.ice || nextTo(board, c).some((n) => n.ice && !n.open)

/** The nearest ice still buried, for a hint. */
export function nextIce(board: Board): Cell | undefined {
  const hidden = board.flat().filter((c) => c.ice && !c.open)
  return hidden.find((c) => reachable(board, c)) ?? hidden[0]
}
