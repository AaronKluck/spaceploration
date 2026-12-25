import { ceres } from './ceres'
import { mars } from './mars'
import { mercury } from './mercury'
import { moon } from './moon'
import type { Place, PlaceId } from './place'
import { venus } from './venus'
import { vesta } from './vesta'

export type { Clue, Fact, Place, PlaceId, World } from './place'

/** Every place he can visit, in the order he reaches them. To add one, write its file like moon.ts and paint its globe in src/world/worlds.ts. */
export const places: Record<PlaceId, Place> = { moon, mars, vesta, ceres, venus, mercury }
