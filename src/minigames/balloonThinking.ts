import { act, losesAtOnce, moves, nextGoal, type Course, type Move, type Ride } from './balloonCourse'

/** How a clever player thinks: try everything in your head, and keep the plan that needs the least gas. */

const key = ({ col, row, gas, heat, jars, loaded }: Ride): string => [col, row, gas, heat, loaded, ...jars].join()

/** What to do, one move after another, and how much gas is left at the end. */
export interface Plan {
  picks: Move[]
  left: number
}

/** How to win with the least gas. Undefined if it is too late. */
export function plan(course: Course, ride: Ride): Plan | undefined {
  const known = new Map<string, Plan | undefined>()
  const best = (from: Ride): Plan | undefined => {
    const id = key(from)
    if (known.has(id)) return known.get(id)
    let found: Plan | undefined
    for (const move of moves(course, from)) {
      const { after, ending } = act(course, from, move)
      if (ending && ending !== 'home') continue
      const rest = ending ? { picks: [], left: after.gas } : best(after)
      if (!rest) continue
      const better = !found || rest.left > found.left || (rest.left === found.left && rest.picks.length + 1 < found.picks.length)
      if (better) found = { picks: [move, ...rest.picks], left: rest.left }
    }
    known.set(id, found)
    return found
  }
  return best(ride)
}

/** A pretend player: what they might do next, each equally likely. */
export type Player = (course: Course, ride: Ride) => Move[]

/** Taps anything. */
export const guesser: Player = moves

/** Only looks one stretch ahead: stays out of trouble, and grabs whatever is close. */
export const grabber: Player = (course, ride) => {
  const all = moves(course, ride).map((move) => ({ move, ...act(course, ride, move) }))
  const safe = all.filter(({ ending }) => !ending || ending === 'home')
  const done = ({ jars, loaded }: Ride) => jars.filter(Boolean).length + Number(!loaded)
  const most = Math.max(0, ...safe.map(({ after }) => done(after)))
  const good = safe.filter(({ after }) => done(after) === most)
  return (good.length ? good : all).map(({ move }) => move)
}

/** Always goes to the height of the next air, or of the ship after that. Only a red cross makes him try something else. */
export const chaser: Player = (course, ride) => {
  const all = moves(course, ride)
  const safe = all.filter((move) => !losesAtOnce(course, ride, move))
  const goal = nextGoal(course, ride)
  if (goal && safe.includes(goal.row)) return [goal.row]
  return safe.length ? safe : all
}

/** Exactly how often a pretend player wins this course, from 0 to 1. */
export function winChance(course: Course, ride: Ride, player: Player): number {
  const known = new Map<string, number>()
  const chance = (from: Ride): number => {
    const id = key(from)
    const before = known.get(id)
    if (before !== undefined) return before
    const picks = player(course, from)
    const total = picks.reduce<number>((sum, move) => {
      const { after, ending } = act(course, from, move)
      return sum + (ending ? Number(ending === 'home') : chance(after))
    }, 0)
    known.set(id, total / picks.length)
    return total / picks.length
  }
  return chance(ride)
}
