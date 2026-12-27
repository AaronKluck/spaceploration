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
  saturn: {
    // Red fuel falls just short.
    tray: { engine: 2, fuel: 1, iceFuel: 2, oxygen: 3, separator: 2, ionEngine: 2, solarWings: 1, fins: 1, cabin: 1 },
    answer: { ...rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'ionEngine', 'separator', 'ionEngine', 'cabin']), wings: true },
    idea: idea('saturn', 'One ion engine runs out of gas on the way. So take two! Split the first one off when it is empty, and light the next one.'),
  },
  // The ion engine and the battery would help too, but the rocket is lighter without them. Mars fuel falls just short.
  pluto: {
    tray: { engine: 1, marsFuel: 1, iceFuel: 1, oxygen: 2, separator: 3, ionEngine: 1, lightSail: 1, fusionEngine: 1, booster: 2, nuclearBattery: 1, fins: 1, cabin: 1 },
    answer: rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'fusionEngine', 'separator', 'lightSail', 'cabin']),
    idea: idea('pluto', 'The fusion engine makes its own power, even in the dark! So which heavy things can stay home? And save the light sail for last.'),
  },
  // Only the very best gets there. Mars fuel falls just short without boosters, and so does a sail that is not on top.
  ruins: {
    tray: { engine: 2, marsFuel: 1, iceFuel: 1, oxygen: 2, separator: 3, lightSail: 1, fusionEngine: 2, booster: 2, fins: 1, cabin: 1 },
    answer: rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'fusionEngine', 'separator', 'fusionEngine', 'separator', 'lightSail', 'cabin']),
    idea: idea('ruins', 'This time we need the best of everything! Ice fuel first, then one fusion engine after the other. And the light sail goes last!'),
  },
  venus: {
    tray: { engine: 2, fuel: 1, iceFuel: 2, oxygen: 3, booster: 2, fins: 1, cabin: 1 },
    answer: rocket(['engine', 'iceFuel', 'oxygen', 'iceFuel', 'oxygen', 'cabin']),
    idea: idea('venus', 'Ice fuel takes us farther than red fuel. Every tank is heavy, so pick only the best!'),
  },
  uranus: {
    tray: { engine: 2, marsFuel: 2, iceFuel: 1, oxygen: 3, separator: 2, ionEngine: 2, booster: 2, solarWings: 1, nuclearBattery: 1, fins: 1, cabin: 1 },
    answer: { ...rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'ionEngine', 'separator', 'ionEngine', 'cabin']), battery: true },
    idea: idea('uranus', 'Solar wings can’t help us here, because it is too dark! So take the nuclear battery. It keeps both ion engines running!'),
  },
  neptune: {
    tray: { engine: 1, marsFuel: 1, iceFuel: 1, oxygen: 2, separator: 3, ionEngine: 2, lightSail: 1, booster: 2, nuclearBattery: 1, fins: 1, cabin: 1 },
    answer: { ...rocket(['engine', 'iceFuel', 'oxygen', 'separator', 'ionEngine', 'separator', 'ionEngine', 'separator', 'lightSail', 'cabin']), battery: true },
    idea: idea('neptune', 'Use both ion engines first, and save the light sail for last! It flies farther when the rocket is light.'),
  },
  // The Sun's pull makes it hard to slow down at Mercury: https://science.nasa.gov/mission/messenger/
  mercury: {
    tray: { engine: 3, fuel: 2, iceFuel: 1, oxygen: 3, separator: 1, sunShield: 1, booster: 2, fins: 1, cabin: 1 },
    answer: { ...rocket(['engine', 'fuel', 'oxygen', 'separator', 'engine', 'iceFuel', 'oxygen', 'cabin']), shield: true },
    idea: idea('mercury', 'The Sun shield goes on top! Then split off the bottom, and save the ice fuel for a brake at the end.'),
  },
}
