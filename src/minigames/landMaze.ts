/** The way down a cliff, without any 3D: ledges with holes, and walls with openings. Some ways lead nowhere. */

/** The middle of each of the three ways down. */
export const COLUMNS = [-5.6, 0, 5.6]
/** From one ledge to the next. */
export const ROW = 8.5
/** How big a stone is, from its middle to its side. */
export const STONE = 0.8
/** Where the stones between the columns stand. */
const EDGES = [-8.4, -2.8, 2.8, 8.4]

export const nearestColumn = (x: number): number =>
  COLUMNS.reduce((best, at, col) => (Math.abs(at - x) < Math.abs(COLUMNS[best] - x) ? col : best), 0)

/** A space he can be in. Level 0 is on the ground, and the top level is the open sky. */
export interface Spot {
  col: number
  level: number
}

export interface Maze {
  rows: number
  /** `holes[level][col]`: he can drop into this spot from above. */
  holes: boolean[][]
  /** `doors[level][i]`: he can go sideways between columns i and i + 1. */
  doors: boolean[][]
  start: number
  ring: number
  /** The shortest way from the start to the ring. */
  route: Spot[]
}

export interface Stone {
  x: number
  y: number
}

/** Makes mazes until one is worth solving. At least `wrongTurns` of the places he can get to lead nowhere. With 2 or 3 ledges, up to 3 is always possible. */
export function newMaze(rows: number, random: () => number = Math.random, wrongTurns = 1): Maze {
  for (;;) {
    const maze = anyMaze(rows, random)
    if (isPuzzle(maze) && wrongTurnsIn(maze) >= wrongTurns) return maze
  }
}

/** How many places he can get to where there is no way to the ring anymore. */
export function wrongTurnsIn(maze: Maze): number {
  const from = { col: maze.start, level: maze.rows }
  const all = COLUMNS.flatMap((_, col) => Array.from({ length: maze.rows }, (_, level) => ({ col, level })))
  return all.filter((spot) => wayFrom(maze, from, spot).length && !wayFrom(maze, spot).length).length
}

function anyMaze(rows: number, random: () => number): Maze {
  const flags = (many: number) => Array.from({ length: rows }, () => Array.from({ length: many }, () => random() < 0.5))
  const pick = () => Math.floor(random() * COLUMNS.length)
  const maze = { rows, holes: flags(COLUMNS.length), doors: flags(COLUMNS.length - 1), start: pick(), ring: pick() }
  return { ...maze, route: wayFrom(maze, { col: maze.start, level: rows }) }
}

/** There is a way, but he has to turn on every level, and at least one hole at the top is a trap. */
function isPuzzle(maze: Maze): boolean {
  const { rows, holes, ring, route } = maze
  const straightDown = holes.every((level) => level[ring])
  const trap = holes[rows - 1].some((open, col) => open && !wayFrom(maze, { col, level: rows - 1 }).length)
  return route.length > 0 && !straightDown && trap && !hasShortcut(maze)
}

/** Two holes in a row, one right below the other, that lead to the ring. As a dead end, they are a fine trap. */
function hasShortcut(maze: Maze): boolean {
  const { holes } = maze
  return holes.slice(1).some((above, level) => above.some((open, col) => open && holes[level][col] && wayFrom(maze, { col, level }).length > 0))
}

/** The shortest way from a spot to the ring, or to another spot, or nothing. He can only go down and sideways. */
export function wayFrom(maze: Omit<Maze, 'route'>, from: Spot, to: Spot = { col: maze.ring, level: 0 }): Spot[] {
  const ways = [[from]]
  const seen = new Set<string>()
  for (const way of ways) {
    const { col, level } = way[way.length - 1]
    if (level === to.level && col === to.col) return way
    if (seen.has(`${col} ${level}`)) continue
    seen.add(`${col} ${level}`)
    const door = (i: number) => level === maze.rows || maze.doors[level][i]
    if (level > 0 && maze.holes[level - 1][col]) ways.push([...way, { col, level: level - 1 }])
    if (col > 0 && door(col - 1)) ways.push([...way, { col: col - 1, level }])
    if (col < 2 && door(col)) ways.push([...way, { col: col + 1, level }])
  }
  return []
}

/** There is no way to the ring from this place on the cliff. */
export function isDeadEnd(maze: Maze, x: number, y: number): boolean {
  const level = Math.min(maze.rows, Math.floor(y / ROW))
  return !wayFrom(maze, { col: nearestColumn(x), level }).length
}

/** Where every stone goes. */
export function stonesOf(maze: Maze): Stone[] {
  return maze.holes.flatMap((_, level) => [...ledge(maze, level), ...walls(maze, level)])
}

/** Three stones side by side close one column. */
const across = (col: number, y: number): Stone[] => [-1.4, 0, 1.4].map((dx) => ({ x: COLUMNS[col] + dx, y }))

/** The ledge above a level. Level 0 also has rocks on the ground, everywhere but the ring. */
function ledge({ holes, ring }: Maze, level: number): Stone[] {
  const top = (level + 1) * ROW
  const closed = COLUMNS.flatMap((_, col) => (holes[level][col] ? [] : across(col, top)))
  const rocks = COLUMNS.flatMap((_, col) => (level > 0 || col === ring ? [] : across(col, 0.4)))
  return [...EDGES.map((x) => ({ x, y: top })), ...closed, ...rocks]
}

function walls({ doors }: Maze, level: number): Stone[] {
  const heights = level === 0 ? [0.2, 1.7, 3.4, 5.1, 6.8] : [1.7, 3.4, 5.1, 6.8]
  const closed = EDGES.filter((_, i) => !doors[level][i - 1])
  return closed.flatMap((x) => heights.map((up) => ({ x, y: level * ROW + up })))
}
