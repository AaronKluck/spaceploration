import { places, withGround, type PlaceId, type Sight } from '../content/places'
import type { Screen } from '../core/engine'
import { balloonScreen } from './balloon'
import { digScreen } from './dig'
import { flybyScreen } from './flyby'
import { foldScreen } from './fold'
import { mirrorScreen } from './mirrors'
import { nextStarAt } from './puzzleStars'
import { ringScreen } from './ringCrash'
import { rollScreen } from './roll'
import { roverScreen } from './rover'
import { slingshotScreen } from './slingshot'
import { tugScreen } from './tug'

/** Opens the puzzle that earns a place's prize, as hard as it should be for this many stars. To add a puzzle, give it a kind in src/content/place.ts and a line here. */
export function puzzleScreen(id: PlaceId, stars = nextStarAt(id)): Screen {
  const place: Sight = places[id]
  const { puzzle, name } = place
  switch (puzzle?.kind) {
    case 'dig':
      return digScreen(withGround(id), puzzle)
    case 'slingshot':
      return slingshotScreen(place, puzzle, stars)
    case 'rover':
      return roverScreen(withGround(id), puzzle, stars)
    case 'balloon':
      return balloonScreen(withGround(id), puzzle, stars)
    case 'mirrors':
      return mirrorScreen(withGround(id), puzzle, stars)
    case 'rings':
      return ringScreen(place, puzzle, stars)
    case 'roll':
      return rollScreen(place, puzzle, stars)
    case 'tug':
      return tugScreen(place, puzzle, stars)
    case 'flyby':
      return flybyScreen(withGround(id), puzzle, stars)
    case 'fold':
      return foldScreen(place, puzzle, stars)
    default:
      throw new Error(`${name} has no puzzle`)
  }
}
