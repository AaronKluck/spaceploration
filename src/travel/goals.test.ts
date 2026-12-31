import { beforeEach, describe, expect, it } from 'vitest'
import { fly, STARTING_PARTS } from '../builder/rules'
import { HEIGHTS } from '../builder/snapping'
import { partsIn } from '../builder/tray'
import { BACK_LINES, CLOSE_LINES } from '../content/lines'
import { FUEL_STOP, SLINGSHOT } from '../content/place'
import { membersOf, places, type PlaceId, type RocketGoal, type Sight } from '../content/places'
import { missions } from '../content/trays'
import { freshProgress } from '../save/progress'
import { save } from '../save/save'
import { beforeRocket, canVisit, finished, flownTo, isOnRealMap, mapAfter, missing, nextPlaces, startFor } from './goals'
import { CROSSING_FOUND, MOONS } from './pieces'

const outward: RocketGoal[] = ['moon', 'mars', 'vesta', 'ceres']
const inward: RocketGoal[] = ['moon', 'venus', 'mercury']
const ways = [
  { name: 'out', way: outward },
  { name: 'in, toward the Sun', way: inward },
]

function finish(...ids: PlaceId[]): void {
  save.visited.push(...ids)
  for (const place of ids.map((id): Sight => places[id])) {
    if (place.puzzle) save.earned.push(place.puzzle.reward)
  }
}

/** Pieces in the place's tray that he does not have yet. */
const notEarned = (id: RocketGoal) => partsIn(missions[id].tray).filter((part) => ![...STARTING_PARTS, ...save.earned].includes(part))

beforeEach(() => void Object.assign(save, freshProgress()))

