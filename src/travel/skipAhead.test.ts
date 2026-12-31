import { expect, it } from 'vitest'
import type { Progress } from '../save/progress'
import { save } from '../save/save'
import { canWarpTo, hasWarp, nextJarAt } from '../galaxy/unlock'
import { canVisit, finished, nextPlaces } from './goals'
import { hasAll, piecesFound } from './pieces'
import { SKIPS } from './skipAhead'

function skipTo(name: string): Progress {
  return Object.assign(save, SKIPS.find((skip) => skip.name === name)!.make())
}

it('opens Pluto with nothing from the aliens', () => {
  const { visited, stops } = skipTo('Pluto')
  // One moon at each planet is open too, as it would be for him.
  expect(nextPlaces()).toContain('pluto')
  expect(visited).toEqual(expect.arrayContaining(['moon', 'mars', 'jupiter', 'neptune']))
  expect(visited).not.toContain('pluto')
  expect([piecesFound(), hasWarp(), stops.length]).toEqual([0, false, 0])
})

it('needs every world it has for Pluto', () => {
  const { visited } = skipTo('Pluto')
  const all = [...save.earned]
  for (const prize of all) {
    save.earned = all.filter((other) => other !== prize)
    expect([...visited, 'pluto' as const].every(canVisit), prize).toBe(false)
  }
})

it('opens Alpha Centauri with all the pieces, and no other star', () => {
  const { stops } = skipTo('Alpha Centauri')
  expect([hasAll(), hasWarp(), finished('ruins'), finished('pluto')]).toEqual([true, true, true, true])
  expect(stops).toEqual([])
  expect([canWarpTo('alphaCentauri'), canWarpTo('trappist1'), nextJarAt()]).toEqual([true, false, 'alphaCentauri'])
})

it('opens Sagittarius A* after every other star', () => {
  const { stops, stars } = skipTo('Sagittarius A*')
  expect(stops).toHaveLength(6)
  expect(nextJarAt()).toBe('sagittariusA')
  expect(stars).toEqual({})
})
