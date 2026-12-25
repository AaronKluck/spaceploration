/** Where he can go, and where to go next. No 3D in here, so it can be tested on its own. */
import { FUEL_STOP, SLINGSHOT, type Sight } from '../content/place'
import { hasGround, places, type PlaceId } from '../content/places'
import { save } from '../save/save'

export const isPlace = (id: string): id is PlaceId => id in places

export function canVisit(id: PlaceId): boolean {
  const { requires, moonOf }: Sight = places[id]
  return (!requires || save.earned.includes(requires)) && (!moonOf || save.visited.includes(moonOf))
}

/** Rockets to far places fill up on Ceres first, or swing around Jupiter. A trip to a moon starts at its planet. */
export function startFor({ requires, moonOf }: Pick<Sight, 'requires' | 'moonOf'>): 'earth' | PlaceId {
  if (moonOf) return moonOf
  if (requires === FUEL_STOP) return 'ceres'
  return requires === SLINGSHOT ? 'jupiter' : 'earth'
}

const ids = Object.keys(places) as PlaceId[]

/** The moons he can visit from a planet. */
export const moonsOf = (planet: PlaceId): PlaceId[] => ids.filter((id) => (places[id] as Sight).moonOf === planet)

/** The first open place on the main path that he has not finished. */
export const nextPlace = (): PlaceId | undefined =>
  ids.find((id) => !(places[id] as Sight).sideTrip && canVisit(id) && !finished(id))

/** He has landed there and earned the reward. Where there is no ground, going there is enough. He can still go back. */
export function finished(id: PlaceId): boolean {
  const place: Sight = places[id]
  if (!hasGround(place)) return save.visited.includes(id)
  return save.landed.includes(id) && save.earned.includes(place.dig.reward)
}
