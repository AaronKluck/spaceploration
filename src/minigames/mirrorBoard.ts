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
  /** Mirrors that are frozen stuck. He can't turn them or take them away. */
  stuck: Mirrors
  /** Half window, half mirror: some light goes straight on, and some bounces. They can't move either. */
  halves: Mirrors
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

/** One beam of light. Every half mirror starts another one. */
export interface Path {
  /** Every square the light crosses, in order. A beam from a half mirror starts on its square. */
  spots: Spot[]
  /** Where in `spots` it hit a mirror. */
  bounces: number[]
  /** Which way it was going at the end. */
  way: Way
  /** How many squares and mirrors the light had behind it when this beam started. */
  before: { steps: number; bounces: number }
  /** The rock that stopped it, if it did not leave the crater. */
  rock?: Spot
  /** True if this is only the start of the beam. */
  isCut?: boolean
}

/** All the beams, the one from the Sun first. */
export type Light = Path[]

/** Follows the light through the crater. */
export function trace(board: Board, mirrors: Mirrors): Light {
  const light: Light = [{ spots: [], bounces: [], way: IN, before: { steps: 0, bounces: 0 } }]
  /** Every way that light already left a half mirror. Without this, it could go around forever. */
  const seen = new Set<string>()
  const isNew = (spot: Spot, way: Way) => seen.size < seen.add(`${spot} ${way}`).size
  // This list grows while we go through it.
  for (const path of light) followBeam(board, mirrors, path, isNew, (half) => light.push(half))
  return light
}

function followBeam(board: Board, mirrors: Mirrors, path: Path, isNew: (spot: Spot, way: Way) => boolean, split: (half: Path) => void): void {
  let spot = path.spots.length ? nextSpot(path.spots[0], path.way) : board.entry
  for (; spot !== undefined; spot = nextSpot(spot, path.way)) {
    if (board.rocks.has(spot)) return void (path.rock = spot)
    const [turn, half] = [mirrors.get(spot) ?? board.stuck.get(spot), board.halves.get(spot)]
    if (turn || half) path.bounces.push(path.spots.length)
    path.spots.push(spot)
    if (turn) path.way = bounce(path.way, turn)
    if (!half) continue
    const way = bounce(path.way, half)
    const before = { steps: path.before.steps + path.spots.length - 1, bounces: path.before.bounces + path.bounces.length }
    if (isNew(spot, way)) split({ spots: [spot], bounces: [], way, before })
    if (!isNew(spot, path.way)) return
  }
}

/** The start of the light, up to the first mirror after this many bounces. The thin light shows him this much. */
export const firstPart = (light: Light, bounces: number): Light =>
  light.filter(({ before }) => before.bounces <= bounces).map((path) => startOf(path, bounces - path.before.bounces))

function startOf(path: Path, bounces: number): Path {
  if (path.bounces.length <= bounces) return path
  return { ...path, spots: path.spots.slice(0, path.bounces[bounces] + 1), bounces: path.bounces.slice(0, bounces), rock: undefined, isCut: true }
}

/** The ice that this light touches. */
export const litBy = (board: Board, light: Light): Spot[] => [...new Set(light.flatMap(({ spots }) => spots.filter((s) => board.ice.has(s))))]
export const isSolved = (board: Board, mirrors: Mirrors): boolean => litBy(board, trace(board, mirrors)).length === board.ice.size

export const canHoldMirror = (board: Board, spot: Spot): boolean => [board.rocks, board.ice, board.stuck, board.halves].every((taken) => !taken.has(spot))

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
