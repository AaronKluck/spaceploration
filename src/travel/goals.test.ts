import { beforeEach, describe, expect, it } from 'vitest'
import { STARTING_PARTS } from '../builder/rules'
import { partsIn } from '../builder/tray'
import { FUEL_STOP, SLINGSHOT, type Sight } from '../content/place'
import { hasGround, isMoon, places, type PlaceId, type RocketGoal } from '../content/places'
import { missions } from '../content/trays'
import { freshProgress, save } from '../save/save'
import { canVisit, moonsOf, nextPlace, startFor } from './goals'

/** The main path. Side trips can open at any time. */
const order = (Object.keys(places) as PlaceId[]).filter((id) => !(places[id] as Sight).sideTrip)

function finish(...ids: PlaceId[]): void {
  save.visited.push(...ids)
  for (const place of ids.map((id) => places[id]).filter(hasGround)) {
    save.landed.push(place.id)
    save.earned.push(place.dig.reward)
  }
}

beforeEach(() => void Object.assign(save, freshProgress()))

describe('the way through the solar system', () => {
  it('goes from the Moon to Mars, Vesta, Ceres, Jupiter and beyond', () => {
    expect(order.slice(0, 6)).toEqual(['moon', 'mars', 'vesta', 'ceres', 'jupiter', 'europa'])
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
    const notEarned = (id: RocketGoal) => partsIn(missions[id].tray).filter((part) => ![...STARTING_PARTS, ...save.earned].includes(part))
    for (const id of order) {
      if (!isMoon(id)) expect(notEarned(id)).toEqual([])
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
    expect(startFor(places.jupiter)).toBe('ceres')
    expect(startFor(places.ceres)).toBe('earth')
  })
  it('swings around Jupiter to places that need the slingshot, which he learns on Europa', () => {
    finish('europa')
    expect(save.earned).toEqual([SLINGSHOT])
    expect(startFor({ requires: SLINGSHOT })).toBe('jupiter')
  })
  it('hops from Jupiter to its moons, but only after he has been to Jupiter', () => {
    const moons = moonsOf('jupiter')
    expect(moons).toEqual(['europa', 'io', 'ganymede', 'callisto'])
    expect(moons.map((id) => startFor(places[id]))).toEqual(moons.map(() => 'jupiter'))
    finish('moon', 'mars', 'vesta', 'ceres')
    expect(moons.filter(canVisit)).toEqual([])
    save.visited.push('jupiter')
    expect(moons.filter(canVisit)).toEqual(moons)
    expect(nextPlace()).toBe('europa')
  })
  it('gets farther each time', () => {
    const needs = order.map((id) => places[id].need)
    expect(needs).toEqual([...needs].sort((a, b) => a - b))
  })
})
