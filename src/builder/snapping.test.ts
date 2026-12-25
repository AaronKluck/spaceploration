import { describe, expect, it } from 'vitest'
import { MAX_STACK, type Design, type StackPart } from './rules'
import { addPart, placePart, removePart, slotNear } from './snapping'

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
