import type { Line } from '../narration/narrator'
import { DIG_LINES, HANGAR_LINES, HINT_LINES, LAND_LINES, MAP_LINES, OUTCOME_LINES, PART_INFO, SHORT_LINES, SPACE_LINES, STAR_LINES } from './lines'
import { everyMission } from './trays'
import { places, type Fact, type PlaceId } from './places'

/** Everything said at one place, with the ids that recordings are named after. */
export function placeLines(id: PlaceId) {
  const { welcome, facts, land, dig } = places[id]
  return {
    welcome: { id: `welcome-${id}`, text: welcome },
    facts: facts.map(factLine),
    land: { id: `land-${id}`, text: land.intro },
    landed: { id: `landed-${id}`, text: land.landed },
    dig: { id: `dig-${id}`, text: dig.intro },
    digSteps: dig.steps.map((text, i) => ({ id: `dig-${id}-${i + 1}`, text })),
  } satisfies Record<string, Line | Line[]>
}

export const factLine = ({ id, text, level }: Fact): Line => ({ id, text, level })

/** Every line in the game. The voice tool records these. */
export function everyLine(): Line[] {
  const groups = [HINT_LINES, STAR_LINES, OUTCOME_LINES, SPACE_LINES, SHORT_LINES, HANGAR_LINES, MAP_LINES, LAND_LINES, DIG_LINES]
  return [
    ...Object.values(PART_INFO).map((part) => part.about),
    ...Object.values(everyMission).map((mission) => mission.idea),
    ...groups.flatMap((group): Line[] => Object.values(group)),
    ...(Object.keys(places) as PlaceId[]).flatMap((id) => Object.values(placeLines(id)).flat()),
  ]
}
