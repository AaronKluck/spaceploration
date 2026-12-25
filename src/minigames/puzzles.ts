import { places, withGround, type PlaceId, type Sight } from '../content/places'
import type { Screen } from '../core/engine'
import { digScreen } from './dig'
import { mirrorScreen } from './mirrors'
import { nextStarAt } from './puzzleStars'

/** Opens the puzzle that earns a place's prize, as hard as it should be for this many stars. To add a puzzle, give it a kind in src/content/place.ts and a line here. */
export function puzzleScreen(id: PlaceId, stars = nextStarAt(id)): Screen {
  const { puzzle, name }: Sight = places[id]
  switch (puzzle?.kind) {
    case 'dig':
      return digScreen(withGround(id), puzzle)
    case 'mirrors':
      return mirrorScreen(withGround(id), puzzle, stars)
    default:
      throw new Error(`${name} has no puzzle`)
  }
}
