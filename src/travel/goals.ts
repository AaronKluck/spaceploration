/** Where he can go, and where to go next. No 3D in here, so it can be tested on its own. */
import { FUEL_STOP, type Place } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { save } from '../save/save'

export const isPlace = (id: string): id is PlaceId => id in places

export function canVisit(id: PlaceId): boolean {
  return (places[id].requires ?? []).every((part) => save.earned.includes(part))
}

/** Rockets to the farthest places fill up on Ceres first, and leave from there. */
export const startFor = ({ requires }: Pick<Place, 'requires'>): 'earth' | 'ceres' => (requires?.includes(FUEL_STOP) ? 'ceres' : 'earth')

/** The open places where he has not both landed and earned the reward. The way splits in two after the Moon. */
export const nextPlaces = (): PlaceId[] =>
  (Object.keys(places) as PlaceId[]).filter((id) => !places[id].sideTrip && canVisit(id) && !finished(id))

/** He has landed there and earned the reward. He can still go back and play again. */
export const finished = (id: PlaceId): boolean => save.landed.includes(id) && save.earned.includes(places[id].dig.reward)
