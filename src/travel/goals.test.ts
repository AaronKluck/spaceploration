import { beforeEach, describe, expect, it } from 'vitest'
import { recipe } from '../builder/advice'
import { fly, STARTING_PARTS, type Design, type PartKind } from '../builder/rules'
import { FUEL_STOP } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { freshProgress, save } from '../save/save'
import { canVisit, nextPlace, startFor } from './goals'

/** The main path. Side trips can open at any time. */
const order = (Object.keys(places) as PlaceId[]).filter((id) => !places[id].sideTrip)

function finish(...ids: PlaceId[]): void {
  save.landed.push(...ids)
  save.earned.push(...ids.map((id) => places[id].dig.reward))
}

beforeEach(() => void Object.assign(save, freshProgress()))

describe('the way through the solar system', () => {
  it('goes from the Moon to Mars, Vesta, Ceres and beyond', () => {
    expect(order.slice(0, 4)).toEqual(['moon', 'mars', 'vesta', 'ceres'])
    for (const id of order) {
      expect(nextPlace()).toBe(id)
      finish(id)
    }
    expect(nextPlace()).toBeUndefined()
  })
  it('opens each world only after the one before it', () => {
    for (const [i, id] of order.entries()) {
      expect(order.filter(canVisit)).toEqual(order.slice(0, i + 1))
      finish(id)
    }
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
    expect(startFor(places.ceres)).toBe('earth')
  })
  it('gets farther each time', () => {
    const needs = order.map((id) => places[id].need)
    expect(needs).toEqual([...needs].sort((a, b) => a - b))
  })
})

describe('Mercury is a side trip', () => {
  const { need } = places.mercury
  const boosted = (fuel: 'fuel' | 'iceFuel'): Design => ({ stack: ['engine', fuel, 'oxygen', fuel, 'oxygen', 'cabin'], left: true, right: true, fins: true })
  it('opens with ice fuel from the Moon', () => {
    expect(canVisit('mercury')).toBe(false)
    finish('moon')
    expect(canVisit('mercury')).toBe(true)
  })
  it('is never the next place, and finishing it changes nothing else', () => {
    finish('moon', 'mercury')
    expect(nextPlace()).toBe('mars')
    finish('mars', 'vesta', 'ceres')
    expect(nextPlace()).toBeUndefined()
  })
  it('can be reached with ice fuel and boosters, but not without either', () => {
    expect(fly(recipe([...STARTING_PARTS, 'iceFuel'], need), need).kind).toBe('ok')
    expect(fly(boosted('iceFuel'), need).kind).toBe('ok')
    expect(fly(boosted('fuel'), need).kind).toBe('short')
    expect(fly({ ...boosted('iceFuel'), left: false, right: false }, need).kind).toBe('short')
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
