import type { RoverMap } from '../content/place'
import { drive, isHigh, same, type Ground, type Move, type Spot, type Trip } from './roverRules'
import { nearestFirst, solve } from './roverThinking'

export const PLENTY = 99

type Lesson = (trip: Trip, best: Move[]) => boolean

/** What makes each map a puzzle. Without this, he could often win by going straight for the ice. */
export const LESSONS: Record<RoverMap, Lesson> = {
  // One turn, with a rock behind it, so he has to count the squares.
  rocks: (trip, best) => {
    const turn = best.findIndex((m) => m !== 'forward')
    return turn > 0 && best.filter((m) => m !== 'forward').length === 1 && drive(trip, best.slice(0, turn).concat('forward')).ending === 'crash'
  },
  // The shortest way goes through sand. The rover never drives toward us yet, because then left and right look swapped.
  sand: (trip, best) => shorter({ ...trip, ground: swap(trip, 'sand', 'flat') }, best) && !towardUs(trip, best),
  // The shortest way goes over a hill, and the battery cannot do that.
  hills: (trip, best) => shorter({ ...trip, battery: PLENTY }, best) && solve(trip)?.length === best.length,
  // The battery is too small without the sunny spot, and that is out of his way.
  sun: (trip, best) => needsSun(trip) && shorter({ ...trip, battery: PLENTY }, best) && !towardUs(trip, solve(trip)!),
  // Going to the sunny spot first is too early.
  sunLater: (trip, best) => !winsNearestFirst(trip) && needsSun(trip) && !winsSunFirst(trip) && sameBest(trip, best),
  // One sunny spot is not enough.
  twoSuns: (trip, best) => !winsNearestFirst(trip) && sunsOf(trip).every((sun) => !solve(without(trip, sun))) && sameBest(trip, best),
  // The nearest ice is down below, but then he can never get the ice up here.
  ledge: (trip, best) => !winsNearestFirst(trip) && shorter({ ...trip, ledge: undefined }, best) && !towardUs(trip, solve(trip)!),
  // The same, with more ice, and sand below some places to hop down.
  ledgeWay: (trip, best) => !winsNearestFirst(trip) && shorter({ ...trip, ground: swap(trip, 'sand', 'flat') }, best),
  // He has to think about the ledge and the battery together.
  ledgeSun: (trip, best) => !winsNearestFirst(trip) && needsSun(trip) && !winsSunFirst(trip) && sameBest(trip, best),
}

export const swap = ({ ground }: Trip, from: Ground, to: Ground): Ground[][] => ground.map((row) => row.map((g) => (g === from ? to : g)))

const shorter = (trip: Trip, best: Move[]): boolean => (solve(trip)?.length ?? PLENTY) < best.length

const sameBest = (trip: Trip, best: Move[]): boolean => solve(trip)?.length === best.length

const towardUs = (trip: Trip, plan: Move[]): boolean => drive(trip, plan).steps.some(({ from, to }) => to.row > from.row)

const needsSun = (trip: Trip): boolean => !solve({ ...trip, ground: swap(trip, 'sun', 'flat') })

const winsNearestFirst = (trip: Trip): boolean => drive(trip, nearestFirst(trip)).ending === 'won'

/** Whether he can still win after filling up as soon as possible. */
function winsSunFirst(trip: Trip): boolean {
  const toSun = solve({ ...trip, ice: sunsOf(trip) })
  return !!toSun && !!solve(trip, toSun)
}

const sunsOf = ({ ground }: Trip): Spot[] => ground.flatMap((line, row) => line.flatMap((kind, col) => (kind === 'sun' ? [{ col, row }] : [])))

const without = (trip: Trip, sun: Spot): Trip => ({
  ...trip,
  ground: trip.ground.map((line, row) => line.map((kind, col) => (same(sun, { col, row }) ? 'flat' : kind))),
})

/** Without ice on both levels, a ledge would not matter. */
export const bothLevels = (trip: Trip): boolean => new Set(trip.ice.map((ice) => isHigh(trip, ice))).size === 2
