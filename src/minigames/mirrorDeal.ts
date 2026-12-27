import type { Crater } from '../content/place'
import { allSpots, bounce, colOf, IN, litBy, nextSpot, rowOf, SIZE, trace, type Board, type Light, type Mirrors, type Path, type Spot, type Turn, type Way } from './mirrorBoard'
import { followsIce, solutions } from './mirrorThinking'

/** Makes craters that can always be worked out by looking. */

/** How many times he can open the shutter in one crater. */
export const FLASHES = 3
/** Fewer ways to do it means more thinking, and less luck. */
const MOST_WAYS = 3
const ROCKS = [0, 3, 5, 7]
/** Up to this many stars, the thin light shows the whole way. */
const WHOLE_WAY_UNTIL = 2

export interface Deal {
  board: Board
  /** One way to light up all the ice. */
  answer: Mirrors
  /** How many bounces of the thin light he can see before he opens the shutter. */
  preview: number
  /** A square where a mirror goes, if he needs the help. */
  hint?: Spot
}

/** With one or two stars he always sees the whole way. With three, he has to work out what comes after the second mirror. */
export const showsWholeWay = (stars: number): boolean => stars <= WHOLE_WAY_UNTIL

/**
 * A new crater. After every miss, he sees more of the way. After as many misses as he has mirrors, one square glows.
 * If he sees the `wholeWay` from the start, that square glows after the first miss.
 */
export function deal(crater: Crater, misses = 0, wholeWay = false): Deal {
  const showsHint = misses >= (wholeWay ? 1 : crater.mirrors)
  for (;;) {
    const plan = makePlan(crater)
    const board = plan && fill(plan)
    if (!board || (crater.gentle && !followsIce(board))) continue
    const { answer } = plan
    return { board, answer, preview: wholeWay ? Infinity : 1 + misses, hint: showsHint ? [...answer.keys()].at(-1) : undefined }
  }
}

interface Plan {
  entry: number
  answer: Map<Spot, Turn>
  stuck: Map<Spot, Turn>
  halves: Map<Spot, Turn>
}
interface Beam {
  spot: Spot
  way: Way
}

/** Walks through the empty crater like light does, and puts something at every turn. Undefined if it runs out of room. */
function makePlan({ mirrors, stuck = 0, halves = 0 }: Crater): Plan | undefined {
  const entry = random(SIZE)
  const plan: Plan = { entry, answer: new Map(), stuck: new Map(), halves: new Map() }
  const pieces = shuffle([...times(mirrors, plan.answer), ...times(stuck, plan.stuck), ...times(halves, plan.halves)])
  const crossed = new Set<Spot>()
  const beams: Beam[] = [{ spot: entry, way: IN }]
  for (const kind of pieces) {
    const [beam] = beams.splice(random(beams.length), 1)
    const spot = walk(beam, crossed)
    if (spot === undefined) return undefined
    crossed.add(spot)
    const turn = Math.random() < 0.5 ? '/' : '\\'
    kind.set(spot, turn)
    for (const way of kind === plan.halves ? [beam.way, bounce(beam.way, turn)] : [bounce(beam.way, turn)]) {
      const next = nextSpot(spot, way)
      if (next === undefined) return undefined
      beams.push({ spot: next, way })
    }
  }
  return plan
}

/** Goes on for a few squares, to where the next piece goes. At least one stays empty, so there is room for ice and for looking. */
function walk({ spot, way }: Beam, crossed: Set<Spot>): Spot | undefined {
  let at: Spot | undefined = spot
  for (let steps = 1 + random(SIZE - 2); steps && at !== undefined; steps--) {
    crossed.add(at)
    at = nextSpot(at, way)
  }
  return at !== undefined && crossed.has(at) ? undefined : at
}

/** Puts ice along the way and rocks beside it. Undefined if that makes it too easy. */
function fill({ entry, answer, stuck, halves }: Plan): Board | undefined {
  const empty: Board = { entry, stuck, halves, mirrors: answer.size, rocks: new Set(), ice: new Set() }
  const light = trace(empty, answer)
  const spots = [...new Set(light.flatMap((path) => path.spots))]
  const pieces = [...answer.keys(), ...stuck.keys(), ...halves.keys()]
  if (!pieces.every((s) => spots.includes(s))) return undefined
  const isFree = (s: Spot) => !pieces.includes(s)
  // Every beam gets ice at its end first, and the rest goes anywhere on the way.
  const ends = light.flatMap((path) => shuffle(lastStretch(path).filter(isFree)).slice(0, 1))
  const count = Math.max(2, answer.size) + halves.size
  const ice = pickIce([...ends, ...shuffle(spots.filter(isFree))], count)
  const rocks = shuffle(allSpots().filter((s) => isFree(s) && !spots.includes(s))).slice(0, ROCKS[Math.min(pieces.length, ROCKS.length - 1)])
  const board: Board = { ...empty, ice: new Set(ice), rocks: new Set(rocks) }
  return ice.length === count && needsEveryBeam(board, light) && needsEveryMirror(board) ? board : undefined
}

/** Takes the first ones that fit, never two beside each other. */
function pickIce(from: Spot[], count: number): Spot[] {
  const ice: Spot[] = []
  for (const s of from) if (ice.length < count && ice.every((other) => !beside(s, other))) ice.push(s)
  return ice
}

/** Where the light goes after its last mirror. */
const lastStretch = ({ spots, bounces }: Path): Spot[] => spots.slice((bounces.at(-1) ?? -1) + 1)

/** True if every beam ends with ice that no other beam touches. */
export const needsEveryBeam = (board: Board, light: Light): boolean =>
  light.every((path) => {
    const others = litBy(board, light.filter((other) => other !== path))
    return lastStretch(path).some((s) => board.ice.has(s) && !others.includes(s))
  })

/** True if fewer mirrors never do it, and there are only a few ways with all of them. */
const needsEveryMirror = (board: Board): boolean =>
  !solutions(board, board.mirrors - 1, 1).length && solutions(board, board.mirrors, MOST_WAYS + 1).length <= MOST_WAYS

const random = (below: number): number => Math.floor(Math.random() * below)
const times = <T>(count: number, item: T): T[] => Array.from({ length: count }, () => item)
const beside = (a: Spot, b: Spot): boolean => Math.abs(colOf(a) - colOf(b)) + Math.abs(rowOf(a) - rowOf(b)) <= 1

function shuffle<T>(list: T[]): T[] {
  return list.map((item) => ({ item, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ item }) => item)
}
