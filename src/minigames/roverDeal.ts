import type { RoverMap } from '../content/place'
import { same, type Ground, type Move, type Spot, type Trip } from './roverRules'
import { bothLevels, isHillChoice, isSunChoice, LESSONS, outOfTheWay, without, type Best } from './roverLessons'
import { PLENTY, solve } from './roverThinking'

interface Recipe {
  size: number
  ice: number
  rock: number
  sand?: number
  /** If the map has a ledge, the hills are down below. */
  hill?: number
  /** How often he has to go over a hill, from 0 to 1. The other times, he has to go around them all. */
  over?: number
  /** Where each sunny spot is, if the map has a ledge. */
  suns?: ('any' | 'high' | 'low')[]
  /** How often the sunny spot is not worth the trip, from 0 to 1. The other times, he cannot win without it. */
  skip?: number
  /** Part of the map is up on a ledge, and the rover starts there. */
  ledge?: boolean
  /** The shortest and longest that the best plan may be. */
  moves: [number, number]
}

/** Every map teaches one thing. */
const RECIPES: Record<RoverMap, Recipe> = {
  rocks: { size: 4, ice: 1, rock: 3, moves: [4, 5] },
  sand: { size: 5, ice: 2, rock: 3, sand: 3, moves: [6, 8] },
  hills: { size: 5, ice: 2, rock: 3, sand: 2, hill: 3, over: 0.5, moves: [8, 9] },
  sun: { size: 5, ice: 2, rock: 3, sand: 2, suns: ['any'], moves: [7, 9] },
  sunLater: { size: 5, ice: 2, rock: 3, sand: 2, suns: ['any'], moves: [8, 10] },
  twoSuns: { size: 5, ice: 2, rock: 4, suns: ['any', 'any'], moves: [8, 11] },
  sunClimb: { size: 5, ice: 2, rock: 3, hill: 3, over: 1, suns: ['any'], moves: [7, 10] },
  sunHills: { size: 5, ice: 2, rock: 3, hill: 3, over: 0.5, suns: ['any'], skip: 0.5, moves: [7, 11] },
  ledge: { size: 5, ice: 2, rock: 4, ledge: true, moves: [7, 9] },
  ledgeWay: { size: 5, ice: 3, rock: 3, sand: 2, ledge: true, moves: [8, 10] },
  ledgeHills: { size: 5, ice: 3, rock: 2, hill: 3, over: 0.5, ledge: true, moves: [8, 10] },
  ledgeSun: { size: 5, ice: 3, rock: 3, sand: 1, suns: ['low'], ledge: true, moves: [8, 11] },
  ledgeSuns: { size: 5, ice: 2, rock: 3, suns: ['high', 'low'], ledge: true, moves: [8, 11] },
  ledgeTop: { size: 5, ice: 3, rock: 3, sand: 1, suns: ['high'], ledge: true, moves: [8, 11] },
  ledgeAll: { size: 5, ice: 3, rock: 2, hill: 3, over: 0.5, suns: ['any'], ledge: true, moves: [8, 11] },
}

const SPARE_MOVES = 2
/** More than this would not fit in two rows on a phone. */
const MOST_SLOTS = 14
const SPARE_BARS = 1
/** Fewer bars would look like a broken battery. */
const MIN_BARS = 3

export const iceIn = (map: RoverMap): number => RECIPES[map].ice

/** Makes a map that can be solved, where the thing it teaches is really in the way. */
export const deal = (map: RoverMap): Trip => new Dealer([map]).next()

/** Makes one map after another. Some take a while to find, so it can work ahead while he plans. */
export class Dealer {
  private readonly ready: Trip[] = []
  private readonly todo: RoverMap[]
  private best: Best

  constructor(maps: readonly RoverMap[]) {
    this.todo = [...maps]
    this.best = pickBest(this.todo[0])
  }

  next(): Trip {
    while (!this.ready.length) this.tryOnce()
    return this.ready.shift()!
  }

