import { COLS, COOL, setOff, type Course, type Spot } from './balloonCourse'
import { grabber, guesser, plan, winChance } from './balloonThinking'

/** Makes courses that can always be won, but not by luck. */

export interface Level {
  samples: number
  storms: number
  ship: boolean
  /** Gas he gets on top of what the best way needs. */
  spare: number
  /** How often tapping at random may win, and how often looking only one stretch ahead may. */
  luck: number
  grab: number
}

/** A ride has two parts. The first one teaches. */
export const LEVELS: Level[] = [
  { samples: 2, storms: 0, ship: false, spare: 2, luck: 0.07, grab: 0.7 },
  { samples: 3, storms: 3, ship: true, spare: 2, luck: 0.02, grab: 0.3 },
]
/** No ride needs more picks than this. */
const LONGEST = 7
/** The gas has to fit in the counter on a small phone, also after a few misses. */
const BIGGEST_TANK = 9
/** One more gas after each miss, up to this many. */
export const MOST_HELP = 3

export function deal(winds: number[], level: Level, start = 0): Course {
  for (;;) {
    const course = lay(winds, level, start)
    const way = plan(course, setOff(course))
    if (!way || way.length > LONGEST) continue
    course.gas = gasFor(course, way) + level.spare
    if (course.gas > BIGGEST_TANK) continue
    // Trying again adds gas, so luck must not be enough then either.
    if (winChance(course, setOff({ ...course, gas: course.gas + MOST_HELP }), guesser) > level.luck) continue
    if (winChance(course, setOff(course), grabber) <= level.grab) return course
  }
}

/** How much gas these picks use. */
export const gasFor = ({ start }: Course, picks: number[]): number => picks.reduce((sum, to, i) => sum + Math.abs(to - (picks[i - 1] ?? start)), 0)

function lay(winds: number[], { samples, storms, ship }: Level, start: number): Course {
  const taken: Spot[] = []
  const put = (low: number, from: number, until: number, apart: number): Spot => {
    for (;;) {
      const spot = { col: from + Math.floor(Math.random() * (until - from)), row: low + Math.floor(Math.random() * (winds.length - low)) }
      if (taken.some((t) => Math.abs(t.col - spot.col) < apart || (t.col === spot.col && t.row === spot.row))) continue
      taken.push(spot)
      return spot
    }
  }
  const many = (count: number, make: () => Spot): Spot[] => Array.from({ length: count }, make)
  return {
    winds,
    start,
    gas: 20,
    ship: ship ? put(1, COLS - 1, COLS, 0) : undefined,
    samples: many(samples, () => put(0, 1, COLS - 1, 2)),
    // Only up high, where the real clouds are.
    storms: many(storms, () => put(COOL, 1, COLS - 1, 0)),
  }
}
