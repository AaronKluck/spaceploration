/** Where he can go, and where to go next. No 3D in here, so it can be tested on its own. */
import { places, type PlaceId } from '../content/places'
import { save } from '../save/save'

export const isPlace = (id: string): id is PlaceId => id in places

export function canVisit(id: PlaceId): boolean {
  const needs = places[id].requires
  return !needs || save.earned.includes(needs)
}

/** The first open place where he has not both landed and earned the reward. */
export const nextPlace = (): PlaceId | undefined =>
  (Object.keys(places) as PlaceId[]).find((id) => canVisit(id) && !finished(id))

const finished = (id: PlaceId): boolean => save.landed.includes(id) && save.earned.includes(places[id].dig.reward)
