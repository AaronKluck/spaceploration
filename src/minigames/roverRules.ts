/** The rules of the rover puzzle. Nothing here knows about 3D or buttons. */

export type Move = 'left' | 'forward' | 'right'
/** Sand traps the rover, and hills use up extra battery. */
export type Ground = 'flat' | 'rock' | 'sand' | 'hill'

export interface Spot {
  col: number
  row: number
}

/** 0 is away from us, and then around to the right: 1 is right, 2 is toward us, 3 is left. */
export type Facing = 0 | 1 | 2 | 3

export interface Pose extends Spot {
  facing: Facing
}

/** One drive: a little map with ice on it. */
export interface Trip {
  size: number
  /** By row, from the far side to ours, and then by column. */
  ground: Ground[][]
  ice: Spot[]
  start: Pose
  /** How many moves fit in the plan. */
  slots: number
  /** How many bars the battery has. */
  battery: number
}

export type Mishap = 'crash' | 'stuck' | 'fell' | 'empty'

/** What happened when the rover did one move. */
export interface Step {
  from: Pose
  to: Pose
  /** Bars left in the battery afterward. */
  battery: number
  /** Which ice it picked up, if any. */
  ice?: number
  mishap?: Mishap
}

export interface Drive {
  steps: Step[]
  /** `early` means the plan ran out before the rover had all the ice. */
  ending: 'won' | 'early' | Mishap
}

const AHEAD: Record<Facing, Spot> = {
  0: { col: 0, row: -1 },
  1: { col: 1, row: 0 },
  2: { col: 0, row: 1 },
  3: { col: -1, row: 0 },
}

export const HILL_BARS = 3
/** How many bars it takes to drive onto a square. Turning is free. */
export const barsFor = (ground: Ground): number => (ground === 'hill' ? HILL_BARS : 1)

export const same = (a: Spot, b: Spot): boolean => a.col === b.col && a.row === b.row

const inside = ({ size }: Trip, { col, row }: Spot): boolean => col >= 0 && row >= 0 && col < size && row < size

export const turned = (facing: Facing, move: 'left' | 'right'): Facing => ((facing + (move === 'left' ? 3 : 1)) % 4) as Facing

/** Does one move. After a mishap, `to` is the square where it happened. */
export function act(trip: Trip, from: Pose, move: Move, battery: number): Omit<Step, 'ice'> {
  if (battery <= 0) return { from, to: from, battery: 0, mishap: 'empty' }
  if (move !== 'forward') return { from, to: { ...from, facing: turned(from.facing, move) }, battery }
  const { col, row } = AHEAD[from.facing]
  const to: Pose = { col: from.col + col, row: from.row + row, facing: from.facing }
  if (!inside(trip, to)) return { from, to, battery, mishap: 'fell' }
  const ground = trip.ground[to.row][to.col]
  if (ground === 'rock') return { from, to, battery, mishap: 'crash' }
  const left = battery - barsFor(ground)
  if (left < 0) return { from, to, battery: 0, mishap: 'empty' }
  if (ground === 'sand') return { from, to, battery: left, mishap: 'stuck' }
  return { from, to, battery: left }
}

/** Drives the whole plan, until all the ice is found or something goes wrong. */
export function drive(trip: Trip, plan: readonly Move[]): Drive {
  const steps: Step[] = []
  const got = new Set<number>()
  let pose = trip.start
  let battery = trip.battery
  for (const move of plan) {
    const step: Step = act(trip, pose, move, battery)
    steps.push(step)
    if (step.mishap) return { steps, ending: step.mishap }
    ;({ to: pose, battery } = step)
    const found = trip.ice.findIndex((ice, i) => !got.has(i) && same(ice, pose))
    if (found >= 0) {
      got.add(found)
      step.ice = found
    }
    if (got.size === trip.ice.length) return { steps, ending: 'won' }
  }
  return { steps, ending: 'early' }
}
