/** The pieces of the alien star map. No 3D in here, so it can be tested on its own. */
import { BIG_DISH } from '../content/place'
import { membersOf, places, type PlaceId, type Sight } from '../content/places'
import { hasWarp } from '../galaxy/unlock'
import { save } from '../save/save'

/** Every moon of these planets hides one piece. Together, the pieces from one planet make one line on the map. */
export const LINES = ['jupiter', 'saturn', 'uranus', 'neptune'] as const
export const MOONS: PlaceId[] = LINES.flatMap(membersOf)
/** With this many, he can see where the lines cross. All of them open something extra in the ruins. */
export const ENOUGH = 12

export const hidesPiece = (id: PlaceId): boolean => MOONS.includes(id)

/** He digs up the piece when he wins the puzzle there. */
export function hasPiece(id: PlaceId): boolean {
  const { puzzle }: Sight = places[id]
  return hidesPiece(id) && !!puzzle && save.earned.includes(puzzle.reward)
}

export const piecesFound = (): number => MOONS.filter(hasPiece).length
export const hasEnough = (): boolean => piecesFound() >= ENOUGH
/** The star map is whole, so it opens the secret door in the ruins. */
export const hasAll = (): boolean => piecesFound() === MOONS.length

/** What he is collecting toward right now: first enough, then all of them. */
export const piecesWanted = (): number => (hasEnough() ? MOONS.length : ENOUGH)

/** Remembered with the tips, after the first time he sees the star map. */
export const STAR_MAP_SEEN = 'star-map-seen'
/** Remembered with the tips, once he has tapped where the lines cross. */
export const CROSSING_FOUND = 'star-map-crossing'
export const foundCrossing = (): boolean => save.told.includes(CROSSING_FOUND)

/** Time to look for where the lines cross. With the warp drive, he is long past that. */
export const seeksCrossing = (): boolean => hasEnough() && !foundCrossing() && !hasWarp()

/** He knows where to listen, and has a dish to listen with. */
export const hearsRuins = (): boolean => foundCrossing() && save.earned.includes(BIG_DISH)
