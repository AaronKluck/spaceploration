import type { BalloonPart } from '../content/place'
import { COLS, COOL, setOff, type Course, type Draft, type Spot } from './balloonCourse'
import { grabber, guesser, plan, winChance } from './balloonThinking'

/** Makes courses that can always be won, but not by luck. */

/**
 * How often tapping at random may win, how often looking only one stretch ahead may, and how much gas he gets on top of
 * what the best way needs. A part without a ship teaches, so it is easier. Everything new after that is for thinkers.
 */
function limits({ ship, drafts, robot }: BalloonPart) {
  const care = (drafts ? 0.7 : 1) * (robot ? 0.5 : 1)
  return { luck: (ship ? 0.02 : 0.07) * care, grab: (ship ? 0.3 : 0.7) * care, spare: drafts ? 1 : 2 }
}
/** No ride needs more picks than this. */
const LONGEST = 7
/** The gas has to fit in the counter on a small phone, also after a few misses. */
const BIGGEST_TANK = 9
/** One more gas after each miss, up to this many. */
export const MOST_HELP = 3

export function deal(winds: number[], part: BalloonPart, start = 0): Course {
  const { luck, grab, spare } = limits(part)
  for (;;) {
    const course = lay(winds, part, start)
    const way = plan(course, setOff(course))
    if (!way || way.picks.length > LONGEST) continue
    course.gas += spare - way.left
    if (course.gas > BIGGEST_TANK || !needsDrafts(course)) continue
    // Trying again adds gas, so luck must not be enough then either.
    if (winChance(course, setOff({ ...course, gas: course.gas + MOST_HELP }), guesser) > luck) continue
    if (winChance(course, setOff(course), grabber) <= grab) return course
  }
}

/** Without the rising and sinking air, this must be impossible. */
function needsDrafts(course: Course): boolean {
  const calm = { ...course, drafts: [] }
  return !course.drafts.length || !plan(calm, setOff(calm))
}

function lay(winds: number[], { samples, storms = 0, drafts = 0, robot, ship }: BalloonPart, start: number): Course {
  const taken: Spot[] = []
  const put = (low: number, from: number, until: number, apart: number): Spot => {
    for (;;) {
      const spot = { col: from + Math.floor(Math.random() * (until - from)), row: low + Math.floor(Math.random() * (winds.length - low)) }
      if (taken.some((t) => Math.abs(t.col - spot.col) < apart || (t.col === spot.col && t.row === spot.row))) continue
      taken.push(spot)
      return spot
    }
  }
  const many = <T>(count: number, make: () => T): T[] => Array.from({ length: count }, make)
  return {
    winds,
    start,
    gas: 20,
    ship: ship ? put(1, COLS - 1, COLS, 0) : undefined,
    samples: many(samples, () => put(0, 1, COLS - 1, 2)),
    drafts: many(drafts, () => draft(winds.length, put(0, 1, COLS - 2, 1))),
    // Only up high, where the real clouds are.
    storms: many(storms, () => put(COOL, 1, COLS - 1, 0)),
    target: robot ? 4 + Math.floor(Math.random() * (COLS - 6)) : undefined,
  }
}

/** Air at the bottom can only rise, and air at the top can only sink. */
function draft(rows: number, spot: Spot): Draft {
  const way = spot.row === 0 ? 1 : spot.row === rows - 1 ? -1 : Math.random() < 0.5 ? 1 : -1
  return { ...spot, way }
}
