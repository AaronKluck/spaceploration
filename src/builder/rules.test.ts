import { describe, expect, it } from 'vitest'
import { places } from '../content/places'
import { fly, MAX_STACK, rangeOf, stagesOf, totalMass, type Design, type StackPart } from './rules'

const NEED = { moon: places.moon.need, mars: places.mars.need }
const rocket = (stack: StackPart[], extra: Partial<Design> = {}): Design => ({
  stack,
  left: false,
  right: false,
  fins: true,
  ...extra,
})
const kind = (d: Design, need = NEED.moon) => fly(d, { need }).kind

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

describe('the light sail', () => {
  const lower: StackPart[] = ['engine', 'fuel', 'oxygen', 'separator']
  it('goes farther than no sail, without any fuel, and farther the less it pulls', () => {
    const light = rangeOf(rocket([...lower, 'lightSail', 'cabin']))
    expect(light).toBeGreaterThan(rangeOf(rocket([...lower, 'cabin'])) * 1.5)
    expect(rangeOf(rocket([...lower, 'lightSail', 'fuel', 'oxygen', 'cabin']))).toBeLessThan(light)
  })
  it('works without sunlight for electricity', () => {
    const sailing = rocket([...lower, 'lightSail', 'cabin'])
    const need = rangeOf(sailing) - 0.01
    expect(fly(sailing, { need, sun: 'dim' }).kind).toBe('ok')
  })
  it.each<[string, Design]>([
    ['tooWeak', rocket(['lightSail', 'cabin'])],
    ['tooWeak', rocket(['lightSail', 'cabin'], { left: true, right: true })],
    ['sailStuck', rocket(['engine', 'fuel', 'oxygen', 'lightSail', 'cabin'])],
  ])('can fail: %s', (want, design) => expect(kind(design)).toBe(want))
})

