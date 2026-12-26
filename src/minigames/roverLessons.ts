import type { RoverMap } from '../content/place'
import { drive, isHigh, same, type Ground, type Move, type Spot, type Trip } from './roverRules'
import { nearestFirst, PLENTY, solve } from './roverThinking'

/** How many more moves it takes, at least, to stop at a sunny spot on the way. */
const DETOUR = 2

/** What the best way does: go over a hill, and leave out the sunny spot. */
export interface Best {
  over: boolean
  skip: boolean
}

type Lesson = (trip: Trip, best: Move[]) => boolean

/** What makes each map a puzzle. Without this, he could often win by going straight for the ice. */
export const LESSONS: Record<RoverMap, Lesson> = {
  // One turn, with a rock behind it, so he has to count the squares.
  rocks: (trip, best) => {
    const turn = best.findIndex((m) => m !== 'forward')
    return turn > 0 && best.filter((m) => m !== 'forward').length === 1 && drive(trip, best.slice(0, turn).concat('forward')).ending === 'crash'
  },
  // The shortest way goes through sand. The rover never drives toward us yet, because then left and right look swapped.
  sand: (trip, best) => shorter(without(trip, 'sand'), best) && !towardUs(trip, best),
  // Over a hill or around it? isHillChoice takes care of that.
  hills: () => true,
  // The battery is too small without the sunny spot, and that is out of his way.
  sun: (trip) => !towardUs(trip, solve(trip)!),
  // Going to the sunny spot first is too early.
  sunLater: (trip) => !winsNearestFirst(trip) && !winsSunFirst(trip),
  // One sunny spot is not enough.
  twoSuns: (trip) => !winsNearestFirst(trip) && needsEverySun(trip),
  // He needs the sunny spot to get over a hill.
  sunClimb: (trip) => !winsNearestFirst(trip),
  // Over a hill or around it? And is the sunny spot worth the trip this time?
  sunHills: (trip) => !winsNearestFirst(trip),
  // The nearest ice is down below, but then he can never get the ice up here.
  ledge: (trip, best) => !winsNearestFirst(trip) && shorter({ ...trip, ledge: undefined }, best) && !towardUs(trip, solve(trip)!),
  // The same, with more ice, and sand below some places to hop down.
  ledgeWay: (trip, best) => !winsNearestFirst(trip) && shorter(without(trip, 'sand'), best),
  // Over a hill or around it?
  ledgeHills: (trip) => !winsNearestFirst(trip),
  // The sunny spot is down below, but going there first is too early.
  ledgeSun: (trip) => !winsNearestFirst(trip) && !winsSunFirst(trip),
  // One sunny spot up here and one down below, and he needs them both.
  ledgeSuns: (trip) => !winsNearestFirst(trip) && needsEverySun(trip),
  // The sunny spot is up here, so he has to fill up just before he hops down.
  ledgeTop: (trip) => !winsNearestFirst(trip) && !winsSunFirst(trip),
  // All of it together: what to get up here, when to fill up, and whether to go over a hill.
  ledgeAll: (trip) => !winsNearestFirst(trip),
}

/** The hills are worth thinking about. If the best way goes around, then over looks shorter. If it goes over, then the way around is too long. */
export function isHillChoice(trip: Trip, best: Move[], over: boolean): boolean {
  const around = without(trip, 'hill', 'rock')
  if (over) return needsHill(trip) && !!solve({ ...around, slots: PLENTY, battery: PLENTY })
  return isBest(trip, best) && shorter({ ...trip, battery: PLENTY }, solve({ ...around, battery: PLENTY })!)
}

/** Either he cannot win without the sunny spot, or going there takes too many moves. */
export function isSunChoice(trip: Trip, best: Move[], skip: boolean): boolean {
  if (skip) return sunsOf(trip).every((sun) => !solve({ ...trip, ice: [...trip.ice, sun] }))
  return isBest(trip, best) && !solve(without(trip, 'sun'))
}

/** The way he would go with a full battery misses every sunny spot, and stopping there takes a few more moves. */
export function outOfTheWay(trip: Trip): boolean {
  const direct = solve({ ...trip, slots: trip.slots - DETOUR })
  return !!direct && sunsOf(trip).every((sun) => !solve({ ...trip, ice: [...trip.ice, sun], slots: direct.length + DETOUR - 1 }))
}

export const needsHill = (trip: Trip): boolean => !solve(without(trip, 'hill', 'rock'))

/** The same map with something else in all of these places. */
export const without = (trip: Trip, kind: Ground, now: Ground = 'flat'): Trip => ({ ...trip, ground: trip.ground.map((row) => row.map((g) => (g === kind ? now : g))) })

const shorter = (trip: Trip, best: Move[]): boolean => (solve(trip)?.length ?? PLENTY) < best.length

const isBest = (trip: Trip, best: Move[]): boolean => solve(trip)?.length === best.length

const towardUs = (trip: Trip, plan: Move[]): boolean => drive(trip, plan).steps.some(({ from, to }) => to.row > from.row)

const winsNearestFirst = (trip: Trip): boolean => drive(trip, nearestFirst(trip)).ending === 'won'

/** Whether he can still win after filling up as soon as possible. */
function winsSunFirst(trip: Trip): boolean {
  const toSun = solve({ ...trip, ice: sunsOf(trip) })
  return !!toSun && !!solve(trip, toSun)
}

const needsEverySun = (trip: Trip): boolean =>
  sunsOf(trip).every((sun) => !solve({ ...trip, ground: trip.ground.map((line, row) => line.map((kind, col) => (same(sun, { col, row }) ? 'flat' : kind))) }))

const sunsOf = ({ ground }: Trip): Spot[] => ground.flatMap((line, row) => line.flatMap((kind, col) => (kind === 'sun' ? [{ col, row }] : [])))

/** Without ice on both levels, a ledge would not matter. */
export const bothLevels = (trip: Trip): boolean => new Set(trip.ice.map((ice) => isHigh(trip, ice))).size === 2
