import type { Line } from '../narration/narrator'
import {
  ALMOST_LINES,
  BACK_LINES,
  CLOSE_LINES,
  BALLOON_LINES,
  DIG_LINES,
  FLYBY_LINES,
  FOLD_LINES,
  HANGAR_LINES,
  HINT_LINES,
  HUNT_LINES,
  LOCKED_LINES,
  MAP_LINES,
  MIRROR_LINES,
  MOON_LINES,
  NEXT_LINES,
  OUTCOME_LINES,
  PART_INFO,
  PUZZLE_STAR_LINES,
  RING_LINES,
  ROLL_LINES,
  ROBOT_LINES,
  ROOM_LINES,
  ROVER_LINES,
  SHORT_LINES,
  SLING_LINES,
  SPACE_LINES,
  PIECE_LINES,
  STAR_LINES,
  PUZZLE_TOUR_LINES,
  STAR_MAP_LINES,
  TUG_LINES,
} from './lines'
import { DUCK_LINES } from './duckLines'
import { digLines, starDigLines, type DigScript } from './digScript'
import { DRUM_CHEERS, DRUM_LINES, DRUM_OOPS } from './drumLines'
import { FAR_DIG_LINES } from './farDigLines'
import { FURNACE_CHEERS, FURNACE_LINES, FURNACE_OOPS } from './furnaceLines'
import { ECHO_CHEERS, ECHO_LINES, ECHO_OOPS } from './echoLines'
import { GALAXY_LINES, JAR_LINES, SHELTER_CHEERS, SHELTER_LINES, SHELTER_OOPS, SHIP_LINES, SORT_LINES, stopLines } from './galaxyLines'
import { HOME_LINES } from './homeLines'
import { LAVA_CHEERS, LAVA_LINES, LAVA_OOPS } from './lavaLines'
import { LIGHTHOUSE_CHEERS, LIGHTHOUSE_LINES, LIGHTHOUSE_OOPS } from './lighthouseLines'
import { places, type Clue, type PlaceId, type Sight, type Told } from './places'
import { ROOM_FACTS } from './room'
import { SHADOW_CHEERS, SHADOW_LINES, SHADOW_OOPS } from './shadowLines'
import { stops } from './stops'
import { missions } from './trays'

/** Everything said while he looks at a globe, with the ids that recordings are named after. */
export function placeLines(id: PlaceId) {
  const { welcome, facts } = places[id]
  return {
    welcome: { id: `welcome-${id}`, text: welcome },
    facts: facts.map(factLine),
    clues: facts.flatMap(({ id, clue }) => (clue ? [clueLine(id, clue)] : [])),
  } satisfies Record<string, Line | Line[]>
}

/** What is said at the start of a place's puzzle, and when he wins it. */
export function puzzleLines({ id, puzzle }: Sight) {
  if (!puzzle) return undefined
  const { kind, intro, steps } = puzzle
  return {
    intro: { id: `${kind}-${id}`, text: intro },
    steps: steps.map((text, i) => ({ id: `${kind}-${id}-${i + 1}`, text })),
  } satisfies Record<string, Line | Line[]>
}

export const factLine = ({ id, text }: Told): Line => ({ id, text })

export const clueLine = (factId: string, { text }: Clue): Line => ({ id: `clue-${factId}`, text })

const digScriptOf = (script?: DigScript): Line[] => (script ? [script.intro, ...script.steps] : [])

/** Every line in the game. The voice tool records these. */
export function everyLine(): Line[] {
  const groups = [DUCK_LINES, HOME_LINES, PUZZLE_TOUR_LINES, HINT_LINES, STAR_LINES, OUTCOME_LINES, SPACE_LINES, SHORT_LINES, HANGAR_LINES, NEXT_LINES, BACK_LINES, CLOSE_LINES, LOCKED_LINES, ALMOST_LINES, MAP_LINES, MOON_LINES, HUNT_LINES, DIG_LINES, SLING_LINES, ROVER_LINES, BALLOON_LINES, MIRROR_LINES, RING_LINES, ROLL_LINES, TUG_LINES, FLYBY_LINES, FOLD_LINES, ROOM_LINES, ROBOT_LINES, STAR_MAP_LINES, PIECE_LINES, PUZZLE_STAR_LINES, GALAXY_LINES, JAR_LINES, SHIP_LINES, SHELTER_LINES, SHELTER_CHEERS, SHELTER_OOPS, SORT_LINES, LAVA_LINES, LAVA_CHEERS, LAVA_OOPS, DRUM_LINES, DRUM_CHEERS, DRUM_OOPS, SHADOW_LINES, SHADOW_CHEERS, SHADOW_OOPS, FURNACE_LINES, FURNACE_CHEERS, FURNACE_OOPS, LIGHTHOUSE_LINES, LIGHTHOUSE_CHEERS, LIGHTHOUSE_OOPS, ECHO_LINES, ECHO_CHEERS, ECHO_OOPS, FAR_DIG_LINES]
  const lines = [
    ...Object.values(PART_INFO).flatMap((part) => ('about' in part ? [part.about] : [])),
    ...Object.values(missions).map((mission) => mission.idea),
    ...Object.values(ROOM_FACTS),
    ...groups.flatMap((group): Line[] => Object.values(group)),
    ...(Object.keys(places) as PlaceId[]).flatMap((id) => Object.values(placeLines(id)).flat()),
    ...Object.values(places).flatMap((place) => Object.values(puzzleLines(place) ?? {}).flat()),
    ...Object.values(places).flatMap((place) => digScriptOf(digLines(place))),
    ...Object.values(stops).flatMap(stopLines),
    ...Object.values(stops).flatMap((stop) => digScriptOf(starDigLines(stop))),
  ]
  // Some lines are used in two places.
  return [...new Set(lines)]
}
