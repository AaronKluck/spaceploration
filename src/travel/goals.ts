/** Where he can go, and where to go next. No 3D in here, so it can be tested on its own. */
import { FUEL_STOP, type Place } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { save } from '../save/save'

export const isPlace = (id: string): id is PlaceId => id in places

export function canVisit(id: PlaceId): boolean {
  const needs = places[id].requires
  return !needs || save.earned.includes(needs)
}

/** Rockets to the farthest places fill up on Ceres first, and leave from there. */
export const startFor = ({ requires }: Pick<Place, 'requires'>): 'earth' | 'ceres' => (requires === FUEL_STOP ? 'ceres' : 'earth')

/** The first open place on the main path where he has not both landed and earned the reward. */
export const nextPlace = (): PlaceId | undefined =>
  (Object.keys(places) as PlaceId[]).find((id) => !places[id].sideTrip && canVisit(id) && !finished(id))

/** A side trip that is open and still new to him. */
export const sideTrip = (): PlaceId | undefined =>
  (Object.keys(places) as PlaceId[]).find((id) => places[id].sideTrip && canVisit(id) && !save.visited.includes(id))

/** He has landed there and earned the reward. He can still go back and play again. */
export const finished = (id: PlaceId): boolean => save.landed.includes(id) && save.earned.includes(places[id].dig.reward)
