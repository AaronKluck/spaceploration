/**
 * Decides how a rocket flies. No 3D in here, so it can be tested on its own.
 *
 * Range uses the real rocket equation with friendly numbers, so dropping empty
 * tanks and carrying lighter fuel really do help.
 */

export type FuelKind = 'fuel' | 'iceFuel' | 'marsFuel'
export type StackPart = 'engine' | 'ionEngine' | 'lightSail' | 'fusionEngine' | FuelKind | 'oxygen' | 'separator' | 'cabin'
export type PartKind = StackPart | 'booster' | 'fins' | 'sunShield' | 'solarWings' | 'nuclearBattery'

export interface Design {
  /** From the bottom up. The cabin, if any, is always last. */
  stack: StackPart[]
  left: boolean
  right: boolean
  fins: boolean
  /** On the very top, over the nose. */
  shield?: boolean
  /** One on each side of the top stage. They fold up there, so there is no room for boosters too. */
  wings?: boolean
  /** Makes electricity from warm metal, so an ion engine runs without any sunlight. It fits where the wings would go. */
  battery?: boolean
}

/** What a rocket must cope with to get somewhere. */
export interface Goal {
  /** How far it must reach, in the same friendly units as `rangeOf`. */
  need: number
  /**
   * Close to the Sun, a rocket needs a shield. Far away, an ion engine needs giant wings to catch enough light. Where it is
   * dark, even those are not enough, and it needs the nuclear battery.
   */
  sun?: 'hot' | 'dim' | 'dark'
}

export type OutcomeKind =
  | 'empty'
  | 'noCabin'
  | 'noEngine'
  | 'noFuel'
  | 'noOxygen'
  | 'hotSeat'
  | 'tooWeak'
  | 'spaceOnly'
  | 'tooHeavy'
  | 'lopsided'
  | 'wobbly'
  | 'ionStuck'
  | 'sailStuck'
  | 'fusionStuck'
  | 'tooHot'
  | 'tooDim'
  | 'tooDark'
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
/** Sunlight pushes it, without any fuel, so only weight counts: half as heavy is twice as fast. Bigger than any that has really flown. */
const SAIL = { mass: 0.3, push: 9 }
/**
 * Carries its own special gas, and makes its own electricity, so it works in the dark without any wings. It goes farther than
 * anything else, but it is twice as heavy as an ion engine. Nobody has built one yet. The idea:
 * https://www.nasa.gov/directorates/stmd/niac/fusion-enabled-pluto-orbiter-and-lander/
 */
const FUSION = { mass: 1.6, gas: 0.8, speed: 34 }
const TANK = { empty: 0.25, load: 1.5 }
const CABIN_MASS = 1.5
const SEPARATOR_MASS = 0.1
const FINS_MASS = 0.2
const SHIELD_MASS = 0.3
const WINGS_MASS = 0.4
const BATTERY_MASS = 0.3
const BOOSTER = { full: 2, empty: 0.4, thrust: 8, speed: 2.5 }
/** Exhaust speed: how much push each bite of fuel gives. Best first. */
const FUEL_SPEED: Record<FuelKind, number> = { iceFuel: 4.4, marsFuel: 3.6, fuel: 3 }
export const FUEL_KINDS = Object.keys(FUEL_SPEED) as FuelKind[]

export const isFuel = (part: StackPart): part is FuelKind => part in FUEL_SPEED

