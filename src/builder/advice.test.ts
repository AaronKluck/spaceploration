import { describe, expect, it } from 'vitest'
import { places } from '../content/places'
import { lacking, recipe } from './advice'
import { fly, STARTING_PARTS, type Design, type PartKind, type StackPart } from './rules'
import { addPart } from './snapping'

const NEED = { moon: places.moon.need, mars: places.mars.need }
const withIce: PartKind[] = [...STARTING_PARTS, 'iceFuel']
const FAR = 8
const withIon: PartKind[] = [...withIce, 'ionEngine']
const rocket = (stack: StackPart[], extra: Partial<Design> = {}): Design => ({ stack, left: false, right: false, fins: true, ...extra })

describe('what a failed launch was lacking', () => {
  const pair: StackPart[] = ['engine', 'fuel', 'oxygen', 'cabin']
  it.each<[string, Design, PartKind | null]>([
    ['nothing at all', rocket([], { fins: false }), 'engine'],
    ['a cabin, even if more is missing', rocket(['fuel']), 'cabin'],
    ['an engine', rocket(['fuel', 'oxygen', 'cabin']), 'engine'],
    ['fuel', rocket(['engine', 'oxygen', 'cabin']), 'fuel'],
    ['oxygen', rocket(['engine', 'fuel', 'cabin']), 'oxygen'],
    ['the other booster', rocket(pair, { left: true }), 'booster'],
    ['fins', rocket(pair, { fins: false }), 'fins'],
    ['more push', rocket(pair), 'booster'],
    ['a partner for its extra fuel', rocket(['engine', 'fuel', 'oxygen', 'fuel', 'cabin']), 'oxygen'],
    ['nothing: an engine is in the wrong place', rocket(['fuel', 'engine', 'oxygen', 'cabin']), null],
    ['nothing: it works', rocket(['engine', 'fuel', 'oxygen', 'fuel', 'oxygen', 'cabin']), null],
  ])('%s', (_, design, part) => expect(lacking(design, STARTING_PARTS, NEED.moon)).toBe(part))
})

it('following the advice leads from an empty pad to a working rocket', () => {
  for (const [need, unlocked] of [
    [NEED.moon, STARTING_PARTS],
    [NEED.mars, withIce],
    [FAR, withIon],
  ] as const) {
    let d = rocket([], { fins: false })
    for (let i = 0; i < 16 && fly(d, need).kind !== 'ok'; i++) {
      const part = lacking(d, unlocked, need)
      expect(part, `stuck at ${JSON.stringify(d)}`).not.toBeNull()
      d = addPart(d, part!)!
    }
    expect(fly(d, need).kind).toBe('ok')
  }
})

it('following the advice rescues an ion engine on the pad', () => {
  let d = rocket(['ionEngine', 'cabin'])
  const added: (PartKind | null)[] = []
  while (added.length < 8 && fly(d, FAR).kind !== 'ok') {
    const part = lacking(d, withIon, FAR)
    added.push(part)
    if (part) d = addPart(d, part)!
  }
  expect(added.slice(0, 4)).toEqual(['engine', 'iceFuel', 'oxygen', 'separator'])
  expect(fly(d, FAR).kind).toBe('ok')
})

it('shows how to use the ion engine if he is trying it, or if nothing else gets there', () => {
  const trying = rocket(['ionEngine', 'cabin'])
  for (const d of [recipe(withIon, NEED.moon, trying), recipe(withIon, FAR)]) {
    expect(d.stack.slice(-3)).toEqual(['separator', 'ionEngine', 'cabin'])
    expect(fly(d, NEED.moon).kind).toBe('ok')
  }
  expect(fly(recipe(withIon, FAR), FAR).kind).toBe('ok')
  expect(recipe(withIon, NEED.mars).stack).not.toContain('ionEngine')
})

it('"Help me" ends up with its recipe, tapping on one piece at a time', () => {
  const wanted = recipe(withIon, FAR)
  const built = wanted.stack.reduce((d, part) => addPart(d, part)!, rocket([]))
  expect(built.stack).toEqual(wanted.stack)
})

it('recipes work', () => {
  expect(fly(recipe(STARTING_PARTS, NEED.moon), NEED.moon).kind).toBe('ok')
  expect(fly(recipe(withIce, NEED.mars), NEED.mars).kind).toBe('ok')
})
