import { beforeEach, describe, expect, it } from 'vitest'
import { recipe } from '../builder/advice'
import { fly, STARTING_PARTS, type Design, type PartKind } from '../builder/rules'
import { FUEL_STOP } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { freshProgress, save } from '../save/save'
import { canVisit, nextPlace, startFor } from './goals'

const order = Object.keys(places) as PlaceId[]

function finish(...ids: PlaceId[]): void {
  save.landed.push(...ids)
  save.earned.push(...ids.map((id) => places[id].dig.reward))
}

beforeEach(() => void Object.assign(save, freshProgress()))

describe('the way through the solar system', () => {
  it('goes from the Moon to Mars, Vesta and Ceres', () => {
    for (const id of ['moon', 'mars', 'vesta', 'ceres'] as const) {
      expect(nextPlace()).toBe(id)
      finish(id)
    }
    expect(nextPlace()).toBeUndefined()
  })
  it('opens both asteroid belt worlds after Mars, and not before', () => {
    finish('moon')
    expect([canVisit('vesta'), canVisit('ceres')]).toEqual([false, false])
    finish('mars')
    expect([canVisit('vesta'), canVisit('ceres')]).toEqual([true, true])
  })
  it('saves the ion engine as earned on Vesta', () => {
    finish('vesta')
    expect(save.earned).toEqual(['ionEngine'])
  })
  it('is not done with Ceres until he has built the fuel stop', () => {
    finish('moon', 'mars', 'vesta')
    save.landed.push('ceres')
    expect(nextPlace()).toBe('ceres')
  })
  it('leaves from Ceres for places that need the fuel stop, and from Earth for the rest', () => {
    expect(startFor({ requires: FUEL_STOP })).toBe('ceres')
    expect(order.map((id) => startFor(places[id]))).toEqual(order.map(() => 'earth'))
  })
  it('gets farther each time', () => {
    const needs = order.map((id) => places[id].need)
    expect(needs).toEqual([...needs].sort((a, b) => a - b))
  })
})

describe('Vesta and Ceres can be reached after Mars', () => {
  const unlocked: PartKind[] = [...STARTING_PARTS, 'iceFuel', 'marsFuel']
  const boosted = (stack: Design['stack']): Design => ({ stack, left: true, right: true, fins: true })
  const twoStages = boosted(['engine', 'iceFuel', 'oxygen', 'separator', 'engine', 'iceFuel', 'oxygen', 'cabin'])
  const oneStage = boosted(['engine', 'iceFuel', 'oxygen', 'iceFuel', 'oxygen', 'cabin'])

  describe.each(['vesta', 'ceres'] as const)('%s', (id) => {
    const { need } = places[id]
    it('with the "Help me" rocket', () => expect(fly(recipe(unlocked, need), need).kind).toBe('ok'))
    it('with boosters', () => expect(fly(oneStage, need).kind).toBe('ok'))
    it('with boosters and two stages', () => expect(fly(twoStages, need).kind).toBe('ok'))
    it('but not without boosters', () => {
      expect(fly({ ...twoStages, left: false, right: false }, need).kind).toBe('short')
    })
  })
})
