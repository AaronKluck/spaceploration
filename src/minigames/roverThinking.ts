import { act, drive, same, type Move, type Pose, type Trip } from './roverRules'

const MOVES: Move[] = ['forward', 'left', 'right']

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
  const most = new Map<number, number>()
  let edge: Stand[] = [{ pose: last?.to ?? trip.start, battery: last?.battery ?? trip.battery, got }]
  for (let left = trip.slots - done.length; left > 0 && edge.length; left--) {
    const next: Stand[] = []
    for (const before of edge) {
      for (const move of MOVES) {
        const { to: pose, battery, mishap } = act(trip, before.pose, move, before.battery)
        if (mishap) continue
        const found = trip.ice.findIndex((ice) => same(ice, pose))
        const got = found < 0 ? before.got : before.got | (1 << found)
        const stand: Stand = { pose, battery, got, before, move }
        if (got === all) return movesTo(stand)
        // Being here again only helps with more battery than last time.
        const key = (((pose.row * trip.size + pose.col) * 4 + pose.facing) << trip.ice.length) | got
        if ((most.get(key) ?? -1) >= battery) continue
        most.set(key, battery)
        next.push(stand)
      }
    }
    edge = next
  }
  return undefined
}

function movesTo(stand: Stand): Move[] {
  const moves: Move[] = []
  for (let at: Stand | undefined = stand; at?.move; at = at.before) moves.unshift(at.move)
  return moves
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
