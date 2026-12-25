import { places, withGround, type PlaceId, type Sight } from '../content/places'
import type { Screen } from '../core/engine'
import { digScreen } from './dig'
import { slingshotScreen } from './slingshot'

/** Opens the puzzle that earns a place's prize. To add a puzzle, give it a kind in src/content/place.ts and a line here. */
export function puzzleScreen(id: PlaceId): Screen {
  const place: Sight = places[id]
  const { puzzle, name } = place
  switch (puzzle?.kind) {
    case 'dig':
      return digScreen(withGround(id), puzzle)
    case 'slingshot':
      return slingshotScreen(place, puzzle)
    default:
      throw new Error(`${name} has no puzzle`)
  }
}
