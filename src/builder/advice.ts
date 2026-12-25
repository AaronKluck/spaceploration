/** Help for a rocket that does not work yet. */
import { fly, FUEL_KINDS, isFuel, rangeOf, stagesOf, type Design, type FuelKind, type PartKind, type StackPart } from './rules'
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
    case 'tooWeak':
      return addPart(d, 'engine')?.stack[0] === 'engine' ? 'engine' : null
    case 'ionStuck':
      return 'separator'
    case 'tooHeavy':
      return d.left && d.right ? null : 'booster'
    case 'short':
      return goFarther(d, unlocked, need)
    default:
      return null
  }
}

/** Everything works but it falls short: try what one or two more pieces would do. */
function goFarther(d: Design, unlocked: PartKind[], need: number): PartKind | null {
  const fuel = bestFuel(unlocked)
  const top = stagesOf(d.stack).filter((stage) => stage[0] !== 'ionEngine').at(-1) ?? []
  const fuels = top.filter(isFuel).length
  const oxygens = top.filter((p) => p === 'oxygen').length
  if (oxygens && top[0] !== 'engine') return 'engine'
  if (fuels !== oxygens) return fuels < oxygens ? fuel : 'oxygen'

  const boosted = { ...d, left: true, right: true }
  if (!d.left && fly(boosted, need).kind === 'ok') return 'booster'
  if (unlocked.includes('ionEngine') && !d.stack.includes('ionEngine')) return 'ionEngine'
  const fueled = addPart(d, fuel)
  const grown = fueled && addPart(fueled, 'oxygen')
  if (grown && rangeOf(grown) > rangeOf(d)) return fuel
  return !d.left && rangeOf(boosted) > rangeOf(d) ? 'booster' : null
}

/** A rocket that works, for the "Help me" button. If he is trying the ion engine, it shows how to use that. */
export function recipe(unlocked: PartKind[], need: number, current?: Design): Design {
  const best = bestFuel(unlocked)
  const tanks: StackPart[] = ['engine', best, 'oxygen', best, 'oxygen']
  const stacks: StackPart[][] = []
  if (!current?.stack.includes('ionEngine')) stacks.push([...tanks, 'cabin'])
  if (unlocked.includes('ionEngine')) stacks.push([...tanks, 'separator', 'ionEngine', 'cabin'])
  const rockets = stacks.flatMap((stack) => [false, true].map((both) => ({ stack, left: both, right: both, fins: true })))
  return rockets.find((d) => rangeOf(d) >= need) ?? rockets[rockets.length - 1]
}

const bestFuel = (unlocked: PartKind[]): FuelKind => FUEL_KINDS.find((f) => unlocked.includes(f)) ?? 'fuel'
