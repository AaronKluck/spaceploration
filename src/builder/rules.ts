/**
 * Decides how a rocket flies. No 3D in here, so it can be tested on its own.
 *
 * Range uses the real rocket equation with friendly numbers, so dropping empty
 * tanks and carrying lighter fuel really do help.
 */

export type FuelKind = 'fuel' | 'iceFuel' | 'marsFuel'
export type StackPart = 'engine' | FuelKind | 'oxygen' | 'separator' | 'cabin'
export type PartKind = StackPart | 'booster' | 'fins'

export interface Design {
  /** From the bottom up. The cabin, if any, is always last. */
  stack: StackPart[]
  left: boolean
  right: boolean
  fins: boolean
}

export type OutcomeKind =
  | 'empty'
  | 'noCabin'
  | 'noEngine'
  | 'noFuel'
  | 'noOxygen'
  | 'hotSeat'
  | 'tooHeavy'
  | 'lopsided'
  | 'wobbly'
  | 'short'
  | 'ok'

export interface Outcome {
  kind: OutcomeKind
  range: number
}

export const MAX_STACK = 10
export const STARTING_PARTS: PartKind[] = ['engine', 'fuel', 'oxygen', 'cabin', 'fins', 'booster', 'separator']

const ENGINE = { mass: 1, thrust: 12 }
const TANK = { empty: 0.25, load: 1.5 }
const CABIN_MASS = 1.5
const SEPARATOR_MASS = 0.1
const FINS_MASS = 0.2
const BOOSTER = { full: 2, empty: 0.4, thrust: 8, speed: 2.5 }
/** Exhaust speed: how much push each bite of fuel gives. Best first. */
const FUEL_SPEED: Record<FuelKind, number> = { iceFuel: 4.4, marsFuel: 3.6, fuel: 3 }
const FUEL_KINDS = Object.keys(FUEL_SPEED) as FuelKind[]

const isFuel = (part: StackPart): part is FuelKind => part in FUEL_SPEED

function mass(part: StackPart): number {
  if (part === 'engine') return ENGINE.mass
  if (part === 'cabin') return CABIN_MASS
  if (part === 'separator') return SEPARATOR_MASS
  return TANK.empty + TANK.load
}

/** Splits the stack at each separator. A separator falls away with the stage below it. */
export function stagesOf(stack: StackPart[]): StackPart[][] {
  const stages: StackPart[][] = [[]]
  for (const part of stack) {
    stages[stages.length - 1].push(part)
    if (part === 'separator') stages.push([])
  }
  return stages.filter((s) => s.length > 0)
}

interface Burn {
  propellant: number
  speed: number
}

/** Fuel only burns with oxygen, so tanks work in pairs. The best fuel goes first. */
function burnOf(stage: StackPart[]): Burn {
  if (stage[0] !== 'engine') return { propellant: 0, speed: 0 }
  let oxygen = stage.filter((p) => p === 'oxygen').length
  let pairs = 0
  let speed = 0
  for (const kind of FUEL_KINDS) {
    const used = Math.min(oxygen, stage.filter((p) => p === kind).length)
    oxygen -= used
    pairs += used
    speed += used * FUEL_SPEED[kind]
  }
  return { propellant: pairs * 2 * TANK.load, speed: pairs ? speed / pairs : 0 }
}

function boosterCount(d: Design): number {
  return Number(d.left) + Number(d.right)
}

export function totalMass(d: Design): number {
  return d.stack.reduce((sum, p) => sum + mass(p), 0) + boosterCount(d) * BOOSTER.full + (d.fins ? FINS_MASS : 0)
}

function canLift(d: Design): boolean {
  const burning = burnOf(stagesOf(d.stack)[0] ?? []).propellant > 0
  return (burning ? ENGINE.thrust : 0) + boosterCount(d) * BOOSTER.thrust > totalMass(d) * 1.05
}

/** How far it could go if nothing silly happens on the way up. */
export function rangeOf(d: Design): number {
  if (!d.stack.includes('cabin') || !canLift(d)) return 0
  let weight = totalMass(d)
  let range = 0
  const boosters = boosterCount(d)
  if (boosters) {
    const used = boosters * (BOOSTER.full - BOOSTER.empty)
    range += BOOSTER.speed * Math.log(weight / (weight - used))
    weight -= boosters * BOOSTER.full
  }
  stagesOf(d.stack).forEach((stage, i) => {
    const burn = burnOf(stage)
    if (burn.propellant) range += burn.speed * Math.log(weight / (weight - burn.propellant))
    weight -= stage.reduce((sum, p) => sum + mass(p), 0)
    if (i === 0 && d.fins) weight -= FINS_MASS
  })
  return range
}

