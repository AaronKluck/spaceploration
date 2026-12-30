import type { DigLevel, DigTwist } from '../content/place'
import { around, buried, COLS, emptyBoard, lights, touching, type Board, type Cell, type Kind } from './digBoard'
import { mostTaps, plan, shuffle } from './digPlanner'
import { plainToSee, workOut } from './digThinking'
import { relight, tunnel, type Dig } from './digTurns'

/** Makes boards that can always be worked out without guessing. */

/** The row of hard rock, and the rows of soft ice, when a place has them. */
const TOUGH_ROW = 2
const OOZE_ROWS = [1, 2]
const BOOM_BOXES = 2
const GAS_BLOCKS = 3
const SAND_BLOCKS = 9
const ANIMALS = 2
/** Taps until the lava swallows a layer. */
const TIDE = 6

/** One for each jump from Earth. Anything farther uses the last one. */
const LEVELS: DigLevel[] = [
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
  dig: Dig
  treasures: number
  battery: number
  /** A good way to win, by the ids of the blocks to tap. */
  taps: number[]
}

/** How hard it is this many worlds out from Earth. */
export const levelAt = (jumps: number): DigLevel => LEVELS[Math.min(jumps, LEVELS.length) - 1]

/** One board. */
export function deal(twists: DigTwist[] = [], level = levelAt(1), misses = 0): Deal {
  const { treasures, tricky, spare } = level
  for (;;) {
    const dig: Dig = { board: bury(treasures, twists), twists, taps: 0, lava: 0, tide: TIDE + misses }
    const most = mostTaps(dig)
    if (!most || !addLights(dig, level) || treasures - plainToSee(dig.board).size < tricky) continue
    relight(dig)
    const taps = plan(dig, buried(dig.board), most)
    if (taps) return { dig, treasures, battery: taps.length + spare + misses * HELP, taps }
  }
}

/** Hides the treasure and everything special. Treasure is always below the surface, in blocks that look like nothing special. */
function bury(treasures: number, twists: DigTwist[]): Board {
  const board = emptyBoard()
  const has = (twist: DigTwist) => twists.includes(twist)
  if (has('tough')) for (const c of board[TOUGH_ROW]) c.kind = 'tough'
  if (has('ooze')) for (const c of OOZE_ROWS.flatMap((row) => board[row])) c.kind = 'ooze'
  scatter(board, treasures, (c) => touching(board, c).every((n) => !n.treasure), { treasure: true })
  if (has('boom')) scatter(board, BOOM_BOXES, isFree, { kind: 'boom' })
  // Gas blocks never touch, not even at the corners, so they cannot make a wall by themselves.
  if (has('gas')) scatter(board, GAS_BLOCKS, awayFrom(board, 'gas'), { kind: 'gas' })
  if (has('sand')) scatter(board, SAND_BLOCKS, (c) => isFree(c) && c.row < 3, { kind: 'sand' })
  if (has('gates')) addGates(board)
  if (has('burrow')) addAnimals(board)
  return board
}

const isFree = (c: Cell): boolean => !c.treasure && (c.kind === 'plain' || c.kind === 'tough' || c.kind === 'ooze')
const awayFrom = (board: Board, kind: Kind) => (c: Cell) => isFree(c) && around(board, c).every((n) => n.kind !== kind)

/** Changes a few random blocks below the surface, skipping any that do not fit. */
function scatter(board: Board, count: number, fits: (c: Cell) => boolean, change: Partial<Cell>): Cell[] {
  const changed: Cell[] = []
  for (const cell of shuffle(board.slice(1).flat())) {
    if (changed.length === count) break
    if (fits(cell)) changed.push(Object.assign(cell, change))
  }
  return changed
}

/** One close to the surface, and one deep down on the other side. */
function addGates(board: Board): void {
  const [high] = scatter(board, 1, (c) => isFree(c) && c.row === 1, { kind: 'gate' })
  if (high) scatter(board, 1, (c) => isFree(c) && c.row === 3 && Math.abs(c.col - high.col) >= COLS / 2 - 1, { kind: 'gate' })
}

/** Each of them looks the way where it has the most to dig. */
function addAnimals(board: Board): void {
  for (const c of scatter(board, ANIMALS, (c) => awayFrom(board, 'burrow')(c) && c.row < 3, { kind: 'burrow' })) {
    const far = (way: Cell['way']) => tunnel(board, { ...c, way }).length
    c.way = shuffle([-1, 0, 1] as const).reduce((a, b) => (far(b) > far(a) ? b : a))
  }
}

/** Puts a panel on every block that can have one, then takes some away while the puzzle still works. Dark ones go first. False if it never works. */
function addLights(dig: Dig, { treasures, scans }: DigLevel): boolean {
  const works = () => (dig.twists.includes('dark') ? !!plan(dig, []) : workOut(dig.board, treasures).size === treasures)
  const isLit = (c: Cell) => lights(dig.board, c) > 0
  const spots = shuffle(dig.board.flat().filter(isFree)).sort((a, b) => Number(isLit(a)) - Number(isLit(b)))
  for (const c of spots) c.scanned = true
  if (!works()) return false
  let left = spots.length
  for (const c of spots) {
    if (left <= scans) break
    c.scanned = false
    if (works()) left--
    else c.scanned = true
  }
  return true
}

