/** Help for a rocket that does not work yet. */
import { fly, FUEL_KINDS, type Design, type PartKind, type StackPart } from './rules'
import { addPart, type Slot } from './snapping'
import { leftOf, type Tray } from './tray'

/** Put this piece here, or take off the one that is there. */
export type Step = { do: 'add' | 'remove'; kind: PartKind; slot: Slot }

/** The part that the last launch failed for lack of. Null if it needs a better idea, not one more part. */
export function lacking(d: Design, tray: Tray, need: number): PartKind | null {
  const wanted = wantedParts(d, need)
  return wanted.find((part) => leftOf(tray, d, part) > 0) ?? null
}

function wantedParts(d: Design, need: number): PartKind[] {
  switch (fly(d, need).kind) {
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
      return ['separator']
    case 'tooWeak':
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

function sideStep(d: Design, answer: Design): Step | null {
  for (const at of ['fins', 'left', 'right'] as const) {
    if (d[at] === answer[at]) continue
    return { do: answer[at] ? 'add' : 'remove', kind: at === 'fins' ? 'fins' : 'booster', slot: { at } }
  }
  return null
}
