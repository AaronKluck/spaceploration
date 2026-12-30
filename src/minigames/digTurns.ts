import type { DigTwist } from '../content/place'
import { blast, COLS, GAS_DRAIN, hit, openUp, ROWS, whoosh, type Board, type Cell } from './digBoard'

/** What the ground does by itself after every tap, and everything else that one tap sets off. */

/** Two layers slide after this many taps, and these are the ones: the first goes right, and the second goes left. */
export const BEAT = 3
export const SLIDING = [1, 2]
/** How far his lamp shines from every hole, and how many layers he sees without a hole. */
const LAMP = 2
const LIT_LAYERS = 2

/** A board with everything that changes on it. */
export interface Dig {
  board: Board
  twists: DigTwist[]
  taps: number
  /** How many layers are under the lava, and after how many taps it swallows the next one. */
  lava: number
  tide: number
}

/** What the ground did after a tap. */
export interface Turn {
  /** Holes that closed. */
  closed: Cell[]
  /** Loose sand that fell. */
  fell: Cell[]
  slid: boolean
  /** The layer that the lava swallowed. */
  sank: Cell[]
}

/** Everything that happens after a tap, in this order. */
export function endTurn(dig: Dig): Turn {
  const { board } = dig
  dig.taps++
  const closed = closeHoles(dig)
  const slid = dig.twists.includes('slide') && dig.taps % BEAT === 0
  if (slid) slide(board)
  const sank = dig.twists.includes('lava') && dig.taps % dig.tide === 0 ? rise(dig) : []
  const fell = dig.twists.includes('sand') ? settle(board) : []
  relight(dig)
  return { closed, fell, slid, sank }
}

/** Taps until the layers slide, or until the lava rises. */
export const tapsLeft = ({ taps }: Dig, every: number): number => every - (taps % every)

/** Soft ice slowly fills its holes. Found treasure keeps them open. */
function closeHoles({ board, twists }: Dig): Cell[] {
  if (!twists.includes('ooze')) return []
  const holes = board.flat().filter((c) => c.kind === 'ooze' && c.open && !c.treasure)
  for (const c of holes) c.left--
  const closed = holes.filter((c) => c.left <= 0)
  for (const c of closed) c.open = false
  return closed
}

/** Whoever leaves on one side comes back on the other. */
function slide(board: Board): void {
  const [right, left] = SLIDING.map((row) => board[row])
  right.unshift(right.pop()!)
  left.push(left.shift()!)
  for (const row of [right, left]) row.forEach((c, col) => (c.col = col))
}

/** The lava swallows the lowest layer that is left. */
function rise(dig: Dig): Cell[] {
  if (dig.lava === ROWS) return []
  const row = dig.board[ROWS - 1 - dig.lava++]
  for (const c of row) c.sunk = true
  return row
}

/** Loose sand falls until something holds it. Found treasure holds it, too. */
export function settle(board: Board): Cell[] {
  const fell = new Set<Cell>()
  for (let row = ROWS - 2; row >= 0; row--) {
    for (let col = 0; col < COLS; col++) {
      const sand = board[row][col]
      while (sand.kind === 'sand' && !sand.open && isEmpty(board[sand.row + 1]?.[col])) {
        fell.add(sand)
        swap(board, sand, board[sand.row + 1][col])
      }
    }
  }
  return [...fell]
}

const isEmpty = (c: Cell | undefined): boolean => !!c && c.open && !c.treasure && !c.sunk

function swap(board: Board, a: Cell, b: Cell): void {
  ;[a.row, b.row] = [b.row, a.row]
  for (const c of [a, b]) board[c.row][c.col] = c
}

/** Works out where it is too dark to see. */
export function relight({ board, twists }: Dig): void {
  if (!twists.includes('dark')) return
  const holes = board.flat().filter((c) => c.open)
  for (const c of board.flat()) c.dim = c.row >= LIT_LAYERS && !holes.some((hole) => Math.abs(hole.row - c.row) + Math.abs(hole.col - c.col) <= LAMP)
}

/** The lava got to some treasure first. */
export const isSwallowed = (board: Board): boolean => board.some((row) => row.some((c) => c.treasure && c.sunk && !c.open))

/** The way of a little animal, block by block, until it comes out at the edge. */
export function tunnel(board: Board, { row, col, way }: Cell): Cell[] {
  if (!way) return board.slice(row + 1).map((cells) => cells[col])
  return way > 0 ? board[row].slice(col + 1) : board[row].slice(0, col).reverse()
}

/** Opens a block and everything that it opens. Tough rock only cracks at first. Returns what is open now, one after the other. */
export function strike(board: Board, cell: Cell): Cell[] {
  if (cell.kind === 'burrow') return wake(board, cell)
  if (cell.kind === 'gate') return openAll(board.flat().filter((c) => c.kind === 'gate'))
  if (cell.kind !== 'boom') return hit(cell) ? [cell] : []
  const all: Cell[] = []
  for (const boxes = [cell]; boxes.length; ) {
    const { broken, boxes: more } = blast(board, boxes.pop()!)
    all.push(...broken)
    boxes.push(...more.filter((box) => !boxes.includes(box)))
  }
  return all
}

/** It digs a tunnel, and wakes up every other animal on its way. */
function wake(board: Board, first: Cell): Cell[] {
  const all: Cell[] = []
  for (const awake = [first]; awake.length; ) {
    const animal = awake.shift()!
    const way = tunnel(board, animal).filter((c) => !c.open)
    awake.push(...way.filter((c) => c.kind === 'burrow'))
    all.push(...openAll([animal, ...way]))
  }
  return all
}

function openAll(cells: Cell[]): Cell[] {
  const closed = cells.filter((c) => !c.open)
  closed.forEach(openUp)
  return closed
}

/** A whole tap, with everything after it. Returns how much battery it drained on top. */
export function tap(dig: Dig, cell: Cell): number {
  const { board } = dig
  const isVent = strike(board, cell).length > 0 && cell.kind === 'gas'
  if (isVent) whoosh(board, cell)
  endTurn(dig)
  return isVent ? GAS_DRAIN : 0
}

/** Blocks that open more than one block with one tap. */
export const helpersOn = (board: Board): Cell[] => board.flat().filter((c) => !c.open && !c.sunk && (c.kind === 'boom' || c.kind === 'burrow' || c.kind === 'gate'))
