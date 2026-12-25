import { describe, expect, it } from 'vitest'
import { lacking, nextStep } from './advice'
import type { Design, PartKind, StackPart } from './rules'
import type { Tray } from './tray'

const NEED = 2.6
const tray: Tray = { engine: 2, fuel: 3, oxygen: 3, separator: 1, ionEngine: 1, booster: 2, fins: 1, cabin: 1 }
const rocket = (stack: StackPart[], extra: Partial<Design> = {}): Design => ({ stack, left: false, right: false, fins: true, ...extra })
const pair: StackPart[] = ['engine', 'fuel', 'oxygen', 'cabin']

describe('what a failed launch was lacking', () => {
  it.each<[string, Design, PartKind | null]>([
    ['nothing at all', rocket([], { fins: false }), 'engine'],
    ['a cabin, even if more is missing', rocket(['fuel']), 'cabin'],
    ['an engine', rocket(['fuel', 'oxygen', 'cabin']), 'engine'],
    ['fuel', rocket(['engine', 'oxygen', 'cabin']), 'fuel'],
    ['oxygen', rocket(['engine', 'fuel', 'cabin']), 'oxygen'],
    ['the other booster', rocket(pair, { left: true }), 'booster'],
    ['fins', rocket(pair, { fins: false }), 'fins'],
    ['an engine under the ion engine', rocket(['ionEngine', 'cabin']), 'engine'],
    ['a splitter under the ion engine', rocket(['engine', 'fuel', 'oxygen', 'ionEngine', 'cabin']), 'separator'],
    ['a better idea: it falls short', rocket(pair), null],
    ['a better idea: an engine is in the wrong place', rocket(['fuel', 'engine', 'oxygen', 'cabin']), null],
  ])('%s', (_, design, part) => expect(lacking(design, tray, { need: part === 'separator' ? 9 : NEED })).toBe(part))

  it('nothing, if there is none left to add', () => {
    expect(lacking(rocket(pair, { left: true }), { ...tray, booster: 1 }, { need: NEED })).toBeNull()
  })
})

describe('the next step', () => {
  const answer = rocket(['engine', 'fuel', 'oxygen', 'separator', 'engine', 'fuel', 'oxygen', 'cabin'])
  it('starts with the engine', () => {
    expect(nextStep(rocket([]), answer)).toEqual({ do: 'add', kind: 'engine', slot: { at: 'stack', index: 0 } })
  })
  it('fills the lowest gap', () => {
    expect(nextStep(rocket(pair), answer)).toEqual({ do: 'add', kind: 'separator', slot: { at: 'stack', index: 3 } })
  })
  it('takes off a piece that does not belong', () => {
    const d = rocket(['engine', 'ionEngine', 'fuel', 'cabin'])
    expect(nextStep(d, answer)).toEqual({ do: 'remove', kind: 'ionEngine', slot: { at: 'stack', index: 1 } })
  })
  it('sees to the sides last', () => {
    expect(nextStep({ ...answer, fins: false }, answer)).toEqual({ do: 'add', kind: 'fins', slot: { at: 'fins' } })
    expect(nextStep({ ...answer, left: true }, answer)).toEqual({ do: 'remove', kind: 'booster', slot: { at: 'left' } })
    expect(nextStep(answer, answer)).toBeNull()
  })
  it('takes boosters off before solar wings go on', () => {
    const winged = { ...answer, wings: true }
    expect(nextStep({ ...answer, left: true }, winged)).toEqual({ do: 'remove', kind: 'booster', slot: { at: 'left' } })
    expect(nextStep(answer, winged)).toEqual({ do: 'add', kind: 'solarWings', slot: { at: 'wings' } })
  })
})
