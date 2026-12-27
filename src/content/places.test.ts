import { expect, it } from 'vitest'
import { jumpsFromEarth, places, type PlaceId } from './places'

it('counts the worlds he has to visit first', () => {
  const jumps: Partial<Record<PlaceId, number>> = { moon: 1, mars: 2, venus: 2, vesta: 3, mercury: 3, ceres: 4, jupiter: 5, europa: 6, io: 6, ganymede: 6, callisto: 6, saturn: 6, titan: 7, enceladus: 7, mimas: 7, iapetus: 7, hyperion: 7, uranus: 7, miranda: 8, ariel: 8, umbriel: 8, titania: 8, oberon: 8, neptune: 8, triton: 9, pluto: 9, ruins: 10 }
  expect(Object.fromEntries(Object.keys(places).map((id) => [id, jumpsFromEarth(id as PlaceId)]))).toEqual(jumps)
})
