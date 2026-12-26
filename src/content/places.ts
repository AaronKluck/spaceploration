import { ariel } from './ariel'
import { callisto } from './callisto'
import { ceres } from './ceres'
import { enceladus } from './enceladus'
import { europa } from './europa'
import { ganymede } from './ganymede'
import { hyperion } from './hyperion'
import { iapetus } from './iapetus'
import { io } from './io'
import { jupiter } from './jupiter'
import { mars } from './mars'
import { mercury } from './mercury'
import { mimas } from './mimas'
import { miranda } from './miranda'
import { moon } from './moon'
import { neptune } from './neptune'
import { oberon } from './oberon'
import type { Place, PlaceId, Sight } from './place'
import { pluto } from './pluto'
import { ruins } from './ruins'
import { saturn } from './saturn'
import { titan } from './titan'
import { titania } from './titania'
import { triton } from './triton'
import { umbriel } from './umbriel'
import { uranus } from './uranus'
import { venus } from './venus'
import { vesta } from './vesta'

export type { Clue, Fact, Photo, Place, PlaceId, Sight, World } from './place'

/** Every place he can visit, in the order he reaches them. To add one, write its file like moon.ts and paint its globe in src/world/worlds.ts. */
export const places = {
  moon,
  mars,
  vesta,
  ceres,
  venus,
  mercury,
  jupiter,
  europa,
  io,
  ganymede,
  callisto,
  saturn,
  titan,
  enceladus,
  mimas,
  iapetus,
  hyperion,
  uranus,
  miranda,
  ariel,
  umbriel,
  titania,
  oberon,
  neptune,
  triton,
  pluto,
  ruins,
} satisfies Record<PlaceId, Sight>

/** Moons he hops to from their planet. */
type MoonId = 'europa' | 'io' | 'ganymede' | 'callisto' | 'titan' | 'enceladus' | 'mimas' | 'iapetus' | 'hyperion' | 'miranda' | 'ariel' | 'umbriel' | 'titania' | 'oberon' | 'triton'
/** Places that need a rocket of their own. */
export type RocketGoal = Exclude<PlaceId, MoonId>

export const isMoon = (id: PlaceId): id is MoonId => !!(places[id] as Sight).moonOf

/** Worlds that share one spot on the map, until he looks closer: a planet with its moons, or the asteroid belt. */
export type Cluster = PlaceId | 'belt'

export function clusterOf(id: PlaceId): Cluster | undefined {
  const { moonOf, inBelt }: Sight = places[id]
  return moonOf ?? (inBelt ? 'belt' : undefined)
}

/** The worlds he only sees up close. A planet itself is not one of them. */
export const membersOf = (cluster: Cluster): PlaceId[] => (Object.keys(places) as PlaceId[]).filter((id) => clusterOf(id) === cluster)

/** How many trips out from Earth he makes to get here, one world after another. Farther worlds have harder landings. */
export function jumpsFromEarth(id: PlaceId): number {
  const { requires = [], moonOf }: Sight = places[id]
  const ids = Object.keys(places) as PlaceId[]
  const givesPart = (from: PlaceId) => requires.some((part) => part === (places[from] as Sight).puzzle?.reward)
  const before = moonOf ? [moonOf] : ids.filter(givesPart)
  return 1 + Math.max(0, ...before.map(jumpsFromEarth))
}

/** False for planets made of gas: there is nothing to land on or dig in. */
export const hasGround = (place: Sight): place is Place => 'land' in place

/** For minigames that only work on the ground. */
export function withGround(id: PlaceId): Place {
  const place: Sight = places[id]
  if (!hasGround(place)) throw new Error(`${place.name} has no ground`)
  return place
}
