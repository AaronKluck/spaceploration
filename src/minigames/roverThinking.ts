import { act, barsFor, drive, same, turned, type Facing, type Move, type Pose, type Trip } from './roverRules'

const MOVES: Move[] = ['forward', 'left', 'right']
/** A battery this big never runs out. */
export const PLENTY = 99

/** `solve` looks at thousands of maps to find a good one, so a pose is only a number here. */
interface Stand {
  at: number
  battery: number
  /** One bit for each ice the rover has. */
  got: number
  before?: Stand
  move?: Move
}

/** What happens when the rover drives forward from somewhere. If that always goes wrong, there is no road. */
interface Road {
  to: number
  bars: number
  fills: boolean
  /** The bit for the ice on that square, or 0. */
  ice: number
}

/** The shortest plan that gets the ice that is left, starting after the moves in `done`. */
export function solve(trip: Trip, done: readonly Move[] = []): Move[] | undefined {
  const { steps } = drive(trip, done)
  const last = steps.at(-1)
  if (last?.mishap) return undefined
  const all = 2 ** trip.ice.length - 1
  const got = steps.reduce((sum, { ice }) => (ice === undefined ? sum : sum | (1 << ice)), 0)
  if (got === all) return []
  const roads: (Road | undefined)[] = []
  const most = new Int8Array((trip.size * trip.size * 4) << trip.ice.length).fill(-1)
  let edge: Stand[] = [{ at: numberOf(trip, last?.to ?? trip.start), battery: last?.battery ?? trip.battery, got }]
  for (let left = trip.slots - done.length; left > 0 && edge.length; left--) {
    const next: Stand[] = []
    for (const before of edge) {
      for (const move of MOVES) {
        const stand = after(trip, roads, before, move)
        if (!stand) continue
        if (stand.got === all) return movesTo(stand)
        // Being here again only helps with more battery than last time, if the battery matters at all.
        const bars = trip.battery < PLENTY ? stand.battery : 0
        const key = (stand.at << trip.ice.length) | stand.got
        if (most[key] >= bars) continue
        most[key] = bars
        next.push(stand)
      }
    }
    edge = next
  }
  return undefined
}

/** Where one move leads, or undefined if it goes wrong. `roads` keeps what it already found out about this map. */
function after(trip: Trip, roads: (Road | undefined)[], before: Stand, move: Move): Stand | undefined {
  const { at, battery, got } = before
  if (battery <= 0) return undefined
  if (move !== 'forward') return { at: at - (at % 4) + turned((at % 4) as Facing, move), battery, got, before, move }
  if (!(at in roads)) roads[at] = roadFrom(trip, at)
  const road = roads[at]
  if (!road || road.bars > battery) return undefined
  return { at: road.to, battery: road.fills ? trip.battery : battery - road.bars, got: got | road.ice, before, move }
}

function roadFrom(trip: Trip, at: number): Road | undefined {
  const col = Math.floor(at / 4) % trip.size
  const from: Pose = { col, row: Math.floor(at / 4 / trip.size), facing: (at % 4) as Facing }
  const { to, filled, mishap } = act(trip, from, 'forward', PLENTY)
  if (mishap) return undefined
  const ice = trip.ice.findIndex((spot) => same(spot, to))
  return { to: numberOf(trip, to), bars: barsFor(trip.ground[to.row][to.col]), fills: !!filled, ice: ice < 0 ? 0 : 1 << ice }
}

const numberOf = ({ size }: Trip, { col, row, facing }: Pose): number => (row * size + col) * 4 + facing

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