describe('ways to fail', () => {
  it.each<[string, Design]>([
    ['empty', rocket([], { fins: false })],
    ['noCabin', rocket(['engine', 'fuel', 'oxygen'])],
    ['noEngine', rocket(['fuel', 'oxygen', 'cabin'])],
    ['noEngine', rocket(['separator', 'engine', 'fuel', 'oxygen', 'cabin'], { left: true, right: true })],
    ['noFuel', rocket(['engine', 'oxygen', 'cabin'])],
    ['noOxygen', rocket(['engine', 'fuel', 'cabin'])],
    ['hotSeat', rocket(['fuel', 'oxygen', 'engine', 'cabin'])],
    ['tooHeavy', rocket(['engine', 'fuel', 'oxygen', 'fuel', 'oxygen', 'fuel', 'oxygen', 'cabin'])],
    ['lopsided', rocket(['engine', 'fuel', 'oxygen', 'cabin'], { left: true })],
    ['wobbly', rocket(['engine', 'fuel', 'oxygen', 'cabin'], { fins: false })],
    ['short', rocket(['engine', 'fuel', 'oxygen', 'cabin'])],
    ['tooWeak', rocket(['ionEngine', 'cabin'])],
    ['tooWeak', rocket(['ionEngine', 'fuel', 'oxygen', 'cabin'])],
    ['tooWeak', rocket(['ionEngine', 'cabin'], { left: true, right: true })],
    ['ionStuck', rocket(['engine', 'fuel', 'oxygen', 'ionEngine', 'cabin'])],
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
      const o = fly(d, { need: NEED.mars })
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

describe('the ion engine', () => {
  const lifter: StackPart[] = ['engine', 'fuel', 'oxygen']
  const onTop = rocket([...lifter, 'separator', 'ionEngine', 'cabin'])
  it('goes farther than any other rocket, once a normal stage has lifted it', () => {
    const best = rocket(['engine', ...Array<StackPart>(4).fill('iceFuel'), ...Array<StackPart>(4).fill('oxygen'), 'cabin'], {
      left: true,
      right: true,
    })
    expect(rangeOf(onTop)).toBeGreaterThan(1.2 * rangeOf(best))
    expect(kind(onTop, NEED.mars)).toBe('ok')
  })
  it('gets nowhere from the pad', () => {
    expect(rangeOf(rocket(['ionEngine', 'cabin']))).toBe(0)
  })
  it('gets no farther on boosters alone', () => {
    const d = rocket(['ionEngine', 'cabin'], { left: true, right: true })
    expect(kind(d)).toBe('tooWeak')
    expect(rangeOf(d)).toBeLessThan(NEED.moon)
  })
  it('is only dead weight without a splitter, but a strong rocket still arrives', () => {
    expect(rangeOf(rocket([...lifter, 'ionEngine', 'cabin']))).toBeLessThan(rangeOf(rocket([...lifter, 'cabin'])))
    expect(kind(rocket([...lifter, ...lifter.slice(1), 'ionEngine', 'cabin'], { left: true, right: true }))).toBe('ok')
  })
})

describe('the fusion engine', () => {
  const lifter: StackPart[] = ['engine', 'iceFuel', 'oxygen', 'separator']
  const fusion = rocket([...lifter, 'fusionEngine', 'cabin'])
  const ion = rocket([...lifter, 'ionEngine', 'cabin'])
  it('goes much farther than an ion engine on the same rocket, although it is heavier', () => {
    expect(rangeOf(fusion)).toBeGreaterThan(1.5 * rangeOf(ion))
    expect(totalMass(fusion)).toBeGreaterThan(totalMass(ion))
  })
  it('works in the dark without any wings', () => {
    const far = { need: 10, sun: 'dim' } as const
    expect(fly(fusion, far).kind).toBe('ok')
    expect(fly(ion, far).kind).toBe('tooDim')
  })
  it('cannot lift a rocket off the ground, not even with boosters', () => {
    expect(kind(rocket(['fusionEngine', 'cabin']))).toBe('spaceOnly')
    expect(kind(rocket(['fusionEngine', 'cabin'], { left: true, right: true }))).toBe('spaceOnly')
  })
  it('is only dead weight without a splitter', () => {
    const d = rocket(['engine', 'iceFuel', 'oxygen', 'fusionEngine', 'cabin'])
    expect(rangeOf(d)).toBeLessThan(rangeOf(rocket(['engine', 'iceFuel', 'oxygen', 'cabin'])))
    expect(kind(d, 9)).toBe('fusionStuck')
  })
})

describe('close to the Sun', () => {
  const d = rocket(['engine', 'fuel', 'oxygen', 'fuel', 'oxygen', 'cabin'])
  it('gets too hot without a shield', () => {
    expect(fly(d, { need: 2, sun: 'hot' }).kind).toBe('tooHot')
    expect(fly({ ...d, shield: true }, { need: 2, sun: 'hot' }).kind).toBe('ok')
  })
  it('falls short first, if it cannot get that far anyway', () => {
    expect(fly(d, { need: 9, sun: 'hot' }).kind).toBe('short')
  })
})

describe('far from the Sun', () => {
  const far = { need: 6, sun: 'dim' } as const
  const d = rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'ionEngine', 'cabin'])
  it('needs giant solar wings to run an ion engine', () => {
    expect(fly(d, { need: 6 }).kind).toBe('ok')
    expect(fly(d, far).kind).toBe('tooDim')
    expect(fly({ ...d, wings: true }, far).kind).toBe('ok')
  })
  it('runs an ion engine on the nuclear battery anywhere, but on solar wings only where it is not too dark', () => {
    const dark = { need: 6, sun: 'dark' } as const
    expect(fly({ ...d, wings: true }, dark).kind).toBe('tooDark')
    expect(fly({ ...d, battery: true }, dark).kind).toBe('ok')
    expect(fly({ ...d, battery: true }, far).kind).toBe('ok')
  })
  it('does not care about sunlight without an ion engine', () => {
    expect(fly(rocket(['engine', 'fuel', 'oxygen', 'cabin']), far).kind).toBe('short')
  })
})

it('splits stages at separators', () => {
  expect(stagesOf(['engine', 'separator', 'cabin'])).toEqual([['engine', 'separator'], ['cabin']])
})
