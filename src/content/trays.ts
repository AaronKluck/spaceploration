import type { Design, StackPart } from '../builder/rules'
import type { Tray } from '../builder/tray'
import type { Line } from '../narration/narrator'
import type { PlaceId } from './places'

/** The building puzzle for one place. Many rockets can get there, but the neatest one uses the place's idea. */
export interface Mission {
  tray: Tray
  /** The neatest rocket that gets there. "Help me" leads to it, one step at a time. */
  answer: Design
  idea: Line
}

const rocket = (stack: StackPart[], boosters = false): Design => ({ stack, left: boosters, right: boosters, fins: true })
const idea = (id: string, text: string): Line => ({ id: `idea-${id}`, text })

const MISSIONS = {
  moon: {
    tray: { engine: 2, fuel: 3, oxygen: 3, booster: 2, fins: 1, cabin: 1 },
    answer: rocket(['engine', 'fuel', 'oxygen', 'fuel', 'oxygen', 'cabin']),
    idea: idea('moon', 'Every fuel tank needs its own oxygen tank. But with too many, we’re too heavy to fly!'),
  },
  mars: {
    tray: { engine: 3, fuel: 1, iceFuel: 2, oxygen: 3, separator: 1, booster: 2, fins: 1, cabin: 1 },
    answer: rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'engine', 'iceFuel', 'oxygen', 'cabin']),
    idea: idea('mars', 'Empty tanks are heavy! Split them off on the way, and light a new engine above.'),
  },
  vesta: {
    tray: { engine: 3, marsFuel: 2, iceFuel: 1, oxygen: 3, separator: 1, booster: 2, fins: 1, cabin: 1 },
    answer: rocket(['engine', 'marsFuel', 'oxygen', 'separator', 'engine', 'iceFuel', 'oxygen', 'cabin'], true),
    idea: idea('vesta', 'Ice fuel takes us the farthest. Burn Mars fuel first, and save the ice fuel for the top!'),
  },
  ceres: {
    tray: { engine: 2, marsFuel: 2, oxygen: 2, separator: 1, ionEngine: 1, booster: 2, fins: 1, cabin: 1 },
    answer: rocket(['engine', 'marsFuel', 'oxygen', 'separator', 'ionEngine', 'cabin']),
    idea: idea('ceres', 'The ion engine is weak, but it never gets tired. Let a big engine lift it to space first!'),
  },
}

/** Vesta and Ceres are ready before their planets are, so this must fit every place but may hold more. */
export const missions: Record<PlaceId, Mission> = MISSIONS
export const everyMission: Record<string, Mission> = MISSIONS
