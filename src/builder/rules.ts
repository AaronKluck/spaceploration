/**
 * Decides how a rocket flies. No 3D in here, so it can be tested on its own.
 *
 * Range uses the real rocket equation with friendly numbers, so dropping empty
 * tanks and carrying lighter fuel really do help.
 */

export type FuelKind = 'fuel' | 'iceFuel' | 'marsFuel'
export type StackPart = 'engine' | 'ionEngine' | FuelKind | 'oxygen' | 'separator' | 'cabin'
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
  | 'tooWeak'
  | 'tooHeavy'
  | 'lopsided'
  | 'wobbly'
  | 'ionStuck'
  | 'short'
  | 'ok'

export interface Outcome {
  kind: OutcomeKind
  range: number
}

export const MAX_STACK = 10
export const STARTING_PARTS: PartKind[] = ['engine', 'fuel', 'oxygen', 'cabin', 'fins', 'booster', 'separator']

const ENGINE = { mass: 1, thrust: 12 }
/** Carries its own xenon gas, like NASA's Dawn. Only a little, but it shoots out up to ten times faster than fire. */
const ION = { mass: 0.8, xenon: 0.4, speed: 30 }
const TANK = { empty: 0.25, load: 1.5 }
const CABIN_MASS = 1.5
const SEPARATOR_MASS = 0.1
const FINS_MASS = 0.2
const BOOSTER = { full: 2, empty: 0.4, thrust: 8, speed: 2.5 }
/** Exhaust speed: how much push each bite of fuel gives. Best first. */
const FUEL_SPEED: Record<FuelKind, number> = { iceFuel: 4.4, marsFuel: 3.6, fuel: 3 }
export const FUEL_KINDS = Object.keys(FUEL_SPEED) as FuelKind[]

export const isFuel = (part: StackPart): part is FuelKind => part in FUEL_SPEED

function mass(part: StackPart): number {
  if (part === 'engine') return ENGINE.mass
  if (part === 'ionEngine') return ION.mass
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

/**
 * What each stage burns. An ion engine only works once a normal engine has carried it to space.
 * Boosters are not enough: they burn out on the way up.
 */
function burnsOf(stages: StackPart[][]): Burn[] {
  let inSpace = false
  return stages.map((stage) => {
    if (stage[0] === 'ionEngine') return { propellant: inSpace ? ION.xenon : 0, speed: ION.speed }
    const burn = burnOf(stage)
    if (burn.propellant) inSpace = true
    return burn
  })
}

/** An ion engine that is never carried to space. */
function hasWeakIon(stages: StackPart[][]): boolean {
  const burns = burnsOf(stages)
  return stages.some((stage, i) => stage[0] === 'ionEngine' && !burns[i].propellant)
}

/** An ion engine with something other than a splitter right under it. */
const hasStuckIon = (stages: StackPart[][]): boolean => stages.some((stage) => stage.lastIndexOf('ionEngine') > 0)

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
  const stages = stagesOf(d.stack)
  const burns = burnsOf(stages)
  stages.forEach((stage, i) => {
    const burn = burns[i]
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
  // A splitter with nothing below it has nothing to drop.
  if (bottom[0] === 'separator') return is('noEngine')
  if (!boosterCount(d)) {
    if (bottom[0] === 'ionEngine') return is('tooWeak')
    if (bottom[0] !== 'engine') return is('noEngine')
    if (!bottom.some(isFuel)) return is('noFuel')
    if (!bottom.includes('oxygen')) return is('noOxygen')
  }
  if (!canLift(d)) return is('tooHeavy')
  if (d.left !== d.right) return is('lopsided')
  if (!d.fins) return is('wobbly')
  if (hasWeakIon(stages)) return is('tooWeak')
  if (range >= need) return is('ok')
  return is(hasStuckIon(stages) ? 'ionStuck' : 'short')
}
