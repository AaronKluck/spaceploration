/** Pretend players, to test that the flyby is a fair puzzle. */
import { aimAt, sightsOf, troubleWith, type Wish } from './flybyBoard'
import { canPoint, inPicture, missingFrom, type Plan } from './flybyPlan'
import { ROBOTS, type FlybyRound } from './flybyRules'
import { solutions } from './flybyThinking'

/** Plans one flight. */
export type Player = (round: FlybyRound) => void

/** Sends robots past the same moons until he gets every picture, or none are left. Says how many he needed. */
export function robotsNeeded(round: FlybyRound, player: Player): number {
  while (!round.over) {
    player(round)
    if (round.finish(round.launch())) return ROBOTS - round.robots
  }
  return Infinity
}

const use = (round: FlybyRound, plan: Plan): void => plan.forEach((wish, stop) => round.aim(stop, wish))

/** Thinks it all through before he presses Go. */
export const planner: Player = (round) => use(round, solutions(round.board, 1)[0])

const pick = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)]

/** Taps any moon at any stop until the film is used up. */
export const tapper =
  (random: () => number): Player =>
  (round) => {
    const { board } = round
    use(round, round.plan.map(() => undefined))
    while (round.filmLeft) round.aim(pick([...round.plan.keys()].filter((stop) => !round.plan[stop]), random), pick(board.wishes, random))
  }

/** Knows the rules, but does not think ahead: goes to any stop, and plans any picture that is in the light there. Starts over for every robot. */
export const dabbler =
  (random: () => number): Player =>
  (round) => {
    const { board } = round
    use(round, round.plan.map(() => undefined))
    while (round.filmLeft) {
      const left = missingFrom(board, round.plan)
      const open = round.plan.flatMap((shot, stop) => (shot ? [] : left.filter((wish) => isLit(round, stop, wish)).map((wish) => ({ stop, wish }))))
      if (!open.length) return
      const { stop, wish } = pick(open, random)
      round.aim(stop, wish)
    }
  }

const isLit = ({ board, plan }: FlybyRound, stop: number, wish: Wish): boolean =>
  !troubleWith(board, wish, stop) && canPoint(board, plan, stop, aimAt(board, wish, stop))

/** Goes from stop to stop, and takes any picture that works right there. One time in five he plans one in the dark. After a flight, he only fixes what went wrong. */
export const beginner =
  (random: () => number): Player =>
  (round) => {
    round.bad.forEach((stop) => round.aim(stop, undefined))
    for (const stop of round.plan.keys()) {
      const left = missingFrom(round.board, round.plan).filter((wish) => !round.plan.includes(wish))
      const open = random() < 0.2 ? left : left.filter((wish) => isLit(round, stop, wish))
      if (!round.plan[stop] && round.filmLeft && open.length) round.aim(stop, pick(open, random))
    }
  }

/**
 * Counts the bright dots under each moon, and starts with whoever has the fewest. He taps it wherever it has a ring, and does not
 * think about how far the camera turns. After a flight, he only fixes what went wrong.
 */
export const counter =
  (random: () => number): Player =>
  (round) => {
    round.bad.forEach((stop) => round.aim(stop, undefined))
    const dots = (wish: Wish) => sightsOf(round.board, wish).filter(Boolean).length
    const free = (wish: Wish) => [...round.plan.keys()].filter((stop) => !round.plan[stop] && isLit(round, stop, wish))
    for (;;) {
      const left = missingFrom(round.board, round.plan).filter((wish) => !round.plan.includes(wish) && free(wish).length)
      if (!round.filmLeft || !left.length) return
      const fewest = Math.min(...left.map(dots))
      const wish = pick(left.filter((one) => dots(one) === fewest), random)
      round.aim(pick(free(wish), random), wish)
    }
  }

/** Starts at the first stop, and takes the fullest picture that works right there. The same plan as `luckOfHurrying`. */
export const hurrier =
  (random: () => number): Player =>
  (round) => {
    const { board } = round
    use(round, round.plan.map(() => undefined))
    for (const stop of round.plan.keys()) {
      const left = missingFrom(board, round.plan)
      const news = (wish: Wish) => inPicture(board, wish, stop).filter((got) => left.includes(got)).length
      const open = round.filmLeft ? board.wishes.filter((wish) => isLit(round, stop, wish) && news(wish)) : []
      const most = Math.max(...open.map(news))
      if (open.length) round.aim(stop, pick(open.filter((wish) => news(wish) === most), random))
    }
  }
