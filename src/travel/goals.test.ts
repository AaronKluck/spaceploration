import { beforeEach, describe, expect, it } from 'vitest'
import { partsIn } from '../builder/tray'
import { STARTING_PARTS } from '../builder/rules'
import { FUEL_STOP } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { missions } from '../content/trays'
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
  it('only gives him pieces he has already earned', () => {
    for (const id of order) {
      const has = [...STARTING_PARTS, ...save.earned]
      expect(partsIn(missions[id].tray).filter((part) => !has.includes(part))).toEqual([])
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
  it('opens with ice fuel from the Moon', () => {
    expect(canVisit('mercury')).toBe(false)
    finish('moon')
    expect(canVisit('mercury')).toBe(true)
  })
  it('only gives him pieces he has after the Moon', () => {
    const has = [...STARTING_PARTS, places.moon.dig.reward]
    expect(partsIn(missions.mercury.tray).filter((part) => !has.includes(part))).toEqual([])
  })
  it('is never the next place, and finishing it changes nothing else', () => {
    finish('moon', 'mercury')
    expect(nextPlace()).toBe('mars')
    finish('mars', 'vesta', 'ceres')
    expect(nextPlace()).toBeUndefined()
  })
})
