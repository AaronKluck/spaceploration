import { mars } from './mars'
import { moon } from './moon'
import type { Place, PlaceId } from './place'

export type { Fact, LandTwist, Place, PlaceId, World } from './place'

/** Every place he can visit. To add one, write its file like moon.ts and paint its globe in src/world/worlds.ts. */
export const places: Record<PlaceId, Place> = { moon, mars }
