import type { DigTwist } from '../content/place'
import { around, buried, emptyBoard, lights, touching, type Board, type Cell } from './digBoard'
import { planDig, workOut } from './digThinking'

/** Makes boards that can always be worked out without guessing. */

/** The row of hard rock, when a place has one. */
const TOUGH_ROW = 2
const BOOM_BOXES = 2
const GAS_BLOCKS = 3

/** The more twists a place has, the more treasure and the fewer lights. */
const LEVELS = [
  { treasures: 3, scans: 13, spare: 3 },
  { treasures: 4, scans: 12, spare: 3 },
  { treasures: 5, scans: 11, spare: 3 },
]
/** Extra battery after each time it ran out. */
const HELP = 2

export interface Deal {
  board: Board
  treasures: number
  battery: number
}

export function deal(twists: DigTwist[] = [], misses = 0): Deal {
  const { treasures, scans, spare } = LEVELS[Math.min(twists.length, LEVELS.length - 1)]
  for (;;) {
    const board = bury(treasures, twists)
    scan(board, treasures, scans)
    if (!solvable(board, treasures)) continue
    const best = planDig(board, buried(board))
    if (best.length) return { board, treasures, battery: best.length + spare + misses * HELP }
  }
}

const solvable = (board: Board, treasures: number): boolean => workOut(board, treasures).size === treasures

/** Hides the treasure and the twists, always below the surface. Only plain and tough rock can hide treasure. */
function bury(treasures: number, twists: DigTwist[]): Board {
  const board = emptyBoard()
  const free = (c: Cell) => !c.treasure && c.kind !== 'boom'
  scatter(board, treasures, (c) => touching(board, c).every((n) => !n.treasure), { treasure: true })
  if (twists.includes('tough')) for (const c of board[TOUGH_ROW]) c.kind = 'tough'
  if (twists.includes('boom')) scatter(board, BOOM_BOXES, free, { kind: 'boom' })
  // Gas blocks never touch, not even at the corners, so they cannot make a wall by themselves.
  const awayFromGas = (c: Cell) => around(board, c).every((n) => n.kind !== 'gas')
  if (twists.includes('gas')) scatter(board, GAS_BLOCKS, (c) => free(c) && awayFromGas(c), { kind: 'gas' })
  return board
}

/** Changes a few random blocks below the surface, skipping any that do not fit. */
function scatter(board: Board, count: number, fits: (c: Cell) => boolean, change: Partial<Cell>): void {
  for (const cell of shuffle(board.slice(1).flat())) {
    if (!count) return
    if (!fits(cell)) continue
    Object.assign(cell, change)
    count--
  }
}

/** Puts a panel on every block that can have one, then takes some away while the puzzle still works. Dark ones go first. */
function scan(board: Board, treasures: number, keep: number): void {
  const canHaveOne = board.flat().filter((c) => !c.treasure && (c.kind === 'plain' || c.kind === 'tough'))
  const isLit = (c: Cell) => lights(board, c) > 0
  const spots = shuffle(canHaveOne).sort((a, b) => Number(isLit(a)) - Number(isLit(b)))
  for (const c of spots) c.scanned = true
  let left = spots.length
  for (const c of spots) {
    if (left <= keep) return
    c.scanned = false
    if (solvable(board, treasures)) left--
    else c.scanned = true
  }
}

function shuffle<T>(list: T[]): T[] {
  return list.map((item) => ({ item, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ item }) => item)
}
