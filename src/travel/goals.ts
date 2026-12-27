/** Where he can go, and where to go next. No 3D in here, so it can be tested on its own. */
import type { PartKind } from '../builder/rules'
import { FUEL_STOP, SLINGSHOT, type Sight } from '../content/place'
import { clusterOf, isMoon, membersOf, places, type Cluster, type PlaceId, type RocketGoal } from '../content/places'
import type { Route } from '../core/router'
import { save } from '../save/save'
import { hearsRuins } from './pieces'

export const isPlace = (id: string): id is PlaceId => id in places

/**
 * The real map only shows true things. Moons are left out too, because they are too close to their planets. Ours shows up
 * when he zooms in on Earth.
 */
export const isOnRealMap = (id: PlaceId): boolean => !isMoon(id) && !(places[id] as Sight).madeUp

export function canVisit(id: PlaceId): boolean {
  const { moonOf, secret }: Sight = places[id]
  if (secret && !hearsRuins()) return false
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

/** He has been there, and earned its prize if it has one. He can still go back. */
export function finished(id: PlaceId): boolean {
  const { puzzle }: Sight = places[id]
  return save.visited.includes(id) && (!puzzle || save.earned.includes(puzzle.reward))
}

/** Where he can fly again from up close to a planet, or to the asteroid belt. His first flight to a world starts by tapping it. */
export const flownTo = (at: Cluster): RocketGoal[] =>
  (at === 'belt' ? membersOf(at) : [at]).filter((id): id is RocketGoal => !isMoon(id) && save.visited.includes(id))

/** Where he goes if he changes his mind about building a rocket: back to where he asked for it. */
export function beforeRocket(id: RocketGoal): Route {
  if (!save.visited.includes(id)) return { name: 'map', around: clusterOf(id) }
  const around = clusterOf(id) ?? (membersOf(id).length ? id : undefined)
  return around ? { name: 'map', around } : { name: 'place', id }
}

/** Where the map opens when he leaves a finished place. Once the asteroid belt has nothing new, he sees the whole map. */
export function mapAfter(id: PlaceId): Cluster | undefined {
  const cluster = clusterOf(id)
  return cluster === 'belt' && !nextPlaces().some((next) => clusterOf(next) === 'belt') ? undefined : cluster
}
