import { beforeEach, describe, expect, it } from 'vitest'
import { fly, STARTING_PARTS } from '../builder/rules'
import { HEIGHTS } from '../builder/snapping'
import { partsIn } from '../builder/tray'
import { FUEL_STOP } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { missions } from '../content/trays'
import { freshProgress, save } from '../save/save'
import { canVisit, nextPlaces, startFor } from './goals'

const all = Object.keys(places) as PlaceId[]
const outward: PlaceId[] = ['moon', 'mars', 'vesta', 'ceres']
const ways = [
  { name: 'out', way: outward },
  { name: 'in, toward the Sun', way: ['moon', 'venus', 'mercury'] as PlaceId[] },
]

function finish(...ids: PlaceId[]): void {
  save.landed.push(...ids)
  save.earned.push(...ids.map((id) => places[id].dig.reward))
}

/** Pieces in the place's tray that he does not have yet. */
const notEarned = (id: PlaceId) => partsIn(missions[id].tray).filter((part) => ![...STARTING_PARTS, ...save.earned].includes(part))

beforeEach(() => void Object.assign(save, freshProgress()))

describe('the way through the solar system', () => {
  it('splits in two after the Moon', () => {
    expect(nextPlaces()).toEqual(['moon'])
    finish('moon')
    expect(nextPlaces()).toEqual(['mars', 'venus'])
    finish('mars')
    expect(nextPlaces()).toEqual(['vesta', 'venus'])
    finish('venus')
    expect(nextPlaces()).toEqual(['vesta', 'mercury'])
    finish('vesta', 'ceres', 'mercury')
    expect(nextPlaces()).toEqual([])
  })
  it.each(ways)('opens each world only after the one before it, on the way $name', ({ way }) => {
    for (const [i, id] of way.entries()) {
      expect(way.filter(canVisit)).toEqual(way.slice(0, i + 1))
      finish(id)
    }
  })
  it.each(ways)('only gives him pieces he has already earned, on the way $name', ({ way }) => {
    for (const id of way) {
      expect(notEarned(id)).toEqual([])
      finish(id)
    }
  })
  it('gives him a new rocket part everywhere, except for the fuel stop on Ceres', () => {
    const rewards = all.map((id) => places[id].dig.reward)
    expect(new Set(rewards).size).toBe(rewards.length)
    expect(rewards.filter((part) => !(part in HEIGHTS))).toEqual([FUEL_STOP])
  })
  it('is not done with Ceres until he has built the fuel stop', () => {
    finish('moon', 'mars', 'vesta')
    save.landed.push('ceres')
    expect(nextPlaces()).toContain('ceres')
  })
  it('leaves from Ceres for places that need the fuel stop, and from Earth for the rest', () => {
    expect(startFor({ requires: [FUEL_STOP] })).toBe('ceres')
    expect(startFor(places.ceres)).toBe('earth')
  })
  it('gets farther each time, on the way out', () => {
    const needs = outward.map((id) => places[id].need)
    expect(needs).toEqual([...needs].sort((a, b) => a - b))
  })
})

it('cannot reach Venus if red fuel takes the place of ice fuel', () => {
  const { answer } = missions.venus
  const red = { ...answer, stack: answer.stack.map((part) => (part === 'iceFuel' ? 'fuel' : part)) }
  expect(fly(red, places.venus).kind).toBe('short')
})
