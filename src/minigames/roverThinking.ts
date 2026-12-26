import { act, drive, same, type Move, type Pose, type Trip } from './roverRules'

const MOVES: Move[] = ['forward', 'left', 'right']
/** A battery this big never runs out. */
export const PLENTY = 99

interface Stand {
  pose: Pose
  battery: number
  /** One bit for each ice the rover has. */
  got: number
  before?: Stand
  move?: Move
}

/** The shortest plan that gets the ice that is left, starting after the moves in `done`. */
export function solve(trip: Trip, done: readonly Move[] = []): Move[] | undefined {
  const { steps } = drive(trip, done)
  const last = steps.at(-1)
  if (last?.mishap) return undefined
  const all = 2 ** trip.ice.length - 1
  const got = steps.reduce((sum, { ice }) => (ice === undefined ? sum : sum | (1 << ice)), 0)
  if (got === all) return []
  const most = new Int8Array((trip.size * trip.size * 4) << trip.ice.length).fill(-1)
  let edge: Stand[] = [{ pose: last?.to ?? trip.start, battery: last?.battery ?? trip.battery, got }]
  for (let left = trip.slots - done.length; left > 0 && edge.length; left--) {
    const next: Stand[] = []
    for (const before of edge) {
      for (const move of MOVES) {
        const { to: pose, battery, mishap } = act(trip, before.pose, move, before.battery)
        if (mishap) continue
        const got = move === 'forward' ? before.got | iceAt(trip, pose) : before.got
        const stand: Stand = { pose, battery, got, before, move }
        if (got === all) return movesTo(stand)
        // Being here again only helps with more battery than last time, if the battery matters at all.
        const bars = trip.battery < PLENTY ? battery : 0
        const key = (((pose.row * trip.size + pose.col) * 4 + pose.facing) << trip.ice.length) | got
        if (most[key] >= bars) continue
        most[key] = bars
        next.push(stand)
      }
    }
    edge = next
  }
  return undefined
}

/** The bit for the ice on this square, or 0. */
function iceAt({ ice }: Trip, pose: Pose): number {
  const found = ice.findIndex((spot) => same(spot, pose))
  return found < 0 ? 0 : 1 << found
}

function movesTo(stand: Stand): Move[] {
  const moves: Move[] = []
  for (let at: Stand | undefined = stand; at?.move; at = at.before) moves.unshift(at.move)
  return moves
}

/** Goes for whatever ice is nearest, then the next, and never thinks about the battery or how to get back. */
export function nearestFirst(trip: Trip): Move[] {
  const easy = { ...trip, battery: PLENTY }
  const plan: Move[] = []
  for (;;) {
    const { steps } = drive(easy, plan)
    const left = trip.ice.filter((_, i) => !steps.some((s) => s.ice === i))
    const ways = left.map((ice) => solve({ ...easy, ice: [ice], start: steps.at(-1)?.to ?? trip.start })).filter((way) => way !== undefined)
    if (!ways.length) return plan
    plan.push(...ways.reduce((a, b) => (b.length < a.length ? b : a)))
  }
}

/** `add` goes at the end of the plan. `remove` is the place of a move to take out. */
export type Hint = { add: Move } | { remove: number } | 'go'

/** The next thing to do to this plan. Following these always ends in the shortest plan that works. */
export function hint(trip: Trip, plan: readonly Move[]): Hint {
  const { steps, ending } = drive(trip, plan)
  if (ending === 'won') return 'go'
  if (ending !== 'early') return { remove: steps.length - 1 }
  const rest = solve(trip, plan)
  // A start that makes the way longer is not worth keeping.
  const good = rest && plan.length + rest.length === solve(trip)!.length
  return good ? { add: rest[0] } : { remove: plan.length - 1 }
}
