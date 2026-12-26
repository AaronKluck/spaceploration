/** Help for a rocket that does not work yet. */
import { fly, FUEL_KINDS, type Design, type Goal, type PartKind, type StackPart } from './rules'
import { addPart, type Slot } from './snapping'
import { leftOf, type Tray } from './tray'

/** Put this piece here, or take off the one that is there. */
export type Step = { do: 'add' | 'remove'; kind: PartKind; slot: Slot }

/** The part that the last launch failed for lack of. Null if it needs a better idea, not one more part. */
export function lacking(d: Design, tray: Tray, goal: Goal): PartKind | null {
  const wanted = wantedParts(d, goal)
  return wanted.find((part) => leftOf(tray, d, part) > 0) ?? null
}

function wantedParts(d: Design, goal: Goal): PartKind[] {
  switch (fly(d, goal).kind) {
    case 'empty':
    case 'noEngine':
      return ['engine']
    case 'noCabin':
      return ['cabin']
    case 'noFuel':
      return FUEL_KINDS
    case 'noOxygen':
      return ['oxygen']
    case 'lopsided':
    case 'tooHeavy':
      return ['booster']
    case 'wobbly':
      return ['fins']
    case 'ionStuck':
    case 'sailStuck':
    case 'fusionStuck':
      return ['separator']
    case 'tooHot':
      return ['sunShield']
    case 'tooDim':
      return ['solarWings']
    case 'tooDark':
      return ['nuclearBattery']
    case 'tooWeak':
    case 'spaceOnly':
      return addPart(d, 'engine')?.stack[0] === 'engine' ? ['engine'] : []
    default:
      return []
  }
}

/** The next step from this rocket to the answer, building from the bottom up. */
export function nextStep(d: Design, answer: Design): Step | null {
  return stackStep(d.stack, answer.stack) ?? sideStep(d, answer)
}

/** Lines up his pieces with the answer's, in order. The first that does not line up goes, then the gaps are filled. */
function stackStep(stack: StackPart[], answer: StackPart[]): Step | null {
  const spots: number[] = []
  for (const [index, kind] of stack.entries()) {
    const spot = answer.indexOf(kind, (spots.at(-1) ?? -1) + 1)
    if (spot < 0) return { do: 'remove', kind, slot: { at: 'stack', index } }
    spots.push(spot)
  }
  const gap = answer.findIndex((_, i) => spots[i] !== i)
  return gap < 0 ? null : { do: 'add', kind: answer[gap], slot: { at: 'stack', index: gap } }
}

const SIDES = { fins: 'fins', left: 'booster', right: 'booster', wings: 'solarWings', battery: 'nuclearBattery', shield: 'sunShield' } as const

/** Takes things off first, because boosters and solar wings need the same space. */
function sideStep(d: Design, answer: Design): Step | null {
  const sides = Object.keys(SIDES) as (keyof typeof SIDES)[]
  const extra = sides.find((at) => d[at] && !answer[at])
  if (extra) return { do: 'remove', kind: SIDES[extra], slot: { at: extra } }
  const missing = sides.find((at) => !d[at] && answer[at])
  return missing ? { do: 'add', kind: SIDES[missing], slot: { at: missing } } : null
}