  /** Looks for maps for this many milliseconds, or a bit longer. */
  workAhead(ms: number): void {
    const end = performance.now() + ms
    while (this.todo.length && performance.now() < end) this.tryOnce()
  }

  private tryOnce(): void {
    const found = attempt(this.todo[0], this.best)
    if (!found) return
    this.ready.push(found)
    this.todo.shift()
    if (this.todo.length) this.best = pickBest(this.todo[0])
  }
}

/** Decided before looking for a map, because some kinds are harder to find. */
function pickBest(map: RoverMap): Best {
  const { over = 0, skip = 0 } = RECIPES[map]
  return { over: Math.random() < over, skip: Math.random() < skip }
}

function attempt(map: RoverMap, best: Best): Trip | undefined {
  const recipe = RECIPES[map]
  const empty = scatter(recipe)
  if (recipe.ledge && !bothLevels(empty)) return undefined
  const found = bestWay(recipe, empty, best)
  if (!found) return undefined
  const { way, bars } = found
  const trip = { ...empty, slots: way.length + SPARE_MOVES, battery: bars + SPARE_BARS }
  if (recipe.hill && !isHillChoice(trip, way, best.over)) return undefined
  if (recipe.suns && !isSunChoice(trip, way, best.skip)) return undefined
  return LESSONS[map](trip, way) ? trip : undefined
}

/** The way he should go, and how many bars that takes. Undefined if there is none that fits this recipe. */
function bestWay({ moves, suns }: Recipe, empty: Trip, { over, skip }: Best): { way: Move[]; bars: number } | undefined {
  const open = over ? empty : without(empty, 'hill', 'rock')
  if (suns && !outOfTheWay(open)) return undefined
  const useful = skip ? without(open, 'sun') : open
  const battery = suns || over ? fewestBars(useful) : PLENTY
  const way = battery && solve({ ...useful, battery })
  if (!way || way.length < moves[0] || way.length > moves[1]) return undefined
  return { way, bars: battery === PLENTY ? way.filter((m) => m === 'forward').length : battery }
}

/** The smallest battery that gets all the ice, by filling up on the way. */
function fewestBars(trip: Trip): number | undefined {
  // Most maps fail here already, which saves a lot of time.
  if (!solve(trip)) return undefined
  for (let battery = MIN_BARS; battery < trip.slots; battery++) if (solve({ ...trip, battery })) return battery
  return undefined
}

/** Puts everything down at random. The rover starts on our side, facing away from us, so left is left. */
function scatter({ size, ice, rock, sand = 0, hill = 0, suns = [], ledge, moves }: Recipe): Trip {
  const high = ledge ? sideLedge(size) : undefined
  const starts = high ? high[size - 1].flatMap((up, col) => (up ? [col] : [])) : Array.from({ length: size }, (_, i) => i)
  const start = { col: starts[Math.floor(Math.random() * starts.length)], row: size - 1, facing: 0 } as const
  const spots: Spot[] = Array.from({ length: size * size }, (_, i) => ({ col: i % size, row: Math.floor(i / size) }))
  const free = shuffle(spots.filter((s) => !same(s, start)))
  const ground: Ground[][] = Array.from({ length: size }, () => Array<Ground>(size).fill('flat'))
  const found = free.splice(0, ice)
  const isUp = ({ col, row }: Spot) => !!high?.[row][col]
  const fill = (kind: Ground, count: number, fits: (spot: Spot) => boolean = () => true) => {
    for (const spot of free.filter(fits).slice(0, count)) {
      free.splice(free.indexOf(spot), 1)
      ground[spot.row][spot.col] = kind
    }
  }
  for (const where of suns) fill('sun', 1, (spot) => where === 'any' || isUp(spot) === (where === 'high'))
  fill('hill', hill, (spot) => !isUp(spot))
  fill('sand', sand)
  fill('rock', rock)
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
