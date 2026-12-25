import { allSpots, bounce, colOf, IN, nextSpot, rowOf, SIZE, trace, type Board, type Mirrors, type Spot, type Turn, type Way } from './mirrorBoard'
import { solutions } from './mirrorThinking'

/** Makes craters that can always be worked out by looking. */

/** How many times he can open the shutter in one crater. */
export const FLASHES = 3
/** Fewer ways to do it means more thinking, and less luck. */
const MOST_WAYS = 3
const ROCKS = [0, 3, 5, 7]

export interface Deal {
  board: Board
  /** One way to light up all the ice. */
  answer: Mirrors
  /** How many bounces of the faint light he can see before he opens the shutter. */
  preview: number
  /** A square where a mirror goes, if he needs the help. */
  hint?: Spot
}

/** A crater for this many mirrors. After every miss, he sees more of the way. Once he sees it all, one square glows. */
export function deal(mirrors: number, misses = 0): Deal {
  for (;;) {
    const answer = plan(mirrors)
    const board = answer && fill(answer, mirrors)
    if (!board) continue
    const preview = 1 + misses
    return { board, answer: answer.mirrors, preview, hint: preview > mirrors ? [...answer.mirrors.keys()].at(-1) : undefined }
  }
}

interface Plan {
  entry: number
  mirrors: Mirrors
}

/** Walks through the empty crater like light does, and puts a mirror at every turn. Undefined if it runs out of room. */
function plan(count: number): Plan | undefined {
  const entry = Math.floor(Math.random() * SIZE)
  const mirrors = new Map<Spot, Turn>()
  const crossed = new Set<Spot>()
  let way: Way = IN
  let spot: Spot | undefined = entry
  for (let i = 0; i < count; i++) {
    // At least one empty square between mirrors, so there is room for ice and for looking.
    for (let steps = 1 + Math.floor(Math.random() * (SIZE - 2)); steps && spot !== undefined; steps--) {
      if (mirrors.has(spot)) return undefined
      crossed.add(spot)
      spot = nextSpot(spot, way)
    }
    if (spot === undefined || crossed.has(spot) || mirrors.has(spot)) return undefined
    const turn = Math.random() < 0.5 ? '/' : '\\'
    mirrors.set(spot, turn)
    way = bounce(way, turn)
    spot = nextSpot(spot, way)
  }
  return spot === undefined ? undefined : { entry, mirrors }
}

/** Puts ice along the way and rocks beside it. Undefined if that makes it too easy. */
function fill({ entry, mirrors }: Plan, count: number): Board | undefined {
  const empty: Board = { entry, mirrors: count, rocks: new Set(), ice: new Set() }
  const { spots } = trace(empty, mirrors)
  const onTheWay = shuffle(spots.filter((s) => !mirrors.has(s)))
  const ice: Spot[] = []
  for (const s of onTheWay) if (ice.length < Math.max(2, count) && ice.every((other) => !beside(s, other))) ice.push(s)
  if (ice.length < Math.max(2, count)) return undefined
  const rocks = shuffle(allSpots().filter((s) => !spots.includes(s) && !mirrors.has(s))).slice(0, ROCKS[Math.min(count, ROCKS.length - 1)])
  const board: Board = { ...empty, ice: new Set(ice), rocks: new Set(rocks) }
  const ways = solutions(board)
  // He needs every mirror he has.
  const isGood = ways.length <= MOST_WAYS && ways.every((way) => way.size === count)
  return isGood ? board : undefined
}

const beside = (a: Spot, b: Spot): boolean => Math.abs(colOf(a) - colOf(b)) + Math.abs(rowOf(a) - rowOf(b)) <= 1

function shuffle<T>(list: T[]): T[] {
  return list.map((item) => ({ item, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ item }) => item)
}