function mass(part: StackPart): number {
  if (part === 'engine') return ENGINE.mass
  if (part === 'ionEngine') return ION.mass
  if (part === 'lightSail') return SAIL.mass
  if (part === 'fusionEngine') return FUSION.mass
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
  /** From sunlight, not from fuel. */
  push?: number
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
 * What each stage burns. An ion engine, a light sail or a fusion engine only works once a normal engine has carried it to space.
 * Boosters are not enough: they burn out on the way up. An ion engine also needs electricity.
 * A sail opens close to the Sun, before it flies far away, so it always has enough light.
 */
function burnsOf(stages: StackPart[][], power = true): Burn[] {
  let inSpace = false
  return stages.map((stage) => {
    if (stage[0] === 'ionEngine') return { propellant: inSpace && power ? ION.xenon : 0, speed: ION.speed }
    if (stage[0] === 'lightSail') return { propellant: 0, speed: 0, push: inSpace ? SAIL.push : 0 }
    if (stage[0] === 'fusionEngine') return { propellant: inSpace ? FUSION.gas : 0, speed: FUSION.speed }
    const burn = burnOf(stage)
    if (burn.propellant) inSpace = true
    return burn
  })
}

type GentlePart = 'ionEngine' | 'lightSail' | 'fusionEngine'

/** What goes wrong when one of these has no splitter right under it. */
const STUCK: Record<GentlePart, OutcomeKind> = { ionEngine: 'ionStuck', lightSail: 'sailStuck', fusionEngine: 'fusionStuck' }

/** These push so softly that they only work in space. */
export const isGentle = (part: PartKind | undefined): part is GentlePart => !!part && part in STUCK

/** An engine for space, or a sail, that is never carried there. */
function tooWeakPart(stages: StackPart[][]): GentlePart | undefined {
  const burns = burnsOf(stages)
  return stages.map((stage) => stage[0]).filter((_, i) => !burns[i].propellant && !burns[i].push).find(isGentle)
}
const weakness = (part: GentlePart): OutcomeKind => (part === 'fusionEngine' ? 'spaceOnly' : 'tooWeak')

/** An engine for space, or a sail, with something other than a splitter right under it. */
const stuckPart = (stages: StackPart[][]): GentlePart | undefined => stages.flatMap((stage) => stage.slice(1)).find(isGentle)

function boosterCount(d: Design): number {
  return Number(d.left) + Number(d.right)
}

export function totalMass(d: Design): number {
  const extras = (d.fins ? FINS_MASS : 0) + (d.shield ? SHIELD_MASS : 0) + (d.wings ? WINGS_MASS : 0) + (d.battery ? BATTERY_MASS : 0)
  return d.stack.reduce((sum, p) => sum + mass(p), 0) + boosterCount(d) * BOOSTER.full + extras
}

/** Whether an ion engine gets electricity there. */
const hasPower = (d: Design, { sun }: Pick<Goal, 'sun'>): boolean => !!d.battery || (sun === 'dim' ? !!d.wings : sun !== 'dark')

function canLift(d: Design): boolean {
  const burning = burnOf(stagesOf(d.stack)[0] ?? []).propellant > 0
  return (burning ? ENGINE.thrust : 0) + boosterCount(d) * BOOSTER.thrust > totalMass(d) * 1.05
}

/** How far it could go if nothing silly happens on the way up. */
export function rangeOf(d: Design, goal: Pick<Goal, 'sun'> = {}): number {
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
  const burns = burnsOf(stages, hasPower(d, goal))
  stages.forEach((stage, i) => {
    const burn = burns[i]
    if (burn.propellant) range += burn.speed * Math.log(weight / (weight - burn.propellant))
    if (burn.push) range += burn.push / weight
    weight -= stage.reduce((sum, p) => sum + mass(p), 0)
    if (i === 0 && d.fins) weight -= FINS_MASS
  })
  return range
}

export function fly(d: Design, goal: Goal): Outcome {
  const range = rangeOf(d, goal)
  const is = (kind: OutcomeKind): Outcome => ({ kind, range })
  if (!d.stack.length && !boosterCount(d)) return is('empty')
  if (!d.stack.includes('cabin')) return is('noCabin')

  const stages = stagesOf(d.stack)
  const bottom = stages[0]
  if (stages.some((stage) => stage.lastIndexOf('engine') > 0)) return is('hotSeat')
  // A splitter with nothing below it has nothing to drop.
  if (bottom[0] === 'separator') return is('noEngine')
  if (!boosterCount(d)) {
    if (isGentle(bottom[0])) return is(weakness(bottom[0]))
    if (bottom[0] !== 'engine') return is('noEngine')
    if (!bottom.some(isFuel)) return is('noFuel')
    if (!bottom.includes('oxygen')) return is('noOxygen')
  }
  if (!canLift(d)) return is('tooHeavy')
  if (d.left !== d.right) return is('lopsided')
  if (!d.fins) return is('wobbly')
  const weak = tooWeakPart(stages)
  if (weak) return is(weakness(weak))
  if (range >= goal.need) return is(goal.sun === 'hot' && !d.shield ? 'tooHot' : 'ok')
  const stuck = stuckPart(stages)
  if (stuck) return is(STUCK[stuck])
  if (hasPower(d, goal) || !stages.some((stage) => stage[0] === 'ionEngine')) return is('short')
  return is(goal.sun === 'dark' ? 'tooDark' : 'tooDim')
}
