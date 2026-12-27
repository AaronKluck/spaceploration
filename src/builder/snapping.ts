/** Where pieces can go on a rocket. No 3D in here, so it can be tested on its own. */
import { isGentle, MAX_STACK, type Design, type PartKind, type StackPart } from './rules'

export type Slot = { at: 'stack'; index: number } | { at: 'left' } | { at: 'right' } | { at: 'fins' } | { at: 'shield' } | { at: 'wings' } | { at: 'battery' }

export const HEIGHTS: Record<PartKind, number> = {
  engine: 0.52,
  ionEngine: 0.56,
  lightSail: 0.36,
  fusionEngine: 0.78,
  fuel: 0.6,
  iceFuel: 0.6,
  marsFuel: 0.6,
  oxygen: 0.6,
  separator: 0.16,
  cabin: 1.2,
  booster: 1.45,
  fins: 0.95,
  sunShield: 0.3,
  solarWings: 1.2,
  nuclearBattery: 0.62,
}
const BOOSTER_X = 0.63
/** How much of the nose sticks up into the Sun shield. */
const NOSE_IN_SHIELD = 0.14
/** How close to the rocket a piece must be to snap on. */
const REACH = { side: 1.5, below: 0.6, above: 1.5 }

export const sameSlot = (a: Slot, b: Slot): boolean =>
  a.at === b.at && (a.at !== 'stack' || b.at !== 'stack' || a.index === b.index)

/** Where a piece goes if he just taps it, or null if there is no room for it. */
export function openSlot(d: Design, part: PartKind): Slot | null {
  if (part === 'fins') return d.fins ? null : { at: 'fins' }
  if (part === 'sunShield') return d.shield ? null : { at: 'shield' }
  if (part === 'solarWings') return d.wings || d.battery || d.left || d.right ? null : { at: 'wings' }
  if (part === 'nuclearBattery') return d.wings || d.battery ? null : { at: 'battery' }
  if (part === 'booster' && d.wings) return null
  if (part === 'booster') return !d.left ? { at: 'left' } : d.right ? null : { at: 'right' }
  const top = underCabin(d.stack)
  if (part === 'cabin') return top < d.stack.length ? null : { at: 'stack', index: top }
  // Always leave a space for the cabin.
  if (top >= MAX_STACK - 1) return null
  if (isGentle(part)) return { at: 'stack', index: top }
  if (part === 'separator' && splitUnderGentle(d.stack)) return { at: 'stack', index: top }
  const end = underGentleStages(d.stack)
  return { at: 'stack', index: part === 'engine' ? engineSpot(d.stack, end) : end }
}

/** Where a piece held at this spot would snap on. The rocket stands on y = 0, in the middle. */
export function slotNear(d: Design, part: PartKind, x: number, y: number): Slot | null {
  const usual = openSlot(d, part)
  const tall = Math.max(HEIGHTS.booster, heightOf(d.stack))
  if (!usual || Math.abs(x) > REACH.side || y < -REACH.below || y > tall + REACH.above) return null
  if (part === 'booster') {
    const side = x < 0 ? 'left' : 'right'
    return d[side] ? usual : { at: side }
  }
  if (usual.at !== 'stack' || part === 'cabin') return usual
  let index = 0
  while (index < underCabin(d.stack) && heightOf(d.stack.slice(0, index)) + HEIGHTS[d.stack[index]] / 2 < y) index++
  return { at: 'stack', index }
}

/** The middle of the bottom of a piece in this slot. */
export function restingPlace(d: Design, slot: Slot): { x: number; y: number } {
  if (slot.at === 'stack') return { x: 0, y: heightOf(d.stack.slice(0, slot.index)) }
  if (slot.at === 'shield') return { x: 0, y: Math.max(0, heightOf(d.stack) - NOSE_IN_SHIELD) }
  if (slot.at === 'wings' || slot.at === 'battery') return { x: 0, y: heightOf(d.stack.slice(0, d.stack.lastIndexOf('separator') + 1)) }
  return { x: slot.at === 'left' ? -BOOSTER_X : slot.at === 'right' ? BOOSTER_X : 0, y: 0 }
}

export const heightOf = (stack: StackPart[]): number => stack.reduce((sum, part) => sum + HEIGHTS[part], 0)

export function placePart(d: Design, part: PartKind, slot: Slot): Design {
  if (slot.at !== 'stack') return { ...d, [slot.at]: true }
  const stack = d.stack.slice()
  stack.splice(slot.index, 0, part as StackPart)
  return { ...d, stack }
}

/** Snaps a part on in its usual place. Returns null if there is no room for it. */
export function addPart(d: Design, part: PartKind): Design | null {
  const slot = openSlot(d, part)
  return slot && placePart(d, part, slot)
}

/** How the rocket will be once it has its cabin. That goes on last, so nobody should have to wait for it to see what the rocket can do. */
export const withCabin = (d: Design): Design => addPart(d, 'cabin') ?? d

export function removePart(d: Design, slot: Slot): Design {
  if (slot.at === 'stack') return { ...d, stack: d.stack.filter((_, i) => i !== slot.index) }
  return { ...d, [slot.at]: false }
}

const underCabin = (stack: StackPart[]): number => stack.length - Number(stack.at(-1) === 'cabin')

/** Whether the top piece is an engine for space, or a sail, that already has its splitter. The next splitter is for one more above it. */
function splitUnderGentle(stack: StackPart[]): boolean {
  const top = underCabin(stack)
  return isGentle(stack[top - 1]) && stack[top - 2] === 'separator'
}

/** Engines for space and sails riding on top need nothing else, so new pieces go below them and their splitters. */
function underGentleStages(stack: StackPart[]): number {
  let end = underCabin(stack)
  const gentle = stack.map(isGentle).lastIndexOf(true)
  if (gentle < 1 || stack.lastIndexOf('separator') > gentle) return end
  end = gentle
  while (stack[end - 1] === 'separator') {
    end--
    if (!isGentle(stack[end - 1])) break
    end--
  }
  return end
}

/** An engine slides in under the tanks of the stage that ends here. If there already is one, it goes on top. */
function engineSpot(stack: StackPart[], end: number): number {
  const start = stack.slice(0, end).lastIndexOf('separator') + 1
  return stack[start] === 'engine' ? end : start
}
