/** The digging puzzle, without any 3D, so it can be tested on its own. */

export const COLS = 8
export const ROWS = 4
export const TREASURES = 5

export interface Cell {
  col: number
  row: number
  treasure: boolean
  open: boolean
}

export type Board = Cell[][]

/** Row 0 is the surface. Treasure is never on the surface, and never touches other treasure sideways. */
export function newBoard(random: () => number = Math.random): Board {
  const board: Board = Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLS }, (_, col) => ({ col, row, treasure: false, open: false })),
  )
  const spots = board.slice(1).flat()
  let left = TREASURES
  while (left > 0 && spots.length) {
    const [cell] = spots.splice(Math.floor(random() * spots.length), 1)
    if (board[cell.row][cell.col - 1]?.treasure || board[cell.row][cell.col + 1]?.treasure) continue
    cell.treasure = true
    left--
  }
  return board
}

const nextTo = (board: Board, c: Cell): Cell[] =>
  [board[c.row - 1]?.[c.col], board[c.row + 1]?.[c.col], board[c.row][c.col - 1], board[c.row][c.col + 1]].filter(Boolean)

/** A block can be dug if it is on the surface or beside a hole. */
export const reachable = (board: Board, c: Cell): boolean =>
  !c.open && (c.row === 0 || nextTo(board, c).some((n) => n.open))

/** True for a block that hides treasure or touches one that does. */
export const nearTreasure = (board: Board, c: Cell): boolean => c.treasure || nextTo(board, c).some((n) => n.treasure && !n.open)

/** The nearest treasure still buried, for a hint. */
export function nextTreasure(board: Board): Cell | undefined {
  const hidden = board.flat().filter((c) => c.treasure && !c.open)
  return hidden.find((c) => reachable(board, c)) ?? hidden[0]
}
