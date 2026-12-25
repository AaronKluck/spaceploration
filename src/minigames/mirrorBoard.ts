/** The mirror puzzle, without any 3D, so it can be tested on its own. This file is the board and how light moves. */

export const SIZE = 6
const SPOTS = SIZE * SIZE

/** A square of the crater floor, counted from the back left. Row 0 is the back, where the light comes in. */
export type Spot = number
export const spotAt = (col: number, row: number): Spot => row * SIZE + col
export const colOf = (spot: Spot): number => spot % SIZE
export const rowOf = (spot: Spot): number => Math.floor(spot / SIZE)
export const allSpots = (): Spot[] => Array.from({ length: SPOTS }, (_, spot) => spot)

/** How a mirror stands, seen from above. Light that comes in from the back goes right from `\` and left from `/`. */
export type Turn = '\\' | '/'
export type Mirrors = ReadonlyMap<Spot, Turn>

export interface Board {
  /** The light comes in at the back of this column, and moves toward us. */
  entry: number
  /** Light stops at a rock. */
  rocks: ReadonlySet<Spot>
  /** Light shines on ice and keeps going. */
  ice: ReadonlySet<Spot>
  /** How many mirrors he has. */
  mirrors: number
}

/** One step to the side and one toward us. */
export type Way = readonly [number, number]
export const IN: Way = [0, 1]

/** Which way light goes after it hits a mirror. Both sides of a mirror are shiny. */
export const bounce = ([x, y]: Way, turn: Turn): Way => (turn === '\\' ? [y, x] : [-y || 0, -x || 0])

/** The next square, or undefined past the edge of the crater floor. */
export function nextSpot(spot: Spot, [x, y]: Way): Spot | undefined {
  const [col, row] = [colOf(spot) + x, rowOf(spot) + y]
  return col < 0 || row < 0 || col >= SIZE || row >= SIZE ? undefined : spotAt(col, row)
}

export interface Path {
  /** Every square the light crosses, in order. */
  spots: Spot[]
  /** Where in `spots` it bounced. */
  bounces: number[]
  /** Which way it was going at the end. */
  way: Way
  /** The rock that stopped it, if it did not leave the crater. */
  rock?: Spot
}

/** Follows the light through the crater. It can never go around forever, because it came in from outside. */
export function trace(board: Board, mirrors: Mirrors): Path {
  const path: Path = { spots: [], bounces: [], way: IN }
  for (let spot: Spot | undefined = board.entry; spot !== undefined; spot = nextSpot(spot, path.way)) {
    if (board.rocks.has(spot)) return { ...path, rock: spot }
    const turn = mirrors.get(spot)
    if (turn) {
      path.bounces.push(path.spots.length)
      path.way = bounce(path.way, turn)
    }
    path.spots.push(spot)
  }
  return path
}

/** The start of a path, up to the first mirror after this many bounces. The faint light shows him this much. */
export function firstPart(path: Path, bounces: number): Path {
  if (path.bounces.length <= bounces) return path
  return { spots: path.spots.slice(0, path.bounces[bounces] + 1), bounces: path.bounces.slice(0, bounces), way: path.way }
}

/** The ice that this path lights up, in order. */
export const litBy = (board: Board, { spots }: Path): Spot[] => [...new Set(spots.filter((s) => board.ice.has(s)))]
export const isSolved = (board: Board, mirrors: Mirrors): boolean => litBy(board, trace(board, mirrors)).length === board.ice.size

export const canHoldMirror = (board: Board, spot: Spot): boolean => !board.rocks.has(spot) && !board.ice.has(spot)

/**
 * What one tap does: put a mirror down, turn it, then take it away again.
 * Undefined if nothing can go there, or he has no mirrors left.
 */
export function tapSpot(board: Board, mirrors: Mirrors, spot: Spot): Mirrors | undefined {
  const turn = mirrors.get(spot)
  if (!turn && (!canHoldMirror(board, spot) || mirrors.size >= board.mirrors)) return undefined
  const after = new Map(mirrors)
  if (turn === '/') after.delete(spot)
  else after.set(spot, turn ? '/' : '\\')
  return after
}
