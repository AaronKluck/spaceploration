/**
 * The rules of the ring puzzle: chunks of ice sit in round lanes, and one that breaks throws a piece each way. Pieces break
 * the next chunk they meet. No 3D in here, so pretend players can test it.
 */

export const LANES = 3
export const SLOTS = 12
/** How many slots each lane moves in one turn, from the lane beside Saturn outward. Real rings are faster close in, too. */
export const TURN = [3, 2, 1]

/** A place on the board: which lane, counted from Saturn outward, and how far around. */
export type Spot = number
export const spotAt = (lane: number, slot: number): Spot => lane * SLOTS + (((slot % SLOTS) + SLOTS) % SLOTS)
export const laneOf = (spot: Spot): number => Math.floor(spot / SLOTS)
export const slotOf = (spot: Spot): number => spot % SLOTS

/** `cracked` breaks at the first hit, and `solid` cracks first. Nothing breaks a `moon`: pieces bounce off it. */
export type Thing = 'cracked' | 'solid' | 'moon'
export type Board = ReadonlyMap<Spot, Thing>

/** Which way a piece flies: around the ring one way or the other, away from Saturn, or toward it. */
export const WAYS = ['left', 'right', 'out', 'in'] as const
export type Way = (typeof WAYS)[number]
const BACK: Record<Way, Way> = { left: 'right', right: 'left', out: 'in', in: 'out' }
/** Bouncing between two moons gets boring. */
const MOST_STEPS = SLOTS * 2

/** One piece of ice on its way from a broken chunk. */
export interface Piece {
  /** Every spot it comes by, from the one after the chunk it came from, to where it stopped. Bounces turn it around. */
  path: Spot[]
  /** The chunk it hits. */
  hits?: Spot
  /** It flew off the board instead. */
  gone?: 'saturn' | 'space'
  from: Spot
  way: Way
}

/** Everything that happens at the same moment in a chain reaction. */
export interface Wave {
  /** Chunks that break now, and solid ones that only crack. */
  breaks: Spot[]
  cracks: Spot[]
  /** The pieces that fly on from the broken ones. */
  pieces: Piece[]
}

function next(spot: Spot, way: Way): Spot | 'saturn' | 'space' {
  const [lane, slot] = [laneOf(spot), slotOf(spot)]
  if (way === 'left') return spotAt(lane, slot - 1)
  if (way === 'right') return spotAt(lane, slot + 1)
  if (way === 'out') return lane === LANES - 1 ? 'space' : spotAt(lane + 1, slot)
  return lane ? spotAt(lane - 1, slot) : 'saturn'
}

/** Where a piece goes when the chunk at `from` breaks. */
export function flyFrom(board: Board, from: Spot, way: Way): Piece {
  const path: Spot[] = []
  let [at, now] = [from, way]
  let bounced = false
  for (let i = 0; i < MOST_STEPS; i++) {
    const to = next(at, now)
    if (typeof to === 'string') return { from, way, path, gone: to }
    const there = board.get(to)
    if (there === 'moon') {
      path.push(to)
      now = BACK[now]
      bounced = true
      at = to
      continue
    }
    path.push(to)
    if (there && to !== from) return { from, way, path, hits: to }
    at = to
    // All the way around, and nothing was there.
    if (to === from && !bounced) break
  }
  return { from, way, path }
}

/** Hits one chunk and lets the whole chain reaction run. Changes nothing: `after` is what is left. */
export function hit(board: Board, first: Spot): { waves: Wave[]; after: Board } {
  const after = new Map(board)
  const waves: Wave[] = []
  let hits = new Map<Spot, number>([[first, 1]])
  while (hits.size) {
    const wave: Wave = { breaks: [], cracks: [], pieces: [] }
    for (const [spot, count] of hits) {
      if (after.get(spot) === 'solid' && count === 1) {
        after.set(spot, 'cracked')
        wave.cracks.push(spot)
      } else {
        after.delete(spot)
        wave.breaks.push(spot)
      }
    }
    wave.pieces = wave.breaks.flatMap((spot) => WAYS.map((way) => flyFrom(after, spot, way)))
    waves.push(wave)
    hits = new Map()
    for (const { hits: spot } of wave.pieces) if (spot !== undefined) hits.set(spot, (hits.get(spot) ?? 0) + 1)
  }
  return { waves, after }
}

/** What is left after the first few steps of the chain reaction. A step is the pieces of some chunks flying off, and what they hit. */
export function afterSteps(board: Board, waves: Wave[], steps: number): Board {
  const now = new Map(board)
  for (const { breaks, cracks } of waves.slice(0, steps + 1)) {
    breaks.forEach((spot) => now.delete(spot))
    cracks.forEach((spot) => now.set(spot, 'cracked'))
  }
  return now
}

/** Every lane goes around a bit, and the ones close to Saturn go farther. */
export const turned = (board: Board): Board => new Map([...board].map(([spot, thing]) => [turnedSpot(spot), thing]))
export const turnedSpot = (spot: Spot): Spot => spotAt(laneOf(spot), slotOf(spot) + TURN[laneOf(spot)])

export const chunksOn = (board: Board): Spot[] => [...board].filter(([, thing]) => thing !== 'moon').map(([spot]) => spot)
export const isClear = (board: Board): boolean => !chunksOn(board).length

/** The board after a throw, ready for the next one. */
export function afterThrow(board: Board, spot: Spot, turning: boolean): Board {
  const { after } = hit(board, spot)
  return turning && !isClear(after) ? turned(after) : after
}

/** Every chunk that he could hit first and still clear the board with this many throws. */
export const winners = (board: Board, throws: number, turning = false): Spot[] =>
  chunksOn(board).filter((spot) => canClear(afterThrow(board, spot, turning), throws - 1, turning))

export function canClear(board: Board, throws: number, turning = false): boolean {
  if (isClear(board)) return true
  return throws > 0 && chunksOn(board).some((spot) => canClear(afterThrow(board, spot, turning), throws - 1, turning))
}
