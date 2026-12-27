import type { BalloonPart } from '../content/place'
import { COLS, COOL, setOff, type Course, type Draft, type Spot } from './balloonCourse'
import { chaser, grabber, guesser, plan, winChance, type Player } from './balloonThinking'

/** Makes courses that can always be won, but not by luck. */

/**
 * How often tapping at random may win, how often looking only one stretch ahead may, and how much gas he gets on top of
 * what the best way needs. A part without a ship teaches, so it is easier. Everything new after that is for thinkers,
 * but a short part is only one of many, so it may be easier too.
 */
function limits({ wide, ship, drafts, robot, gentle }: BalloonPart) {
  const care = wide ? 1 : (drafts || gentle ? 0.7 : 1) * (robot ? 0.5 : 1)
  return { luck: (ship ? 0.02 : 0.07) * care, grab: (ship ? 0.3 : 0.7) * care, spare: drafts ? 1 : 2 }
}
/** No ride needs more picks than this. */
const LONGEST = 7
/** The gas has to fit in the counter on a small phone, also after a few misses. */
const BIGGEST_TANK = 9
/** Where things go when there is no room left. */
const NOWHERE: Spot = { col: -1, row: -1 }
/** One more gas after each miss, up to this many. */
export const MOST_HELP = 3

export function deal(winds: number[], part: BalloonPart, start = 0): Course {
  const { luck, grab, spare } = limits(part)
  for (;;) {
    const course = lay(winds, part, start)
    const way = course && plan(course, setOff(course))
    if (!way || way.picks.length > (part.picks ?? LONGEST)) continue
    course.gas += spare - way.left
    if (course.gas > BIGGEST_TANK || !needsDrafts(course)) continue
    // Trying again adds gas, so luck must not be enough then either.
    if (winChance(course, setOff({ ...course, gas: course.gas + MOST_HELP }), guesser) > luck) continue
    if (part.gentle ? isGentle(course) : winChance(course, setOff(course), grabber) <= grab) return course
  }
}

/** Going for the next air always works, unless a red cross is in the way. But he cannot stay at one height all the time. */
function isGentle(course: Course): boolean {
  const stays = course.winds.map((_, row): Player => () => [row])
  return winChance(course, setOff(course), chaser) === 1 && stays.every((stay) => winChance(course, setOff(course), stay) === 0)
}

/** Without the rising and sinking air, this must be impossible. */
function needsDrafts(course: Course): boolean {
  const calm = { ...course, drafts: [] }
  return !course.drafts.length || !plan(calm, setOff(calm))
}

/** Undefined if there is no room for everything. */
function lay(winds: number[], { wide = COLS, samples, storms = 0, drafts = 0, robot, ship, gentle }: BalloonPart, start: number): Course | undefined {
  const from = COLS - wide
  const taken: Spot[] = []
  /** Takes a free spot, at this height or higher, and in one of these columns. */
  const put = (low: number, first: number, until: number, apart: number): Spot => {
    const isFree = ({ col, row }: Spot) => !taken.some((t) => Math.abs(t.col - col) < apart || (t.col === col && t.row === row))
    const free = allSpots(winds.length).filter((s) => s.row >= low && s.col >= first && s.col < until && isFree(s))
    const spot = free[Math.floor(Math.random() * free.length)] ?? NOWHERE
    taken.push(spot)
    return spot
  }
  const many = <T>(count: number, make: () => T): T[] => Array.from({ length: count }, make)
  const course = {
    winds,
    from,
    start,
    gas: 20,
    warns: gentle,
    ship: ship ? put(1, COLS - 1, COLS, 0) : undefined,
    samples: many(samples, () => put(0, from + 1, COLS - 1, 2)),
    drafts: many(drafts, () => draft(winds.length, put(0, from + 1, COLS - 2, 1))),
    // Only up high, where the real clouds are.
    storms: many(storms, () => put(COOL, from + 1, COLS - 1, 0)),
    target: robot ? from + 3 + Math.floor(Math.random() * (wide - 5)) : undefined,
  }
  return taken.includes(NOWHERE) ? undefined : course
}

const allSpots = (rows: number): Spot[] => Array.from({ length: COLS * rows }, (_, i) => ({ col: i % COLS, row: Math.floor(i / COLS) }))

/** Air at the bottom can only rise, and air at the top can only sink. */
function draft(rows: number, spot: Spot): Draft {
  const way = spot.row === 0 ? 1 : spot.row === rows - 1 ? -1 : Math.random() < 0.5 ? 1 : -1
  return { ...spot, way }
}
