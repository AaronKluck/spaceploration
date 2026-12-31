import { places, withGround, type Sight } from '../content/places'
import { stops, type Stop } from '../content/stops'
import type { Screen } from '../core/engine'
import { balloonScreen } from './balloon'
import { digScreen } from './dig'
import { prizeDig } from './digSite'
import { drumScreen } from './drums'
import { echoScreen } from './echo'
import { flybyScreen } from './flyby'
import { foldScreen } from './fold'
import { furnaceScreen } from './furnace'
import { lavaScreen } from './lava'
import { lighthouseScreen } from './lighthouse'
import { mirrorScreen } from './mirrors'
import { isStop, nextStarAt, type PuzzleId } from './puzzleStars'
import { ringScreen } from './ringCrash'
import { rollScreen } from './roll'
import { roverScreen } from './rover'
import { shelterScreen } from './shelter'
import { shadowScreen } from './shadows'
import { slingshotScreen } from './slingshot'
import { tugScreen } from './tug'

/** Opens the puzzle that earns a place's prize, as hard as it should be for this many stars. To add a puzzle, give it a kind in src/content/place.ts and a line here. */
export function puzzleScreen(id: PuzzleId, stars = nextStarAt(id)): Screen {
  if (isStop(id)) return stopPuzzle(stops[id], stars)
  const place: Sight = places[id]
  const { puzzle, name } = place
  switch (puzzle?.kind) {
    case 'dig':
      return digScreen(prizeDig(withGround(id), puzzle))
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

/** The same for the puzzle at another star. Its kinds are in src/content/stops.ts. */
function stopPuzzle(stop: Stop, stars: number): Screen {
  const { puzzle } = stop.imagined
  switch (puzzle.kind) {
    case 'shelter':
      return shelterScreen(stop, puzzle, stars)
    case 'lava':
      return lavaScreen(stop, puzzle, stars)
    case 'drums':
      return drumScreen(stop, puzzle, stars)
    case 'shadows':
      return shadowScreen(stop, puzzle, stars)
    case 'furnace':
      return furnaceScreen(stop, puzzle, stars)
    case 'lighthouse':
      return lighthouseScreen(stop, puzzle, stars)
    case 'echo':
      return echoScreen(stop, puzzle, stars)
  }
}
