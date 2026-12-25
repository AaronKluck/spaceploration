import { beforeEach, describe, expect, it } from 'vitest'
import { partsIn } from '../builder/tray'
import { fly, STARTING_PARTS } from '../builder/rules'
import { FUEL_STOP } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { missions } from '../content/trays'
import { freshProgress, save } from '../save/save'
import { canVisit, nextPlace, sideTrip, startFor } from './goals'

/** The main path. Side trips can open at any time. */
const order = (Object.keys(places) as PlaceId[]).filter((id) => !places[id].sideTrip)

function finish(...ids: PlaceId[]): void {
  save.landed.push(...ids)
  save.earned.push(...ids.map((id) => places[id].dig.reward))
}

/** Pieces in the place's tray that he does not have yet. */
const notEarned = (id: PlaceId) => partsIn(missions[id].tray).filter((part) => ![...STARTING_PARTS, ...save.earned].includes(part))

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
      expect(notEarned(id)).toEqual([])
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

describe('the side trip to Venus', () => {
  it('opens after the Moon, and is mentioned until he goes there. Then it is Mercury’s turn', () => {
    expect([canVisit('venus'), sideTrip()]).toEqual([false, undefined])
    finish('moon')
    expect([canVisit('venus'), sideTrip()]).toEqual([true, 'venus'])
    save.visited.push('venus')
    expect(sideTrip()).toBe('mercury')
    save.visited.push('mercury')
    expect(sideTrip()).toBeUndefined()
  })
  it('never gets in the way', () => {
    finish('moon')
    expect(nextPlace()).toBe('mars')
    finish('venus')
    expect(nextPlace()).toBe('mars')
  })
  it('only gives him pieces he has earned on the Moon', () => {
    finish('moon')
    expect(notEarned('venus')).toEqual([])
  })
  it('cannot be reached if red fuel takes the place of ice fuel', () => {
    const { answer } = missions.venus
    const red = { ...answer, stack: answer.stack.map((part) => (part === 'iceFuel' ? 'fuel' : part)) }
    expect(fly(red, places.venus.need).kind).toBe('short')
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
