import { describe, expect, it } from 'vitest'
import { places } from '../content/places'
import {
  addPart,
  fly,
  MAX_STACK,
  rangeOf,
  recipe,
  removePart,
  stagesOf,
  STARTING_PARTS,
  suggest,
  type Design,
  type PartKind,
  type StackPart,
} from './rules'

const NEED = { moon: places.moon.need, mars: places.mars.need }
const rocket = (stack: StackPart[], extra: Partial<Design> = {}): Design => ({
  stack,
  left: false,
  right: false,
  fins: true,
  ...extra,
})
const kind = (d: Design, need = NEED.moon) => fly(d, need).kind
const withIce: PartKind[] = [...STARTING_PARTS, 'iceFuel']

/** Every sensible stack that can be built from the given parts. */
function* everyRocket(parts: StackPart[]): Generator<Design> {
  function* grow(stack: StackPart[]): Generator<StackPart[]> {
    yield stack
    if (stack.length < MAX_STACK - 1) for (const p of parts) yield* grow([...stack, p])
  }
  for (const stack of grow([])) {
    for (const both of [false, true]) yield rocket([...stack, 'cabin'], { left: both, right: both })
  }
}

describe('ways to fail', () => {
  it.each<[string, Design]>([
    ['empty', rocket([], { fins: false })],
    ['noCabin', rocket(['engine', 'fuel', 'oxygen'])],
    ['noEngine', rocket(['fuel', 'oxygen', 'cabin'])],
    ['noFuel', rocket(['engine', 'oxygen', 'cabin'])],
    ['noOxygen', rocket(['engine', 'fuel', 'cabin'])],
    ['hotSeat', rocket(['fuel', 'oxygen', 'engine', 'cabin'])],
    ['tooHeavy', rocket(['engine', 'fuel', 'oxygen', 'fuel', 'oxygen', 'fuel', 'oxygen', 'cabin'])],
    ['lopsided', rocket(['engine', 'fuel', 'oxygen', 'cabin'], { left: true })],
    ['wobbly', rocket(['engine', 'fuel', 'oxygen', 'cabin'], { fins: false })],
    ['short', rocket(['engine', 'fuel', 'oxygen', 'cabin'])],
  ])('%s', (expected, design) => expect(kind(design)).toBe(expected))
})

describe('what helps', () => {
  const pair = rocket(['engine', 'fuel', 'oxygen', 'cabin'])
  it('two pairs of tanks reach the Moon', () => {
    expect(kind(rocket(['engine', 'fuel', 'oxygen', 'fuel', 'oxygen', 'cabin']))).toBe('ok')
  })
  it('one pair with boosters reaches the Moon', () => {
    expect(kind({ ...pair, left: true, right: true })).toBe('ok')
  })
  it('dropping empty tanks goes farther', () => {
    const one = rocket(['engine', 'fuel', 'oxygen', 'fuel', 'oxygen', 'cabin'])
    const two = rocket(['engine', 'fuel', 'oxygen', 'separator', 'engine', 'fuel', 'oxygen', 'cabin'])
    expect(rangeOf(two)).toBeGreaterThan(rangeOf(one))
  })
  it('a spare tank with no partner is dead weight', () => {
    expect(rangeOf(rocket(['engine', 'fuel', 'fuel', 'oxygen', 'cabin']))).toBeLessThan(rangeOf(pair))
  })
})

describe('Mars is a real second step', () => {
  it('cannot be reached with starting parts, however they are stacked', () => {
    let best = 0
    // Tank order within a stage makes no difference, but trying them all is cheap enough.
    for (const d of everyRocket(['engine', 'fuel', 'oxygen', 'separator'])) {
      const o = fly(d, NEED.mars)
      if (o.kind === 'ok' || o.kind === 'short') best = Math.max(best, o.range)
    }
    console.log('best range with starting parts:', best.toFixed(2))
    expect(best).toBeGreaterThan(NEED.moon)
    expect(best).toBeLessThan(NEED.mars)
  })
  it('can be reached with ice fuel and boosters', () => {
    const d = rocket(['engine', 'iceFuel', 'oxygen', 'iceFuel', 'oxygen', 'cabin'], { left: true, right: true })
    expect(kind(d, NEED.mars)).toBe('ok')
  })
  it('can be reached with ice fuel and two stages', () => {
    const d = rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'engine', 'iceFuel', 'oxygen', 'cabin'])
    expect(kind(d, NEED.mars)).toBe('ok')
  })
})

describe('help', () => {
  it('leads from an empty pad to a working rocket', () => {
    for (const [need, unlocked] of [
      [NEED.moon, STARTING_PARTS],
      [NEED.mars, withIce],
    ] as const) {
      let d = rocket([], { fins: false })
      for (let i = 0; i < 16 && kind(d, need) !== 'ok'; i++) {
        const part = suggest(d, [...unlocked], need)
        expect(part, `stuck at ${JSON.stringify(d)}`).not.toBeNull()
        d = addPart(d, part!)!
      }
      expect(kind(d, need)).toBe('ok')
    }
  })
  it('recipes work', () => {
    expect(kind(recipe(STARTING_PARTS, NEED.moon))).toBe('ok')
    expect(kind(recipe(withIce, NEED.mars), NEED.mars)).toBe('ok')
  })
})

describe('snapping parts', () => {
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
  it('splits stages at separators', () => {
    expect(stagesOf(['engine', 'separator', 'cabin'])).toEqual([['engine', 'separator'], ['cabin']])
  })
})
