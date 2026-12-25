import { drive, same, type Ground, type Move, type Spot, type Trip } from './roverRules'
import { solve } from './roverThinking'

interface Recipe {
  size: number
  ice: number
  rock: number
  sand: number
  hill: number
  /** The shortest and longest that the best plan may be. */
  moves: [number, number]
}

/** Every trip teaches one thing: first rocks, then sand, then hills. */
const RECIPES: Recipe[] = [
  { size: 4, ice: 1, rock: 3, sand: 0, hill: 0, moves: [4, 5] },
  { size: 5, ice: 2, rock: 3, sand: 3, hill: 0, moves: [6, 8] },
  { size: 5, ice: 2, rock: 3, sand: 2, hill: 3, moves: [8, 9] },
]
export const TRIPS = RECIPES.length
export const ALL_ICE = RECIPES.reduce((sum, { ice }) => sum + ice, 0)

const SPARE_MOVES = 2
const SPARE_BARS = 1
const PLENTY = 99

/** Makes a map that can be solved, where the thing it teaches is really in the way. */
export function deal(trip: number): Trip {
  for (;;) {
    const found = attempt(trip)
    if (found) return found
  }
}

function attempt(number: number): Trip | undefined {
  const recipe = RECIPES[number]
  const map = scatter(recipe)
  // Hills are never needed: the best way goes around them.
  const best = solve({ ...map, ground: swap(map, 'hill', 'rock') })
  if (!best || best.length < recipe.moves[0] || best.length > recipe.moves[1]) return undefined
  const trip = { ...map, slots: best.length + SPARE_MOVES, battery: best.filter((m) => m === 'forward').length + SPARE_BARS }
  return LESSONS[number](trip, best) ? trip : undefined
}

/** What makes each trip a puzzle. Without this, he could often win by going straight for the ice. */
const LESSONS: ((trip: Trip, best: Move[]) => boolean)[] = [
  // One turn, with a rock behind it, so he has to count the squares.
  (trip, best) => {
    const turn = best.findIndex((m) => m !== 'forward')
    return turn > 0 && best.filter((m) => m !== 'forward').length === 1 && drive(trip, best.slice(0, turn).concat('forward')).ending === 'crash'
  },
  // The shortest way goes through sand. The rover never drives toward us yet, because then left and right look swapped.
  (trip, best) => shorter({ ...trip, ground: swap(trip, 'sand', 'flat') }, best) && !towardUs(trip, best),
  // The shortest way goes over a hill, and the battery cannot do that.
  (trip, best) => shorter({ ...trip, battery: PLENTY }, best) && solve(trip)?.length === best.length,
]

const shorter = (trip: Trip, best: Move[]): boolean => (solve(trip)?.length ?? PLENTY) < best.length

const towardUs = (trip: Trip, plan: Move[]): boolean => drive(trip, plan).steps.some(({ from, to }) => to.row > from.row)

const swap = ({ ground }: Trip, from: Ground, to: Ground): Ground[][] => ground.map((row) => row.map((g) => (g === from ? to : g)))

/** Puts everything down at random. The rover starts on our side, facing away from us, so left is left. */
function scatter({ size, ice, rock, sand, hill, moves }: Recipe): Trip {
  const start = { col: Math.floor(Math.random() * size), row: size - 1, facing: 0 } as const
  const spots: Spot[] = Array.from({ length: size * size }, (_, i) => ({ col: i % size, row: Math.floor(i / size) }))
  const free = shuffle(spots.filter((s) => !same(s, start)))
  const ground: Ground[][] = Array.from({ length: size }, () => Array<Ground>(size).fill('flat'))
  const fill = (kind: Ground, count: number) => free.splice(0, count).forEach(({ col, row }) => (ground[row][col] = kind))
  const found = free.splice(0, ice)
  fill('rock', rock)
  fill('sand', sand)
  fill('hill', hill)
  return { size, ground, ice: found, start, slots: moves[1], battery: PLENTY }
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
  return { ...trip, slots: trip.slots + 1, battery: trip.battery + 1 }
}
