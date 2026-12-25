import { choices, fly, type Course, type Ride } from './balloonCourse'

/** How a clever player thinks: try every height in your head, and keep the plan that needs the least gas. */

const key = ({ col, row, gas, heat, jars }: Ride): string => [col, row, gas, heat, ...jars].join()

/** The heights to pick, one after another, to win with the least gas. Undefined if it is too late. */
export function plan(course: Course, ride: Ride): number[] | undefined {
  const known = new Map<string, { picks: number[]; left: number } | undefined>()
  const best = (from: Ride): { picks: number[]; left: number } | undefined => {
    const id = key(from)
    if (known.has(id)) return known.get(id)
    let found: { picks: number[]; left: number } | undefined
    for (const to of choices(course, from)) {
      const { after, ending } = fly(course, from, to)
      if (ending && ending !== 'home') continue
      const rest = ending ? { picks: [], left: after.gas } : best(after)
      if (!rest) continue
      const better = !found || rest.left > found.left || (rest.left === found.left && rest.picks.length + 1 < found.picks.length)
      if (better) found = { picks: [to, ...rest.picks], left: rest.left }
    }
    known.set(id, found)
    return found
  }
  return best(ride)?.picks
}

/** A pretend player: the heights they might pick next, each equally likely. */
export type Player = (course: Course, ride: Ride) => number[]

/** Taps anything. */
export const guesser: Player = choices

/** Only looks one stretch ahead: stays out of trouble, and grabs whatever is close. */
export const grabber: Player = (course, ride) => {
  const all = choices(course, ride).map((to) => ({ to, ...fly(course, ride, to) }))
  const safe = all.filter(({ ending }) => !ending || ending === 'home')
  const count = (jars: boolean[]) => jars.filter(Boolean).length
  const most = Math.max(0, ...safe.map(({ after }) => count(after.jars)))
  const good = safe.filter(({ after }) => count(after.jars) === most)
  return (good.length ? good : all).map(({ to }) => to)
}

/** Exactly how often a pretend player wins this course, from 0 to 1. */
export function winChance(course: Course, ride: Ride, player: Player): number {
  const known = new Map<string, number>()
  const chance = (from: Ride): number => {
    const id = key(from)
    const before = known.get(id)
    if (before !== undefined) return before
    const picks = player(course, from)
    const total = picks.reduce((sum, to) => {
      const { after, ending } = fly(course, from, to)
      return sum + (ending ? Number(ending === 'home') : chance(after))
    }, 0)
    known.set(id, total / picks.length)
    return total / picks.length
  }
  return chance(ride)
}
