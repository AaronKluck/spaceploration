/**
 * Decides how a rocket flies. No 3D in here, so it can be tested on its own.
 *
 * Range uses the real rocket equation with friendly numbers, so dropping empty
 * tanks and carrying lighter fuel really do help.
 */

export type FuelKind = 'fuel' | 'iceFuel' | 'marsFuel'
export type StackPart = 'engine' | 'ionEngine' | 'fusionEngine' | FuelKind | 'oxygen' | 'separator' | 'cabin'
export type PartKind = StackPart | 'booster' | 'fins' | 'sunShield' | 'solarWings'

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
}

/** What a rocket must cope with to get somewhere. */
export interface Goal {
  /** How far it must reach, in the same friendly units as `rangeOf`. */
  need: number
  /** Close to the Sun, a rocket needs a shield. Far away, an ion engine needs giant wings to catch enough light. */
  sun?: 'hot' | 'dim'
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
  | 'fusionStuck'
  | 'tooHot'
  | 'tooDim'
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
const BOOSTER = { full: 2, empty: 0.4, thrust: 8, speed: 2.5 }
/** Exhaust speed: how much push each bite of fuel gives. Best first. */
const FUEL_SPEED: Record<FuelKind, number> = { iceFuel: 4.4, marsFuel: 3.6, fuel: 3 }
export const FUEL_KINDS = Object.keys(FUEL_SPEED) as FuelKind[]

export const isFuel = (part: StackPart): part is FuelKind => part in FUEL_SPEED

function mass(part: StackPart): number {
  if (part === 'engine') return ENGINE.mass
  if (part === 'ionEngine') return ION.mass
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
 * What each stage burns. An ion engine or a fusion engine only works once a normal engine has carried it to space.
 * Boosters are not enough: they burn out on the way up. An ion engine also needs sunlight for its electricity.
 */
function burnsOf(stages: StackPart[][], sunlight = true): Burn[] {
  let inSpace = false
  return stages.map((stage) => {
    if (stage[0] === 'ionEngine') return { propellant: inSpace && sunlight ? ION.xenon : 0, speed: ION.speed }
    if (stage[0] === 'fusionEngine') return { propellant: inSpace ? FUSION.gas : 0, speed: FUSION.speed }
    const burn = burnOf(stage)
    if (burn.propellant) inSpace = true
    return burn
  })
}

type GentlePart = 'ionEngine' | 'fusionEngine'

/** These push so softly that they only work in space. */
export const isGentle = (part: PartKind | undefined): part is GentlePart => part === 'ionEngine' || part === 'fusionEngine'

/** An engine for space that is never carried there. */
function tooWeakPart(stages: StackPart[][]): GentlePart | undefined {
  const burns = burnsOf(stages)
  return stages.map((stage) => stage[0]).filter((_, i) => !burns[i].propellant).find(isGentle)
}
const weakness = (part: GentlePart): OutcomeKind => (part === 'fusionEngine' ? 'spaceOnly' : 'tooWeak')

/** An engine for space with something other than a splitter right under it. */
const isStuck = (stages: StackPart[][], part: GentlePart): boolean => stages.some((stage) => stage.lastIndexOf(part) > 0)

function boosterCount(d: Design): number {
  return Number(d.left) + Number(d.right)
}

export function totalMass(d: Design): number {
  const extras = (d.fins ? FINS_MASS : 0) + (d.shield ? SHIELD_MASS : 0) + (d.wings ? WINGS_MASS : 0)
  return d.stack.reduce((sum, p) => sum + mass(p), 0) + boosterCount(d) * BOOSTER.full + extras
}

const hasSunlight = (d: Design, { sun }: Pick<Goal, 'sun'>): boolean => sun !== 'dim' || !!d.wings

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
  const burns = burnsOf(stages, hasSunlight(d, goal))
  stages.forEach((stage, i) => {
    const burn = burns[i]
    if (burn.propellant) range += burn.speed * Math.log(weight / (weight - burn.propellant))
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
  if (isStuck(stages, 'ionEngine')) return is('ionStuck')
  if (isStuck(stages, 'fusionEngine')) return is('fusionStuck')
  return is(stages.some((stage) => stage[0] === 'ionEngine') && !hasSunlight(d, goal) ? 'tooDim' : 'short')
}
