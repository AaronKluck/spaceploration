import { COLS, copyOf, lights, reachable, touching, type Board, type Cell } from './digBoard'
import { strike } from './digTurns'

/** How a clever player thinks: work out where the treasure is from the lights, then plan the shortest dig. */

/** What somebody knows: where treasure is, and where there is none. */
interface Known {
  treasure: Set<Cell>
  empty: Set<Cell>
}

/** Every treasure that can be worked out for certain from what is on the screen, and nothing else. */
export function workOut(board: Board, total: number): Set<Cell> {
  const known = inPlainSight(board)
  const { treasure, empty } = known
  const clues = cluesOn(board)
  // Keep going around the clues until a whole round teaches nothing new.
  for (let before = -1; before !== treasure.size + empty.size && treasure.size < total; ) {
    before = treasure.size + empty.size
    for (const clue of clues) readClue(board, clue, known)
  }
  return treasure
}

const hasLights = (c: Cell): boolean => c.scanned && !c.dim
const cluesOn = (board: Board): Cell[] => board.flat().filter(hasLights)
/** Blocks that look like nothing special, so there could be something in them. */
const canHide = ({ kind }: Cell): boolean => kind === 'plain' || kind === 'tough' || kind === 'ooze'

/** What he can see without thinking: holes, blocks with lights, special blocks, and whatever the radar saw. */
function inPlainSight(board: Board): Known {
  const seen = board.flat().filter((c) => c.open || c.looked || hasLights(c) || !canHide(c))
  return { treasure: new Set(seen.filter((c) => c.treasure)), empty: new Set(seen.filter((c) => !c.treasure)) }
}

/** Every treasure that a single block with lights gives away, without combining it with another one. */
export function plainToSee(board: Board): Set<Cell> {
  const { treasure, empty } = inPlainSight(board)
  const readAlone = (clue: Cell) => {
    const found = new Set(treasure)
    readClue(board, clue, { treasure: found, empty: new Set(empty) })
    return [...found]
  }
  return new Set([...treasure, ...cluesOn(board).flatMap(readAlone)])
}

/** Looks at one block with lights. Either its lights are all explained, or only the right number of places are left. */
function readClue(board: Board, clue: Cell, { treasure, empty }: Known): void {
  const sides = touching(board, clue)
  const unsure = sides.filter((c) => !treasure.has(c) && !empty.has(c))
  const missing = lights(board, clue) - sides.filter((c) => treasure.has(c)).length
  if (missing === 0) unsure.forEach((c) => empty.add(c))
  else if (missing === unsure.length) unsure.forEach((c) => treasure.add(c))
}

/**
 * The fewest taps found that dig up all of these, trying the boom boxes in every order. Never touches gas.
 * Empty if there is no way, which can happen in a corner between gas and a boom box.
 */
export function planDig(board: Board, wanted: Cell[]): Cell[] {
  const boxes = board.flat().filter((c) => c.kind === 'boom' && !c.open)
  const plans = orders(boxes).map((order) => tapsFor(board, wanted, order)).filter((plan) => plan.length)
  return plans.sort((a, b) => a.length - b.length)[0] ?? []
}

/** Every way to use some, all or none of these, in every order. */
const orders = <T>(items: T[]): T[][] => [
  [],
  ...items.flatMap((item) => orders(items.filter((other) => other !== item)).map((rest) => [item, ...rest])),
]

/** Blows up these boxes in order, then digs to the nearest treasure until none is left. Empty if something is out of reach. */
function tapsFor(board: Board, wanted: Cell[], boxes: Cell[]): Cell[] {
  const trial = copyOf(board)
  const same = (c: Cell) => trial[c.row][c.col]
  const taps: Cell[] = []
  for (const goals of [...boxes.map((box) => [box]), ...wanted.map(() => wanted)]) {
    const left = goals.map(same).filter((c) => !c.open)
    if (!left.length) continue
    const path = shortestPath(trial, left, tapsToBreak)
    if (!path.length) return []
    for (const c of path) {
      do taps.push(board[c.row][c.col])
      while (!strike(trial, c).length)
    }
  }
  return taps
}

export const tapsToBreak = (c: Cell): number => (c.kind === 'tough' && !c.cracked ? 2 : 1)

/** Blocks that do something when he taps them, so nobody digs through them on the way to somewhere else. */
const isSpecial = ({ kind }: Cell): boolean => kind === 'gas' || kind === 'boom' || kind === 'burrow' || kind === 'gate'

/**
 * The cheapest blocks to dig through, ending at the nearest goal. Empty if there is no way around the special blocks.
 * Dealing one board calls this thousands of times, so it keeps to plain lists.
 */
export function shortestPath(board: Board, goals: Cell[], cost: (c: Cell) => number): Cell[] {
  const cells = board.flat()
  const taps = cells.map((c) => (reachable(board, c) ? cost(c) : Infinity))
  const from: (Cell | undefined)[] = []
  const isDone: boolean[] = []
  for (;;) {
    const at = nearest(taps, isDone)
    const cell = cells[at]
    if (!cell || goals.includes(cell)) return trace(cell, (c) => from[indexOf(c)])
    isDone[at] = true
    if (isSpecial(cell)) continue
    for (const next of touching(board, cell)) {
      if (next.open || next.sunk || taps[at] + cost(next) >= taps[indexOf(next)]) continue
      taps[indexOf(next)] = taps[at] + cost(next)
      from[indexOf(next)] = cell
    }
  }
}

const indexOf = (c: Cell): number => c.row * COLS + c.col

/** Where the fewest taps are, of those that are not done. -1 if there is no way to any of them. */
function nearest(taps: number[], isDone: boolean[]): number {
  let best = -1
  for (let i = 0; i < taps.length; i++) if (!isDone[i] && taps[i] < (taps[best] ?? Infinity)) best = i
  return best
}

function trace(end: Cell | undefined, from: (c: Cell) => Cell | undefined): Cell[] {
  const path: Cell[] = []
  for (let c = end; c; c = from(c)) path.unshift(c)
  return path
}
