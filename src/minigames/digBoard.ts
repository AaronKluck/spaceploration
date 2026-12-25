import type { DigTwist } from '../content/place'

/** The digging puzzle, without any 3D, so it can be tested on its own. */

export const COLS = 8
export const ROWS = 4
export const TREASURES = 5

/** The row of hard rock, when a place has one. */
const TOUGH_ROW = 2
const BOOM_BOXES = 3
const GAS_BLOCKS = 3
/** After this many whooshes, the gas runs out and the rest are safe. */
const MOST_WHOOSHES = 2
/** How many holes one whoosh can fill. */
const MOST_FILLED = 3

export interface Cell {
  col: number
  row: number
  treasure: boolean
  open: boolean
  kind: 'plain' | DigTwist
  /** Tough rock that was hit once. */
  cracked?: boolean
}

export type Board = Cell[][]

/** Row 0 is the surface. Treasure is never on the surface, and never touches other treasure sideways. */
export function newBoard(twists: DigTwist[] = []): Board {
  const board: Board = Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLS }, (_, col) => ({ col, row, treasure: false, open: false, kind: 'plain' })),
  )
  const besideTreasure = (c: Cell) => board[c.row][c.col - 1]?.treasure || board[c.row][c.col + 1]?.treasure
  scatter(board, TREASURES, (c) => !besideTreasure(c), { treasure: true })
  addTwists(board, twists)
  return board
}

/** Twists are never on the surface. Only tough rock can hide treasure. */
function addTwists(board: Board, twists: DigTwist[]): void {
  const free = (c: Cell) => !c.treasure && c.kind !== 'boom'
  if (twists.includes('tough')) for (const c of board[TOUGH_ROW]) c.kind = 'tough'
  if (twists.includes('boom')) scatter(board, BOOM_BOXES, free, { kind: 'boom' })
  // Gas blocks never touch, not even at the corners, so there is always a way around them.
  const awayFromGas = (c: Cell) => around(board, c).every((n) => n.kind !== 'gas')
  if (twists.includes('gas')) scatter(board, GAS_BLOCKS, (c) => free(c) && awayFromGas(c), { kind: 'gas' })
}

/** Changes a few random blocks below the surface, skipping any that do not fit. */
function scatter(board: Board, count: number, fits: (c: Cell) => boolean, change: Partial<Cell>): void {
  const spots = board.slice(1).flat()
  while (count > 0 && spots.length) {
    const [cell] = spots.splice(Math.floor(Math.random() * spots.length), 1)
    if (!fits(cell)) continue
    Object.assign(cell, change)
    count--
  }
}

const nextTo = (board: Board, c: Cell): Cell[] =>
  [board[c.row - 1]?.[c.col], board[c.row + 1]?.[c.col], board[c.row][c.col - 1], board[c.row][c.col + 1]].filter(Boolean)

/** The blocks on all sides, corners too. */
const around = (board: Board, c: Cell): Cell[] =>
  board.flat().filter((n) => n !== c && Math.abs(n.row - c.row) <= 1 && Math.abs(n.col - c.col) <= 1)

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

/** Hits a block he can reach. True if it broke. Tough rock only cracks the first time. */
export function hit(c: Cell): boolean {
  if (c.kind === 'tough' && !c.cracked) c.cracked = true
  else c.open = true
  return c.open
}

/** Blows up a boom box and every block around it. Other boom boxes stay, so they can go off next. */
export function blast(board: Board, box: Cell): { broken: Cell[]; boxes: Cell[] } {
  const hurt = around(board, box).filter((c) => !c.open)
  const boxes = hurt.filter((c) => c.kind === 'boom')
  const broken = [box, ...hurt.filter((c) => c.kind !== 'boom')]
  for (const c of broken) c.open = true
  return { broken, boxes }
}

/** Gas from a broken gas block blows dirt into the holes around it. Found treasure stays uncovered. */
export function whoosh(board: Board, vent: Cell): Cell[] {
  const filled = around(board, vent).filter((c) => c.open && !c.treasure).slice(0, MOST_FILLED)
  for (const c of filled) Object.assign(c, { open: false, kind: 'plain' })
  return filled
}

export const gasLeft = (board: Board): boolean => board.flat().some((c) => c.kind === 'gas' && !c.open)

/** Turns the gas off once he has been whooshed enough. Returns the blocks that just became safe. */
export function calmGas(board: Board, whooshes: number): Cell[] {
  if (whooshes < MOST_WHOOSHES) return []
  const calmed = board.flat().filter((c) => c.kind === 'gas' && !c.open)
  for (const c of calmed) c.kind = 'plain'
  return calmed
}
