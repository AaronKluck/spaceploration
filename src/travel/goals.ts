/** Where he can go, and where to go next. No 3D in here, so it can be tested on its own. */
import type { PartKind } from '../builder/rules'
import { FUEL_STOP, SLINGSHOT, type Sight } from '../content/place'
import { clusterOf, hasGround, places, type Cluster, type PlaceId } from '../content/places'
import { save } from '../save/save'

export const isPlace = (id: string): id is PlaceId => id in places

export function canVisit(id: PlaceId): boolean {
  const { moonOf }: Sight = places[id]
  return !missing(id).length && (!moonOf || save.visited.includes(moonOf))
}

/** What he must still earn before he can go there. */
export const missing = (id: PlaceId): PartKind[] => ((places[id] as Sight).requires ?? []).filter((part) => !save.earned.includes(part))

/** Rockets to far places fill up on Ceres first, or swing around Jupiter. A trip to a moon starts at its planet. */
export function startFor({ requires = [], moonOf }: Pick<Sight, 'requires' | 'moonOf'>): 'earth' | PlaceId {
  if (moonOf) return moonOf
  if (requires.includes(SLINGSHOT)) return 'jupiter'
  return requires.includes(FUEL_STOP) ? 'ceres' : 'earth'
}

const ids = Object.keys(places) as PlaceId[]

/** The open places on the main path that he has not finished. The way splits in two after the Moon. */
export const nextPlaces = (): PlaceId[] => ids.filter((id) => !(places[id] as Sight).sideTrip && canVisit(id) && !finished(id))

/** He has landed there, or just been there if it has no ground, and earned its prize if it has one. He can still go back. */
export function finished(id: PlaceId): boolean {
  const place: Sight = places[id]
  const been = hasGround(place) ? save.landed : save.visited
  return been.includes(id) && (!place.puzzle || save.earned.includes(place.puzzle.reward))
}

/** Where the map opens when he leaves a finished place. Once the asteroid belt has nothing new, he sees the whole map. */
export function mapAfter(id: PlaceId): Cluster | undefined {
  const cluster = clusterOf(id)
  return cluster === 'belt' && !nextPlaces().some((next) => clusterOf(next) === 'belt') ? undefined : cluster
}
