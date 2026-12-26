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
  LAND_LINES,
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
  STAR_MAP_LINES,
  TUG_LINES,
} from './lines'
import { hasGround, places, type Clue, type Fact, type Place, type PlaceId, type Sight } from './places'
import { ROOM_FACTS } from './room'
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

/** Everything said on the ground. */
export function groundLines({ id, land }: Place) {
  return {
    land: { id: `land-${id}`, text: land.intro },
    landed: { id: `landed-${id}`, text: land.landed },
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

export const factLine = ({ id, text, level }: Fact): Line => ({ id, text, level })

export const clueLine = (factId: string, { text }: Clue): Line => ({ id: `clue-${factId}`, text })

/** Every line in the game. The voice tool records these. */
export function everyLine(): Line[] {
  const groups = [HINT_LINES, STAR_LINES, OUTCOME_LINES, SPACE_LINES, SHORT_LINES, HANGAR_LINES, NEXT_LINES, BACK_LINES, CLOSE_LINES, LOCKED_LINES, ALMOST_LINES, MAP_LINES, MOON_LINES, HUNT_LINES, LAND_LINES, DIG_LINES, SLING_LINES, ROVER_LINES, BALLOON_LINES, MIRROR_LINES, RING_LINES, ROLL_LINES, TUG_LINES, FLYBY_LINES, FOLD_LINES, ROOM_LINES, ROBOT_LINES, STAR_MAP_LINES, PIECE_LINES, PUZZLE_STAR_LINES]
  const lines = [
    ...Object.values(PART_INFO).flatMap((part) => ('about' in part ? [part.about] : [])),
    ...Object.values(missions).map((mission) => mission.idea),
    ...Object.values(ROOM_FACTS),
    ...groups.flatMap((group): Line[] => Object.values(group)),
    ...(Object.keys(places) as PlaceId[]).flatMap((id) => Object.values(placeLines(id)).flat()),
    ...Object.values(places).filter(hasGround).flatMap((place) => Object.values(groundLines(place)).flat()),
    ...Object.values(places).flatMap((place) => Object.values(puzzleLines(place) ?? {}).flat()),
  ]
  // Some lines are used in two places.
  return [...new Set(lines)]
}
