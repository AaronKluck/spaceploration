/** Walks him through his first flights, one step at a time. No 3D in here. */
import { FLYBY_LINES } from '../content/lines'
import type { Line } from '../narration/narrator'
import type { Board, Wish } from './flybyBoard'
import { badStops, flyPlan, shotsIn, type Plan } from './flybyPlan'
import { ROBOTS, type FlybyRound } from './flybyRules'
import { solutions } from './flybyThinking'

/** The next thing to do. What he should tap glows. */
export interface Step {
  what: 'aim' | 'fly' | 'takeOut' | 'go'
  /** The moon to take a picture of, right here. */
  wish?: Wish
  /** The stop on the film: one to fly to, or one with a photo that has to go. */
  stop?: number
}

/** On the second flight the robot turns slowly. He sees what that means with this many pictures, and then goes on alone. */
const SHOWN = 2

export class FlybyGuide {
  /** Every plan that works for these moons. */
  private ways: Plan[] = []
  private board?: Board
  private readonly heard = new Set<Line>()

  constructor(private readonly round: FlybyRound) {}

  /** Nothing once he can do it alone, until something goes wrong. */
  step(now: number): Step | undefined {
    const { board, plan } = this.round
    if (!this.isNeeded) return undefined
    if (this.board !== board) this.ways = solutions(board)
    this.board = board
    return nextStep(this.ways, plan, now)
  }

  private get isNeeded(): boolean {
    const { at, board, plan, robots, gift } = this.round
    const isStuck = robots < ROBOTS || gift !== undefined || badStops(flyPlan(board, plan)).size > 0
    return at === 0 || (at === 1 && shotsIn(plan) < SHOWN) || isStuck
  }

  /** What to say at this stop. It says everything only once. */
  lineAt(now: number): Line | undefined {
    const line = [...this.aboutLight(now), ...this.aboutStep(now)].find((one) => !this.heard.has(one))
    if (line) this.heard.add(line)
    return line
  }

  /** The light gets narrow right after a picture, and wider again from stop to stop. */
  private aboutLight(now: number): Line[] {
    const { board, plan } = this.round
    const last = photosIn(plan).filter((stop) => stop < now).at(-1)
    if (board.turn >= 180 || last === undefined || plan[now]) return []
    return [now - last === 1 ? FLYBY_LINES.narrow : FLYBY_LINES.wider]
  }

  private aboutStep(now: number): Line[] {
    const step = this.step(now)
    if (!step) return []
    const isFirst = !shotsIn(this.round.plan)
    if (step.what === 'aim') return [isFirst ? FLYBY_LINES.aim : FLYBY_LINES.moved]
    if (step.what === 'fly' && isFirst) return [FLYBY_LINES.ahead]
    return [FLYBY_LINES[step.what]]
  }
}

/** What to do next, to get from this plan to one of the `ways` that work. If it can't be reached anymore, a photo has to go. */
export function nextStep(ways: Plan[], plan: Plan, now: number): Step {
  const open = ways.filter((way) => fits(way, plan))
  if (!open.length) return { what: 'takeOut', stop: inTheWay(ways, plan) }
  // Where he is already, if that works, too.
  const here = plan[now] ? undefined : open.find((way) => way[now])
  if (here) return { what: 'aim', wish: here[now] }
  const stop = open[0].findIndex((wish, at) => wish && !plan[at])
  return stop < 0 ? { what: 'go' } : { what: 'fly', stop }
}

/** The stops where he has planned a picture. */
const photosIn = (plan: Plan): number[] => plan.flatMap((wish, stop) => (wish ? [stop] : []))

const fits = (way: Plan, plan: Plan): boolean => plan.every((wish, stop) => !wish || way[stop] === wish)

/** The last photo that spoils the plan. If it takes more than one, he starts with the last one. */
function inTheWay(ways: Plan[], plan: Plan): number {
  const spoils = (stop: number) => ways.some((way) => fits(way, plan.map((wish, at) => (at === stop ? undefined : wish))))
  const photos = photosIn(plan)
  return photos.filter(spoils).at(-1) ?? photos.at(-1)!
}
