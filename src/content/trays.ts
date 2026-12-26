import type { Design, StackPart } from '../builder/rules'
import type { Tray } from '../builder/tray'
import type { Line } from '../narration/narrator'
import type { RocketGoal } from './places'

/** The building puzzle for one place. Many rockets can get there, but the neatest one uses the place's idea. */
export interface Mission {
  tray: Tray
  /** The neatest rocket that gets there. "Help me" leads to it, one step at a time. */
  answer: Design
  idea: Line
}

const rocket = (stack: StackPart[], boosters = false): Design => ({ stack, left: boosters, right: boosters, fins: true })
const idea = (id: string, text: string): Line => ({ id: `idea-${id}`, text })

export const missions: Record<RocketGoal, Mission> = {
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
    idea: idea('vesta', 'We need boosters this time! Burn Mars fuel first, and save the ice fuel for the top.'),
  },
  ceres: {
    tray: { engine: 2, marsFuel: 2, oxygen: 2, separator: 1, ionEngine: 1, booster: 2, fins: 1, cabin: 1 },
    answer: rocket(['engine', 'marsFuel', 'oxygen', 'separator', 'ionEngine', 'cabin']),
    idea: idea('ceres', 'The ion engine is weak, but it never gets tired. Let a big engine lift it to space first!'),
  },
  // No boosters: they would take the space that the solar wings need.
  jupiter: {
    tray: { engine: 2, marsFuel: 2, iceFuel: 1, oxygen: 3, separator: 1, ionEngine: 1, solarWings: 1, fins: 1, cabin: 1 },
    answer: { ...rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'ionEngine', 'cabin']), wings: true },
    idea: idea('jupiter', 'It is dim out there! Giant solar wings catch enough light for the ion engine. Then lift it with the very best fuel.'),
  },
  venus: {
    tray: { engine: 2, fuel: 1, iceFuel: 2, oxygen: 3, booster: 2, fins: 1, cabin: 1 },
    answer: rocket(['engine', 'iceFuel', 'oxygen', 'iceFuel', 'oxygen', 'cabin']),
    idea: idea('venus', 'Ice fuel takes us farther than red fuel. Every tank is heavy, so pick only the best!'),
  },
  // Until the light sail and the nuclear battery are here, this one flies on solar wings. See the hand-over note for the tray that comes after that.
  neptune: {
    tray: { engine: 2, marsFuel: 2, iceFuel: 1, oxygen: 3, separator: 1, ionEngine: 1, solarWings: 1, fins: 1, cabin: 1 },
    answer: { ...rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'ionEngine', 'cabin']), wings: true },
    idea: idea('neptune', 'Neptune is so far away that every bit of weight counts! Lift the lightest rocket you can with the very best fuel.'),
  },
  // The Sun's pull makes it hard to slow down at Mercury: https://science.nasa.gov/mission/messenger/
  mercury: {
    tray: { engine: 3, fuel: 2, iceFuel: 1, oxygen: 3, separator: 1, sunShield: 1, booster: 2, fins: 1, cabin: 1 },
    answer: { ...rocket(['engine', 'fuel', 'oxygen', 'separator', 'engine', 'iceFuel', 'oxygen', 'cabin']), shield: true },
    idea: idea('mercury', 'The Sun shield goes on top! Then split off the bottom, and save the ice fuel for a brake at the end.'),
  },
}
