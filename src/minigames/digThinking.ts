import { blast, hit, lights, reachable, touching, type Board, type Cell } from './digBoard'

/** How a clever player thinks: work out where the treasure is from the lights, then plan the shortest dig. */

/** Every treasure that can be worked out for certain from what is on the screen, and nothing else. */
export function workOut(board: Board, total: number): Set<Cell> {
  const { treasure, empty } = inPlainSight(board)
  const clues = board.flat().filter((c) => c.scanned)
  // Keep going around the clues until a whole round teaches nothing new.
  for (let known = -1; known !== treasure.size + empty.size && treasure.size < total; ) {
    known = treasure.size + empty.size
    for (const clue of clues) readClue(board, clue, treasure, empty)
  }
  return treasure
}

/** What he can see without thinking: holes, blocks with lights, twists, and whatever the radar saw. */
function inPlainSight(board: Board): { treasure: Set<Cell>; empty: Set<Cell> } {
  const seen = board.flat().filter((c) => c.open || c.looked || c.scanned || c.kind === 'boom' || c.kind === 'gas')
  return { treasure: new Set(seen.filter((c) => c.treasure)), empty: new Set(seen.filter((c) => !c.treasure)) }
}

/** Every treasure that a single block with lights gives away, without combining it with another one. */
export function plainToSee(board: Board): Set<Cell> {
  const { treasure, empty } = inPlainSight(board)
  const clues = board.flat().filter((c) => c.scanned)
  const readAlone = (clue: Cell) => {
    const found = new Set(treasure)
    readClue(board, clue, found, new Set(empty))
    return [...found]
  }
  return new Set([...treasure, ...clues.flatMap(readAlone)])
}

/** Looks at one block with lights. Either its lights are all explained, or only the right number of places are left. */
function readClue(board: Board, clue: Cell, treasure: Set<Cell>, empty: Set<Cell>): void {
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
  const trial = structuredClone(board)
  const same = (c: Cell) => trial[c.row][c.col]
  const taps: Cell[] = []
  for (const goals of [...boxes.map((box) => [box]), ...wanted.map(() => wanted)]) {
    const left = goals.map(same).filter((c) => !c.open)
    if (!left.length) continue
    const path = shortestPath(trial, left)
    if (!path.length) return []
    for (const c of path) {
      do taps.push(board[c.row][c.col])
      while (!strike(trial, c))
    }
  }
  return taps
}

/** One tap with everything it sets off. True once the block is gone. */
export function strike(board: Board, cell: Cell): boolean {
  if (cell.kind !== 'boom') return hit(cell)
  for (const boxes = [cell]; boxes.length; ) boxes.push(...blast(board, boxes.pop()!).boxes)
  return true
}

const tapsToBreak = (c: Cell): number => (c.kind === 'tough' && !c.cracked ? 2 : 1)

/** The cheapest blocks to dig through, ending at the nearest goal. Empty if there is no way around gas and boom boxes. */
function shortestPath(board: Board, goals: Cell[]): Cell[] {
  const paths = new Map(board.flat().filter((c) => reachable(board, c)).map((c) => [c, { taps: tapsToBreak(c), from: null as Cell | null }]))
  const todo = new Set(paths.keys())
  while (todo.size) {
    const cell = [...todo].reduce((a, b) => (paths.get(b)!.taps < paths.get(a)!.taps ? b : a))
    if (goals.includes(cell)) return trace(cell, (c) => paths.get(c)!.from)
    todo.delete(cell)
    if (cell.kind === 'gas' || cell.kind === 'boom') continue
    for (const next of touching(board, cell).filter((c) => !c.open)) {
      const taps = paths.get(cell)!.taps + tapsToBreak(next)
      if (taps >= (paths.get(next)?.taps ?? Infinity)) continue
      paths.set(next, { taps, from: cell })
      todo.add(next)
    }
  }
  return []
}

function trace(end: Cell, from: (c: Cell) => Cell | null): Cell[] {
  const path = [end]
  for (let c = from(end); c; c = from(c)) path.unshift(c)
  return path
}
