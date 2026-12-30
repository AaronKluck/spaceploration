/** A station in space where he sees himself from a few steps ago. The rules only, without any pictures. */

/** A `plate` holds a door open as long as somebody stands on it. */
export type Kind = 'floor' | 'plate' | 'door' | 'goal'

export interface Tile {
  x: number
  y: number
  kind: Kind
  /** Which plates and doors belong together. */
  color?: number
}

export interface Board {
  tiles: Tile[]
  start: number
  goal: number
  /** The tiles next to every tile. */
  next: number[][]
  /** How many steps every echo is behind him. Light that goes around twice comes later. */
  late: number[]
  /** How many steps he has. */
  steps: number
}

/** Where he has been, from now back to where his last echo is. */
export type Trail = number[]

const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]]

export function boardOf(tiles: Tile[], start: number, late: number[], steps: number): Board {
  const find = (x: number, y: number): number => tiles.findIndex((one) => one.x === x && one.y === y)
  const next = tiles.map(({ x, y }) => WAYS.map(([dx, dy]) => find(x + dx, y + dy)).filter((i) => i >= 0))
  return { tiles, start, goal: tiles.findIndex(({ kind }) => kind === 'goal'), next, late, steps }
}

/** He has been standing there for a while, so his echoes are there too. */
export const startOf = ({ start, late }: Board): Trail => Array<number>(Math.max(0, ...late) + 1).fill(start)

/** Everybody who can stand on a plate: he and his echoes. */
export const standing = ({ late }: Board, trail: Trail): number[] => [trail[0], ...late.map((steps) => trail[steps])]

/** A door is open while somebody stands on every plate of its color. */
export function isOpen({ tiles }: Board, there: number[], door: number): boolean {
  const { color } = tiles[door]
  return tiles.every((tile, i) => tile.kind !== 'plate' || tile.color !== color || there.includes(i))
}

/** Where he can be after the next step. Staying where he is counts as one, too. Echoes are only light, so nobody is ever in the way. */
export function movesFrom(board: Board, trail: Trail): number[] {
  const there = standing(board, trail)
  return [...board.next[trail[0]].filter((i) => board.tiles[i].kind !== 'door' || isOpen(board, there, i)), trail[0]]
}

/** His echoes only move when he does. */
export const after = (trail: Trail, to: number): Trail => [to, ...trail.slice(0, -1)]

export const isWon = ({ goal }: Board, [at]: Trail): boolean => at === goal

/** Which buttons open this door. */
export const platesOf = ({ tiles }: Board, door: number): number[] => tiles.flatMap(({ kind, color }, i) => (kind === 'plate' && color === tiles[door].color ? [i] : []))

/** One of its doors needs two buttons at the same time. */
export const hasPair = (board: Board): boolean => board.tiles.some(({ kind }, i) => kind === 'door' && platesOf(board, i).length > 1)

/**
 * In how many steps an echo opens this door, if it is on its way there already. 0 is now. Where he goes himself is not
 * certain, so it does not count, unless `him` is the tile where he waits.
 */
export function opensIn(board: Board, trail: Trail, door: number, him = -1): number | undefined {
  const longest = Math.min(...board.late)
  let ahead = trail
  for (let steps = 0; steps <= longest; steps++) {
    if (isOpen(board, standing(board, ahead), door)) return steps
    ahead = after(ahead, him)
  }
  return undefined
}

/**
 * Which way he wants to go, when his finger is on a tile and maybe also on something tall that stands in front of it. A
 * gate and he himself can hide the tile behind them, so the tile comes first.
 */
export function meant(board: Board, at: number, tile: number | undefined, tall: number | undefined): number | undefined {
  return towards(board, at, tile) ?? towards(board, at, tall)
}

/**
 * The tile next to him on the straight way to `far`. A tile that is not straight ahead could mean two ways, so it means
 * none. Neither does he himself: there is a button for waiting, and every step counts.
 */
function towards({ tiles, next }: Board, at: number, far: number | undefined): number | undefined {
  if (far === undefined) return undefined
  const [x, y] = [tiles[far].x - tiles[at].x, tiles[far].y - tiles[at].y]
  if (x && y) return undefined
  return next[at].find((i) => tiles[i].x === tiles[at].x + Math.sign(x) && tiles[i].y === tiles[at].y + Math.sign(y))
}