describe('the way through the solar system', () => {
  it('splits in two after the Moon, and comes together at Jupiter', () => {
    expect(nextPlaces()).toEqual(['moon'])
    finish('moon')
    expect(nextPlaces()).toEqual(['mars', 'venus'])
    finish('mars')
    expect(nextPlaces()).toEqual(['vesta', 'venus'])
    finish('venus')
    expect(nextPlaces()).toEqual(['vesta', 'mercury'])
    finish('vesta', 'ceres', 'mercury')
    expect(nextPlaces()).toEqual(['jupiter'])
    finish('jupiter')
    expect(nextPlaces()).toEqual(['europa', 'saturn'])
    finish('europa', 'saturn')
    expect(nextPlaces()).toEqual(['titan', 'uranus'])
    finish('titan', 'uranus')
    expect(nextPlaces()).toEqual(['miranda', 'neptune'])
    finish('miranda', 'neptune')
    expect(nextPlaces()).toEqual(['triton', 'pluto'])
    finish('triton', 'pluto')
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
  it('needs both the fuel stop and the solar wings for Jupiter, in either order', () => {
    expect(missing('jupiter')).toEqual([FUEL_STOP, 'solarWings'])
    finish(...outward)
    expect(missing('jupiter')).toEqual(['solarWings'])
    expect(canVisit('jupiter')).toBe(false)
    finish(...inward)
    expect(canVisit('jupiter')).toBe(true)
    expect(notEarned('jupiter')).toEqual([])
  })
  it('gives him something new everywhere, and a new rocket part before Jupiter, except for the fuel stop on Ceres', () => {
    const rewards = Object.values<Sight>(places).flatMap(({ puzzle }) => puzzle?.reward ?? [])
    expect(new Set(rewards).size).toBe(rewards.length)
    finish(...outward, ...inward)
    expect(save.earned.filter((part) => !(part in HEIGHTS))).toEqual([FUEL_STOP])
  })
  it('is not done with Ceres until he has built the fuel stop', () => {
    finish('moon', 'mars', 'vesta')
    save.visited.push('ceres')
    expect(nextPlaces()).toContain('ceres')
  })
  it('leaves from Ceres for places that need the fuel stop, and from Earth for the rest', () => {
    expect(startFor({ requires: [FUEL_STOP] })).toBe('ceres')
    expect(startFor(places.jupiter)).toBe('ceres')
    expect(startFor(places.ceres)).toBe('earth')
  })
  it('swings around Jupiter to places that need the slingshot, which he learns at Jupiter', () => {
    finish('jupiter')
    expect(save.earned).toEqual([SLINGSHOT])
    expect(startFor({ requires: [SLINGSHOT] })).toBe('jupiter')
  })
  it('keeps the slingshot in a game saved when Europa gave it, and offers the new prize there', () => {
    finish(...outward, ...inward)
    save.visited.push('jupiter', 'europa')
    save.earned.push(SLINGSHOT)
    expect(finished('jupiter')).toBe(true)
    expect(nextPlaces()).toEqual(['europa', 'saturn'])
    finish('europa')
    expect(nextPlaces()).toEqual(['saturn'])
  })
  it('still sends him to the slingshot if he goes to the moons first', () => {
    finish(...outward, ...inward)
    save.visited.push('jupiter')
    expect(nextPlaces()).toEqual(['jupiter', 'europa'])
    finish('europa')
    expect(nextPlaces()).toEqual(['jupiter'])
    expect(mapAfter('europa')).toBe('jupiter')
    // The map tells him the way back, from far away and up close.
    expect(BACK_LINES.jupiter?.text).toContain('Tap Jupiter')
    expect(CLOSE_LINES.jupiter?.text).toContain('Tap Jupiter')
  })
  it('swings around Jupiter to Pluto, with only pieces he has already earned', () => {
    finish(...outward, ...inward)
    finish('jupiter', 'saturn', 'uranus')
    expect(canVisit('pluto')).toBe(false)
    finish('neptune')
    expect(canVisit('pluto')).toBe(true)
    expect(startFor(places.pluto)).toBe('jupiter')
    expect(notEarned('pluto')).toEqual([])
  })
  it('opens the ruins only when he can hear them, and never says before that something is missing there', () => {
    const planets = Object.keys(places).filter((id) => id !== 'ruins' && !MOONS.includes(id as PlaceId)) as PlaceId[]
    finish(...planets, ...MOONS.slice(0, 12))
    expect(missing('ruins')).toEqual([])
    expect(canVisit('ruins')).toBe(false)
    expect(nextPlaces()).not.toContain('ruins')
    save.told.push(CROSSING_FOUND)
    expect(canVisit('ruins')).toBe(true)
    expect(nextPlaces()).toContain('ruins')
    expect(notEarned('ruins')).toEqual([])
    expect(startFor(places.ruins)).toBe('jupiter')
  })
  it('lets him fly again to worlds he has flown to, but not to moons', () => {
    expect([flownTo('moon'), flownTo('belt')]).toEqual([[], []])
    save.visited.push('moon', 'vesta', 'jupiter', 'europa')
    expect([flownTo('moon'), flownTo('belt'), flownTo('jupiter')]).toEqual([['moon'], ['vesta'], ['jupiter']])
    save.visited.push('ceres')
    expect(flownTo('belt')).toEqual(['vesta', 'ceres'])
  })
  it('goes back to where he asked for a rocket', () => {
    expect(beforeRocket('moon')).toEqual({ name: 'map', around: undefined })
    expect(beforeRocket('jupiter')).toEqual({ name: 'map', around: undefined })
    expect(beforeRocket('vesta')).toEqual({ name: 'map', around: 'belt' })
    save.visited.push('moon', 'jupiter', 'vesta')
    expect(beforeRocket('moon')).toEqual({ name: 'place', id: 'moon' })
    expect(beforeRocket('jupiter')).toEqual({ name: 'map', around: 'jupiter' })
    expect(beforeRocket('vesta')).toEqual({ name: 'map', around: 'belt' })
  })
  it('hops from Jupiter to its moons, but only after he has been to Jupiter', () => {
    const moons = membersOf('jupiter')
    expect(moons).toEqual(['europa', 'io', 'ganymede', 'callisto'])
    expect(moons.map((id) => startFor(places[id]))).toEqual(moons.map(() => 'jupiter'))
    finish(...outward, ...inward)
    expect(moons.filter(canVisit)).toEqual([])
    finish('jupiter')
    expect(moons.filter(canVisit)).toEqual(moons)
  })
  it('needs the slingshot for Saturn, and gives him only pieces he has', () => {
    finish(...outward, ...inward)
    expect([missing('saturn'), canVisit('saturn')]).toEqual([[SLINGSHOT], false])
    finish('jupiter')
    expect(canVisit('saturn')).toBe(true)
    expect(notEarned('saturn')).toEqual([])
    expect(startFor(places.saturn)).toBe('jupiter')
  })
  it('hops from Saturn to its moons, and tells him the way back if there is still a prize to win', () => {
    const moons = membersOf('saturn')
    expect(moons).toEqual(['titan', 'enceladus', 'mimas', 'iapetus', 'hyperion'])
    finish(...outward, ...inward, 'jupiter')
    expect(moons.filter(canVisit)).toEqual([])
    save.visited.push('saturn')
    expect(moons.filter(canVisit)).toEqual(moons)
    expect(nextPlaces()).toEqual(['europa', 'saturn', 'titan'])
    expect(BACK_LINES.saturn?.text).toContain('Tap Saturn')
    expect(CLOSE_LINES.saturn?.text).toContain('Tap Saturn')
  })
  it('hops from Uranus to its five big moons, and only sends him to Miranda', () => {
    const moons = membersOf('uranus')
    expect(moons).toEqual(['miranda', 'ariel', 'umbriel', 'titania', 'oberon'])
    finish(...outward, ...inward, 'jupiter', 'europa', 'saturn', 'titan')
    expect(moons.filter(canVisit)).toEqual([])
    expect(startFor(places.uranus)).toBe('jupiter')
    expect(notEarned('uranus')).toEqual([])
    save.visited.push('uranus')
    expect(moons.filter(canVisit)).toEqual(moons)
    expect(moons.map((id) => startFor(places[id]))).toEqual(moons.map(() => 'uranus'))
    expect(nextPlaces()).toEqual(['uranus', 'miranda'])
    finish('uranus')
    expect(nextPlaces()).toEqual(['miranda', 'neptune'])
    // The map tells him the way back to the wheel, from far away and up close.
    expect(BACK_LINES.uranus?.text).toContain('Tap Uranus')
    expect(CLOSE_LINES.uranus?.text).toContain('Tap Uranus')
  })
  it('hops from Neptune to Triton, and tells him the way back if there is still a prize to win', () => {
    expect(membersOf('neptune')).toEqual(['triton'])
    finish(...outward, ...inward)
    expect(canVisit('neptune')).toBe(false)
    finish('jupiter', 'europa', 'saturn', 'titan', 'uranus', 'miranda')
    expect([canVisit('neptune'), canVisit('triton')]).toEqual([true, false])
    expect(startFor(places.neptune)).toBe('jupiter')
    expect(notEarned('neptune')).toEqual([])
    save.visited.push('neptune')
    expect(canVisit('triton')).toBe(true)
    expect(startFor(places.triton)).toBe('neptune')
    expect(nextPlaces()).toEqual(['neptune', 'triton'])
    expect(BACK_LINES.neptune?.text).toContain('Tap Neptune')
    expect(CLOSE_LINES.neptune?.text).toContain('Tap Neptune')
  })
  it('shows the asteroid belt up close as long as there is something new in it', () => {
    expect(membersOf('belt')).toEqual(['vesta', 'ceres'])
    finish('moon', 'mars', 'vesta')
    expect(mapAfter('vesta')).toBe('belt')
    finish('ceres')
    expect([mapAfter('ceres'), mapAfter('mars'), mapAfter('europa')]).toEqual([undefined, undefined, 'jupiter'])
  })
  it('gets farther each time, on the way out', () => {
    const needs = [...outward, 'jupiter' as const, 'saturn' as const, 'uranus' as const, 'neptune' as const, 'pluto' as const, 'ruins' as const].map((id) => places[id].need)
    expect(needs).toEqual([...needs].sort((a, b) => a - b))
  })
})

it('shows our Moon and the real planets on the real map, but no moons of other planets, and nothing made up', () => {
  const shown = (Object.keys(places) as PlaceId[]).filter(isOnRealMap)
  expect(shown).toEqual(['moon', 'mars', 'vesta', 'ceres', 'venus', 'mercury', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'])
})

it('cannot reach Venus if red fuel takes the place of ice fuel', () => {
  const { answer } = missions.venus
  const red = { ...answer, stack: answer.stack.map((part) => (part === 'iceFuel' ? 'fuel' : part)) }
  expect(fly(red, places.venus).kind).toBe('short')
})
