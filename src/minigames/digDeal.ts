import type { DigTwist } from '../content/place'
import { around, buried, emptyBoard, lights, touching, type Board, type Cell } from './digBoard'
import { plainToSee, planDig, workOut } from './digThinking'

/** Makes boards that can always be worked out without guessing. */

/** The row of hard rock, when a place has one. */
const TOUGH_ROW = 2
const BOOM_BOXES = 2
const GAS_BLOCKS = 3

/** How hard a dig is. On top of the best dig, every board gets a few spare bars of battery. */
interface Level {
  /** Boards to clear in one dig, one below the other. He gets each tool only once for all of them. */
  boards: number
  /** On every board. */
  treasures: number
  /** About this many blocks have lights. */
  scans: number
  /** At least this many treasures only show up by combining the lights of two or more blocks. */
  tricky: number
  spare: number
}

/** One for each jump from Earth. Anything farther uses the last one. */
const LEVELS: Level[] = [
  { boards: 1, treasures: 3, scans: 13, tricky: 0, spare: 3 },
  { boards: 1, treasures: 4, scans: 12, tricky: 1, spare: 3 },
  { boards: 1, treasures: 4, scans: 12, tricky: 2, spare: 3 },
  { boards: 1, treasures: 5, scans: 11, tricky: 3, spare: 3 },
  { boards: 1, treasures: 5, scans: 10, tricky: 4, spare: 3 },
  { boards: 1, treasures: 5, scans: 10, tricky: 4, spare: 3 },
  // He can have the radar and the robot from here on.
  { boards: 2, treasures: 5, scans: 10, tricky: 5, spare: 2 },
  { boards: 2, treasures: 6, scans: 9, tricky: 6, spare: 1 },
]
/** Extra battery after each time it ran out. */
const HELP = 2

export interface Deal {
  board: Board
  treasures: number
  battery: number
}

/** `jumps` is how many worlds out from Earth he is digging. */
export const levelAt = (jumps: number): Level => LEVELS[Math.min(jumps, LEVELS.length) - 1]

/** One board. */
export function deal(twists: DigTwist[] = [], jumps = 1, misses = 0): Deal {
  const { treasures, scans, tricky, spare } = levelAt(jumps)
  for (;;) {
    const board = bury(treasures, twists)
    scan(board, treasures, scans)
    if (!solvable(board, treasures) || treasures - plainToSee(board).size < tricky) continue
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
