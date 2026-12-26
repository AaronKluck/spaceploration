import { places, type PlaceId, type Sight } from '../content/places'
import { save, store } from '../save/save'

/** Every puzzle can be won again in a harder way, for more stars. One star earns the prize, and the rest are for fun. */

/** How many levels he has to finish in a row for two stars and for three, in every puzzle. One star stays short: two or three. */
export const LEVELS_FOR = { 2: 5, 3: 7 } as const

/** How many stars there are to win. */
export const mostStarsAt = (id: PlaceId): number => (places[id] as Sight).puzzle?.levels?.length ?? 1

/** How many stars he has won. The prize alone is worth one, because he may have earned it before there were stars. */
export function starsAt(id: PlaceId): number {
  const { puzzle }: Sight = places[id]
  return Math.max(save.stars[id] ?? 0, puzzle && save.earned.includes(puzzle.reward) ? 1 : 0)
}

/** The next star to go for, or the hardest one once he has them all. */
export const nextStarAt = (id: PlaceId): number => Math.min(starsAt(id) + 1, mostStarsAt(id))

/** He won the puzzle for this many stars. Returns true if that is more than ever before. */
export function winStarsAt(id: PlaceId, stars: number): boolean {
  const isNew = stars > starsAt(id)
  save.stars[id] = Math.max(starsAt(id), stars)
  store()
  return isNew
}
