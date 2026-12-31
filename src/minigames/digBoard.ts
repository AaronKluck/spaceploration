/** The digging puzzle, without any 3D, so it can be tested on its own. This file is the board and the moves. */

export const COLS = 8
export const ROWS = 4
/** Every tap uses one bar of battery. Gas uses up this many more. */
export const GAS_DRAIN = 2
/** How many holes one whoosh can fill. */
const MOST_FILLED = 3
/** A hole in soft ice closes after this many taps, and the one that opened it counts. With one more, the ice made almost no difference. */
export const OOZE_HOLDS = 2
/** How many columns the ice radar looks under. */
export const RADAR_WIDTH = 3

/** `ooze` is soft ice, and `burrow` a little animal that digs. The others are named like their twist. */
export type Kind = 'plain' | 'tough' | 'boom' | 'gas' | 'sand' | 'ooze' | 'gate' | 'burrow'

export interface Cell {
  /** Stays the same when the block moves. */
  id: number
  col: number
  row: number
  treasure: boolean
  open: boolean
  kind: Kind
  /** Has lights that count the treasure touching it. Every hole gets them too. */
  scanned: boolean
  /** Tough rock that was hit once. */
  cracked: boolean
  /** The ice radar saw what is inside. */
  looked: boolean
  /** Too dark to see its lights. */
  dim: boolean
  /** Taps left until a hole in soft ice closes. */
  left: number
  /** Which way a little animal digs: left, down or right. */
  way: -1 | 0 | 1
  /** Under the lava, with everything in it. */
  sunk: boolean
}

export type Board = Cell[][]

/** Row 0 is the surface. */
export const emptyBoard = (): Board =>
  Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLS }, (_, col) => ({ id: row * COLS + col, col, row, treasure: false, open: false, kind: 'plain', scanned: false, cracked: false, looked: false, dim: false, left: 0, way: 0, sunk: false })),
  )

/** A copy to try things on. Much quicker than `structuredClone`, and planning makes a lot of them. */
export const copyOf = (board: Board): Board => board.map((row) => row.map((c) => ({ ...c })))

/** The blocks on the four sides. */
export const touching = (board: Board, c: Cell): Cell[] =>
  [board[c.row - 1]?.[c.col], board[c.row + 1]?.[c.col], board[c.row][c.col - 1], board[c.row][c.col + 1]].filter(Boolean)

/** The blocks on all sides, corners too. */
export const around = (board: Board, c: Cell): Cell[] =>
  board.flat().filter((n) => n !== c && Math.abs(n.row - c.row) <= 1 && Math.abs(n.col - c.col) <= 1)

/** How many lights a block has: one for each treasure on its four sides, found or not. */
export const lights = (board: Board, c: Cell): number => touching(board, c).filter((n) => n.treasure).length

/** A block can be dug if it is on the surface or beside a hole. */
export const reachable = (board: Board, c: Cell): boolean =>
  !c.open && !c.sunk && (c.row === 0 || touching(board, c).some((n) => n.open && !n.sunk))

export const buried = (board: Board): Cell[] => board.flat().filter((c) => c.treasure && !c.open)

/** Hits a block he can reach. True if it broke. Tough rock only cracks the first time. */
export function hit(c: Cell): boolean {
  if (c.kind === 'tough' && !c.cracked) c.cracked = true
  else openUp(c)
  return c.open
}

export function openUp(c: Cell): void {
  c.open = true
  c.scanned = !c.treasure
  if (c.kind === 'ooze') c.left = OOZE_HOLDS
}

/** Blows up a boom box and every block around it. Other boom boxes stay, so they can go off next. */
export function blast(board: Board, box: Cell): { broken: Cell[]; boxes: Cell[] } {
  const hurt = around(board, box).filter((c) => !c.open && !c.sunk)
  const boxes = hurt.filter((c) => c.kind === 'boom')
  const broken = [box, ...hurt.filter((c) => c.kind !== 'boom')]
  broken.forEach(openUp)
  return { broken, boxes }
}

/** Gas from a broken gas block blows dirt into the holes around it. Found treasure stays uncovered. */
export function whoosh(board: Board, vent: Cell): Cell[] {
  const filled = around(board, vent).filter((c) => c.open && !c.treasure).slice(0, MOST_FILLED)
  for (const c of filled) Object.assign(c, { open: false, kind: 'plain' })
  return filled
}

/** The blocks in some columns side by side, from the surface down. Near an edge they shift over, so they all fit. */
export function strip(board: Board, middle: number, width: number): Cell[] {
  const first = Math.min(Math.max(0, middle - Math.floor(width / 2)), COLS - width)
  return board.flatMap((row) => row.slice(first, first + width))
}

/** The robot melts through any block with one try. Gas just leaks out. Boom boxes go off instead, so use `blast` for those. */
export const melt = (c: Cell): void => openUp(c)
