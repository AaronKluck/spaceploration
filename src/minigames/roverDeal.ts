import type { RoverMap } from '../content/place'
import { same, type Ground, type Spot, type Trip } from './roverRules'
import { bothLevels, LESSONS, PLENTY, swap } from './roverLessons'
import { solve } from './roverThinking'

interface Recipe {
  size: number
  ice: number
  rock: number
  sand?: number
  hill?: number
  sun?: number
  /** Part of the map is up on a ledge, and the rover starts there. */
  ledge?: boolean
  /** The shortest and longest that the best plan may be. */
  moves: [number, number]
}

/** Every map teaches one thing. */
const RECIPES: Record<RoverMap, Recipe> = {
  rocks: { size: 4, ice: 1, rock: 3, moves: [4, 5] },
  sand: { size: 5, ice: 2, rock: 3, sand: 3, moves: [6, 8] },
  hills: { size: 5, ice: 2, rock: 3, sand: 2, hill: 3, moves: [8, 9] },
  sun: { size: 5, ice: 2, rock: 3, sand: 2, sun: 1, moves: [7, 9] },
  sunLater: { size: 5, ice: 2, rock: 3, sand: 2, sun: 1, moves: [8, 10] },
  twoSuns: { size: 5, ice: 2, rock: 3, hill: 2, sun: 2, moves: [8, 11] },
  ledge: { size: 5, ice: 2, rock: 4, ledge: true, moves: [7, 9] },
  ledgeWay: { size: 5, ice: 3, rock: 3, sand: 2, ledge: true, moves: [8, 10] },
  ledgeSun: { size: 5, ice: 3, rock: 3, sand: 1, sun: 1, ledge: true, moves: [8, 10] },
}

const SPARE_MOVES = 2
/** More than this would not fit in two rows on a phone. */
const MOST_SLOTS = 14
const SPARE_BARS = 1
/** Fewer bars would look like a broken battery. */
const MIN_BARS = 3

export const iceIn = (map: RoverMap): number => RECIPES[map].ice

/** Makes a map that can be solved, where the thing it teaches is really in the way. */
export function deal(map: RoverMap): Trip {
  for (;;) {
    const found = attempt(map)
    if (found) return found
  }
}

function attempt(map: RoverMap): Trip | undefined {
  const { moves, sun, ledge } = RECIPES[map]
  const empty = scatter(RECIPES[map])
  if (ledge && !bothLevels(empty)) return undefined
  // Hills are never needed: the best way goes around them.
  const flat = { ...empty, ground: swap(empty, 'hill', 'rock') }
  const battery = sun ? fewestBars(flat) : PLENTY
  const best = battery && solve({ ...flat, battery })
  if (!best || best.length < moves[0] || best.length > moves[1]) return undefined
  const bars = sun ? battery : best.filter((m) => m === 'forward').length
  const trip = { ...empty, slots: best.length + SPARE_MOVES, battery: bars + SPARE_BARS }
  return LESSONS[map](trip, best) ? trip : undefined
}

/** The smallest battery that gets all the ice, by filling up on the way. */
function fewestBars(trip: Trip): number | undefined {
  // Most maps fail here already, which saves a lot of time.
  if (!solve(trip)) return undefined
  for (let battery = MIN_BARS; battery < trip.slots; battery++) if (solve({ ...trip, battery })) return battery
  return undefined
}

/** Puts everything down at random. The rover starts on our side, facing away from us, so left is left. */
function scatter({ size, ice, rock, sand = 0, hill = 0, sun = 0, ledge, moves }: Recipe): Trip {
  const high = ledge ? sideLedge(size) : undefined
  const starts = high ? high[size - 1].flatMap((up, col) => (up ? [col] : [])) : Array.from({ length: size }, (_, i) => i)
  const start = { col: starts[Math.floor(Math.random() * starts.length)], row: size - 1, facing: 0 } as const
  const spots: Spot[] = Array.from({ length: size * size }, (_, i) => ({ col: i % size, row: Math.floor(i / size) }))
  const free = shuffle(spots.filter((s) => !same(s, start)))
  const ground: Ground[][] = Array.from({ length: size }, () => Array<Ground>(size).fill('flat'))
  const fill = (kind: Ground, count: number) => free.splice(0, count).forEach(({ col, row }) => (ground[row][col] = kind))
  const found = free.splice(0, ice)
  fill('rock', rock)
  fill('sand', sand)
  fill('hill', hill)
  fill('sun', sun)
  return { size, ground, ledge: high, ice: found, start, slots: moves[1], battery: PLENTY }
}

/** The left or the right side of the map is high, and maybe more of it far away. So no wall faces away from us and hides something. */
function sideLedge(size: number): boolean[][] {
  const left = Math.random() < 0.5
  const corner = Math.floor(Math.random() * size)
  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => (left ? col : size - 1 - col) < (row < corner ? 3 : 2)))
}

function shuffle<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

/** The same map with a bit more room, after a miss. */
export function easier(trip: Trip): Trip {
  return { ...trip, slots: Math.min(trip.slots + 1, MOST_SLOTS), battery: trip.battery + 1 }
}
