import { describe, expect, it } from 'vitest'
import { MAX_STACK, rangeOf, type Design, type PartKind, type StackPart } from './rules'
import { addPart, placePart, removePart, slotNear, withCabin } from './snapping'

const rocket = (stack: StackPart[], extra: Partial<Design> = {}): Design => ({ stack, left: false, right: false, fins: true, ...extra })

describe('tapping a part', () => {
  it('puts new parts under the cabin', () => {
    expect(addPart(rocket(['engine', 'cabin']), 'fuel')!.stack).toEqual(['engine', 'fuel', 'cabin'])
  })
  it('slides an engine in under the tanks, but only one per stage', () => {
    expect(addPart(rocket(['fuel', 'oxygen', 'cabin']), 'engine')!.stack).toEqual(['engine', 'fuel', 'oxygen', 'cabin'])
    expect(addPart(rocket(['engine', 'separator', 'fuel']), 'engine')!.stack).toEqual(['engine', 'separator', 'engine', 'fuel'])
    expect(addPart(rocket(['engine', 'fuel', 'cabin']), 'engine')!.stack).toEqual(['engine', 'fuel', 'engine', 'cabin'])
  })
  it('refuses a second cabin, extra boosters, and a rocket that is too tall', () => {
    expect(addPart(rocket(['cabin']), 'cabin')).toBeNull()
    expect(addPart(rocket([], { left: true, right: true }), 'booster')).toBeNull()
    const tall = rocket(Array<StackPart>(MAX_STACK - 1).fill('fuel'))
    expect(addPart(tall, 'oxygen')).toBeNull()
    expect(addPart(tall, 'cabin')!.stack).toHaveLength(MAX_STACK)
  })
  it('can always see how far the rocket goes once it has a cabin', () => {
    const stack: StackPart[] = ['engine', 'fuel', 'oxygen']
    const done = rocket([...stack, 'cabin'])
    expect(withCabin(rocket(stack))).toEqual(done)
    expect(withCabin(done)).toBe(done)
    expect(rangeOf(rocket(stack))).toBe(0)
    expect(rangeOf(withCabin(rocket(stack)))).toBeGreaterThan(0)
  })
  it('puts an ion engine on top, and everything after it below', () => {
    let d = rocket(['engine', 'fuel', 'oxygen', 'cabin'])
    d = addPart(d, 'ionEngine')!
    expect(d.stack).toEqual(['engine', 'fuel', 'oxygen', 'ionEngine', 'cabin'])
    d = addPart(d, 'separator')!
    expect(d.stack).toEqual(['engine', 'fuel', 'oxygen', 'separator', 'ionEngine', 'cabin'])
    d = addPart(d, 'fuel')!
    expect(d.stack).toEqual(['engine', 'fuel', 'oxygen', 'fuel', 'separator', 'ionEngine', 'cabin'])
  })
  it('lets him try an ion engine at the bottom, then slides a normal engine under it', () => {
    const d = addPart(rocket(['ionEngine', 'cabin']), 'fuel')!
    expect(d.stack).toEqual(['ionEngine', 'fuel', 'cabin'])
    expect(addPart(d, 'engine')!.stack).toEqual(['engine', 'ionEngine', 'fuel', 'cabin'])
    expect(addPart(rocket(['separator', 'ionEngine', 'cabin']), 'engine')!.stack).toEqual(['engine', 'separator', 'ionEngine', 'cabin'])
  })
  it('has one place each for a Sun shield and solar wings', () => {
    const d = addPart(addPart(rocket(['engine', 'cabin']), 'sunShield')!, 'solarWings')!
    expect([d.shield, d.wings]).toEqual([true, true])
    expect([addPart(d, 'sunShield'), addPart(d, 'solarWings')]).toEqual([null, null])
    expect(removePart(d, { at: 'shield' }).shield).toBe(false)
  })
  it('has room for boosters or solar wings, but not both', () => {
    expect(addPart(rocket([], { left: true }), 'solarWings')).toBeNull()
    expect(addPart(rocket([], { wings: true }), 'booster')).toBeNull()
  })
  it('has room for boosters beside the nuclear battery, but not for solar wings', () => {
    const d = addPart(rocket(['engine', 'cabin'], { left: true }), 'nuclearBattery')!
    expect(d.battery).toBe(true)
    expect(addPart(d, 'booster')?.right).toBe(true)
    expect([addPart(d, 'nuclearBattery'), addPart(d, 'solarWings'), addPart(rocket([], { wings: true }), 'nuclearBattery')]).toEqual([null, null, null])
  })
  it('removes parts', () => {
    expect(removePart(rocket(['engine', 'fuel', 'cabin']), { at: 'stack', index: 1 }).stack).toEqual(['engine', 'cabin'])
    expect(removePart(rocket([], { left: true }), { at: 'left' }).left).toBe(false)
  })
})

describe('dragging a part', () => {
  const d = rocket(['engine', 'fuel', 'cabin'])
  const index = (y: number) => {
    const slot = slotNear(d, 'oxygen', 0, y)
    return slot?.at === 'stack' ? slot.index : slot
  }
  it('goes between the parts it is held over, but never above the cabin', () => {
    expect([0, 0.5, 1, 2.2].map(index)).toEqual([0, 1, 2, 2])
    expect(placePart(d, 'oxygen', { at: 'stack', index: 1 }).stack).toEqual(['engine', 'oxygen', 'fuel', 'cabin'])
  })
  it('does not snap on when held far away', () => {
    expect(slotNear(d, 'oxygen', 2, 1)).toBeNull()
    expect(slotNear(d, 'oxygen', 0, -1)).toBeNull()
    expect(slotNear(d, 'oxygen', 0, 9)).toBeNull()
  })
  it('puts the cabin on top and boosters on the side he picks', () => {
    expect(slotNear(rocket(['engine', 'fuel']), 'cabin', 0, 0)).toEqual({ at: 'stack', index: 2 })
    expect(slotNear(d, 'booster', 0.8, 1)).toEqual({ at: 'right' })
    expect(slotNear({ ...d, right: true }, 'booster', 0.8, 1)).toEqual({ at: 'left' })
  })
})

it('puts the second splitter and ion engine on top of the first, whichever he taps first, and tanks below both', () => {
  const first = rocket(['engine', 'separator', 'ionEngine', 'cabin'])
  const both = ['engine', 'separator', 'ionEngine', 'separator', 'ionEngine', 'cabin']
  const tap = (...parts: PartKind[]) => parts.reduce((d, part) => addPart(d, part)!, first).stack
  expect(tap('separator', 'ionEngine')).toEqual(both)
  expect(tap('ionEngine', 'separator')).toEqual(both)
  expect(tap('separator', 'ionEngine', 'oxygen')).toEqual(['engine', 'oxygen', ...both.slice(1)])
})

it('snaps a fusion engine in under the cabin, and everything else goes below it', () => {
  const d = rocket(['engine', 'separator', 'cabin'])
  const fusion = addPart(d, 'fusionEngine')!
  expect(fusion.stack).toEqual(['engine', 'separator', 'fusionEngine', 'cabin'])
  expect(addPart(fusion, 'oxygen')!.stack).toEqual(['engine', 'oxygen', 'separator', 'fusionEngine', 'cabin'])
})
