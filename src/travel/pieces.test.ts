import { beforeEach, describe, expect, it } from 'vitest'
import { PIECE_LINES } from '../content/lines'
import { BIG_DISH, WARP_DRIVE } from '../content/place'
import { places, type PlaceId, type Sight } from '../content/places'
import { seeksStars } from '../galaxy/unlock'
import { freshProgress } from '../save/progress'
import { save } from '../save/save'
import { CROSSING_FOUND, ENOUGH, hasEnough, hasPiece, hearsRuins, LINES, MOONS, piecesFound, piecesWanted, seeksCrossing } from './pieces'
import { CROSSING, isCrossing, planetAt, pointAt, SLOTS, STONE } from './starMapPlan'

const win = (...ids: PlaceId[]) => save.earned.push(...ids.map((id) => (places[id] as Sight).puzzle!.reward))

beforeEach(() => void Object.assign(save, freshProgress()))

describe('the pieces', () => {
  it('hides one on each of 15 moons, all of them with a puzzle to win it', () => {
    expect(MOONS).toHaveLength(15)
    expect(MOONS.filter((id) => !(places[id] as Sight).puzzle)).toEqual([])
    expect(new Set(MOONS.map((id) => (places[id] as Sight).puzzle!.reward)).size).toBe(15)
  })
  it('has a line for every moon', () => {
    expect(MOONS.filter((id) => !PIECE_LINES[id])).toEqual([])
  })
  it('counts moons he finished before there were pieces', () => {
    win('europa', 'ariel')
    expect([hasPiece('europa'), hasPiece('ariel'), hasPiece('io')]).toEqual([true, true, false])
    expect(piecesFound()).toBe(2)
  })
  it('does not count anything he won on a planet', () => {
    win('jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'ceres')
    expect(piecesFound()).toBe(0)
  })
  it('is enough with any 12, and then asks for the rest', () => {
    win(...MOONS.slice(-ENOUGH + 1))
    expect([hasEnough(), piecesWanted()]).toEqual([false, 12])
    win(MOONS[0])
    expect([hasEnough(), piecesWanted()]).toEqual([true, 15])
  })
  it('looks for where the lines cross once he has enough, until he finds it', () => {
    expect(seeksCrossing()).toBe(false)
    win(...MOONS)
    expect(seeksCrossing()).toBe(true)
    save.told.push(CROSSING_FOUND)
    expect(seeksCrossing()).toBe(false)
  })
  it('points him to the stars from when he can warp until he has been to one', () => {
    expect(seeksStars()).toBe(false)
    save.earned.push(WARP_DRIVE)
    expect(seeksStars()).toBe(true)
    save.stops.push('alphaCentauri')
    expect(seeksStars()).toBe(false)
  })

  it('does not send him back to the star map once he can warp', () => {
    win(...MOONS)
    save.earned.push(WARP_DRIVE)
    expect(seeksCrossing()).toBe(false)
  })
  it('hears the ruins only with the dish, and after he finds where the lines cross', () => {
    win(...MOONS)
    save.earned.push(BIG_DISH)
    expect(hearsRuins()).toBe(false)
    save.told.push(CROSSING_FOUND)
    expect(hearsRuins()).toBe(true)
    save.earned.splice(save.earned.indexOf(BIG_DISH), 1)
    expect(hearsRuins()).toBe(false)
  })
})

describe('the star map', () => {
  it('has a place for every piece, on its own planet’s line', () => {
    expect(SLOTS.map(({ moon }) => moon).sort()).toEqual([...MOONS].sort())
    expect(SLOTS.filter(({ moon, planet }) => (places[moon] as Sight).moonOf !== planet)).toEqual([])
  })
  it('keeps every piece on the stone, long enough to tap, and off the crossing', () => {
    for (const { angle, from, to } of SLOTS) {
      const end = pointAt(angle, to)
      expect(Math.hypot(end.x, end.y)).toBeLessThan(STONE)
      expect(to - from).toBeGreaterThan(0.7)
      expect(isCrossing(pointAt(angle, from))).toBe(false)
    }
  })
  it('puts every planet outside the stone, where its line ends', () => {
    for (const id of LINES) {
      const { x, y } = planetAt(id)
      const angle = Math.atan2(y - CROSSING.y, x - CROSSING.x)
      expect(Math.hypot(x, y)).toBeGreaterThan(STONE + 0.5)
      expect(SLOTS.filter((s) => s.planet === id).every((s) => Math.abs(Math.sin(s.angle - angle)) < 1e-9)).toBe(true)
    }
  })
  it('does not count a tap in the middle of the stone, or on the edge, as the crossing', () => {
    expect([CROSSING, { x: 0, y: 0 }, { x: -3, y: 2 }].map(isCrossing)).toEqual([true, false, false])
  })
})
