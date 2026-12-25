import { callisto } from './callisto'
import { ceres } from './ceres'
import { europa } from './europa'
import { ganymede } from './ganymede'
import { io } from './io'
import { jupiter } from './jupiter'
import { mars } from './mars'
import { moon } from './moon'
import type { Place, PlaceId, Sight } from './place'
import { vesta } from './vesta'

export type { Clue, Fact, Place, PlaceId, Sight, World } from './place'

/** Every place he can visit, in the order he reaches them. To add one, write its file like moon.ts and paint its globe in src/world/worlds.ts. */
export const places = {
  moon,
  mars,
  vesta,
  ceres,
  jupiter,
  europa,
  io,
  ganymede,
  callisto,
} satisfies Record<PlaceId, Sight>

/** False for planets made of gas: there is nothing to land on or dig in. */
export const hasGround = (place: Sight): place is Place => 'land' in place

/** For minigames that only work on the ground. */
export function withGround(id: PlaceId): Place {
  const place: Sight = places[id]
  if (!hasGround(place)) throw new Error(`${place.name} has no ground`)
  return place
}
