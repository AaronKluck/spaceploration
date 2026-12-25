/** Help for a rocket that does not work yet. */
import { fly, FUEL_KINDS, isFuel, rangeOf, stagesOf, type Design, type FuelKind, type PartKind } from './rules'
import { addPart } from './snapping'

/** The part this rocket needs most, or null if adding one will not fix it. */
export function lacking(d: Design, unlocked: PartKind[], need: number): PartKind | null {
  switch (fly(d, need).kind) {
    case 'empty':
    case 'noEngine':
      return 'engine'
    case 'noCabin':
      return 'cabin'
    case 'noFuel':
      return bestFuel(unlocked)
    case 'noOxygen':
      return 'oxygen'
    case 'lopsided':
      return 'booster'
    case 'wobbly':
      return 'fins'
    case 'tooHeavy':
      return d.left && d.right ? null : 'booster'
    case 'short':
      return goFarther(d, bestFuel(unlocked), need)
    default:
      return null
  }
}

/** Everything works but it falls short: try what one or two more pieces would do. */
function goFarther(d: Design, fuel: FuelKind, need: number): PartKind | null {
  const top = stagesOf(d.stack).at(-1) ?? []
  const fuels = top.filter(isFuel).length
  const oxygens = top.filter((p) => p === 'oxygen').length
  if (oxygens && top[0] !== 'engine') return 'engine'
  if (fuels !== oxygens) return fuels < oxygens ? fuel : 'oxygen'

  const boosted = { ...d, left: true, right: true }
  if (!d.left && fly(boosted, need).kind === 'ok') return 'booster'
  const fueled = addPart(d, fuel)
  const grown = fueled && addPart(fueled, 'oxygen')
  if (grown && rangeOf(grown) > rangeOf(d)) return fuel
  return !d.left && rangeOf(boosted) > rangeOf(d) ? 'booster' : null
}

/** A rocket that works, for the "Help me" button. */
export function recipe(unlocked: PartKind[], need: number): Design {
  const best = bestFuel(unlocked)
  const simple: Design = {
    stack: ['engine', best, 'oxygen', best, 'oxygen', 'cabin'],
    left: false,
    right: false,
    fins: true,
  }
  if (rangeOf(simple) >= need) return simple
  return { ...simple, left: true, right: true }
}

const bestFuel = (unlocked: PartKind[]): FuelKind => FUEL_KINDS.find((f) => unlocked.includes(f)) ?? 'fuel'