export function fly(d: Design, need: number): Outcome {
  const range = rangeOf(d)
  const is = (kind: OutcomeKind): Outcome => ({ kind, range })
  if (!d.stack.length && !boosterCount(d)) return is('empty')
  if (!d.stack.includes('cabin')) return is('noCabin')

  const stages = stagesOf(d.stack)
  const bottom = stages[0]
  if (stages.some((stage) => stage.lastIndexOf('engine') > 0)) return is('hotSeat')
  if (!boosterCount(d)) {
    if (bottom[0] !== 'engine') return is('noEngine')
    if (!bottom.some(isFuel)) return is('noFuel')
    if (!bottom.includes('oxygen')) return is('noOxygen')
  }
  if (!canLift(d)) return is('tooHeavy')
  if (d.left !== d.right) return is('lopsided')
  if (!d.fins) return is('wobbly')
  return is(range < need ? 'short' : 'ok')
}

/** Snaps a part on. Returns null if there is no room for it. */
export function addPart(d: Design, part: PartKind): Design | null {
  if (part === 'fins') return d.fins ? null : { ...d, fins: true }
  if (part === 'booster') {
    if (!d.left) return { ...d, left: true }
    return d.right ? null : { ...d, right: true }
  }
  const capped = d.stack[d.stack.length - 1] === 'cabin'
  if (part === 'cabin') return capped ? null : { ...d, stack: [...d.stack, 'cabin'] }
  // Always leave a space for the cabin.
  if (d.stack.length - Number(capped) >= MAX_STACK - 1) return null
  const stack = d.stack.slice()
  stack.splice(part === 'engine' ? engineSpot(d.stack) : stack.length - Number(capped), 0, part)
  return { ...d, stack }
}

/** An engine slides in under the top stage's tanks. If there already is one, it goes on top. */
function engineSpot(stack: StackPart[]): number {
  const end = stack.at(-1) === 'cabin' ? stack.length - 1 : stack.length
  const start = stack.lastIndexOf('separator') + 1
  return stack[start] === 'engine' ? end : start
}

export type Slot = { at: 'stack'; index: number } | { at: 'left' } | { at: 'right' } | { at: 'fins' }

export function removePart(d: Design, slot: Slot): Design {
  if (slot.at === 'stack') return { ...d, stack: d.stack.filter((_, i) => i !== slot.index) }
  return { ...d, [slot.at]: false }
}

/** The next part worth adding, or null if adding things will not help. */
export function suggest(d: Design, unlocked: PartKind[], need: number): PartKind | null {
  const { kind, range } = fly(d, need)
  if (kind === 'ok' || kind === 'hotSeat') return null
  if (kind === 'lopsided') return 'booster'
  if (kind === 'wobbly') return 'fins'
  if (kind === 'tooHeavy') return d.left && d.right ? null : 'booster'

  const bestFuel = FUEL_KINDS.find((f) => unlocked.includes(f)) ?? 'fuel'
  const stages = stagesOf(d.stack.filter((p) => p !== 'cabin'))
  const top = stages[stages.length - 1] ?? []
  if (!top.includes('separator')) {
    if (top[0] !== 'engine') return 'engine'
    const fuels = top.filter(isFuel).length
    const oxygens = top.filter((p) => p === 'oxygen').length
    if (fuels < oxygens || !fuels) return bestFuel
    if (oxygens < fuels) return 'oxygen'
  }
  if (!d.stack.includes('cabin')) return 'cabin'
  if (!d.fins) return 'fins'

  // Everything works but it falls short: try what one or two more pieces would do.
  const straight = { ...d, left: true, right: true }
  if (!d.left && fly(straight, need).kind === 'ok') return 'booster'
  const pair = [bestFuel, 'oxygen'] as const
  let grown: Design | null = d
  for (const part of pair) grown = grown && addPart(grown, part)
  if (grown && top[0] === 'engine' && rangeOf(grown) > range) return bestFuel
  return rangeOf(straight) > range && !d.left ? 'booster' : null
}

/** A rocket that works, for the "Help me" button. */
export function recipe(unlocked: PartKind[], need: number): Design {
  const best = FUEL_KINDS.find((f) => unlocked.includes(f)) ?? 'fuel'
  const simple: Design = {
    stack: ['engine', best, 'oxygen', best, 'oxygen', 'cabin'],
    left: false,
    right: false,
    fins: true,
  }
  if (rangeOf(simple) >= need) return simple
  return { ...simple, left: true, right: true }
}
