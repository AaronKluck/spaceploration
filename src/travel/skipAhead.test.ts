import { expect, it } from 'vitest'
import type { Progress } from '../save/progress'
import { save } from '../save/save'
import { canWarpTo, hasWarp, nextJarAt } from '../galaxy/unlock'
import { finished, nextPlaces } from './goals'
import { hasAll, piecesFound } from './pieces'
import { SKIPS } from './skipAhead'

function skipTo(name: string): Progress {
  return Object.assign(save, SKIPS.find((skip) => skip.name === name)!.make())
}

it('opens Pluto, and points to nothing else', () => {
  const { visited, stops } = skipTo('Pluto')
  expect(nextPlaces()).toEqual(['pluto'])
  expect(visited).toEqual(expect.arrayContaining(['moon', 'mars', 'jupiter', 'neptune']))
  expect(visited).not.toContain('pluto')
  expect([piecesFound(), hasWarp(), stops.length]).toEqual([4, false, 0])
})

it('needs every world it has for Pluto', () => {
  const { visited } = skipTo('Pluto')
  const all = [...save.earned]
  for (const prize of all) {
    save.earned = all.filter((other) => other !== prize)
    expect(nextPlaces(), prize).not.toEqual(['pluto'])
  }
  expect(visited).toHaveLength(14)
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
