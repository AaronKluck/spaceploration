/** How hard the way down is. Farther worlds take more planning, not faster fingers: he always gets the same spare fuel. */
import { newMaze, type Maze } from './landMaze'

interface Level {
  ledges: number
  /** At least this many places that he can get to, but that lead nowhere. */
  wrongTurns: number
}

/** One for each jump from Earth. Anything farther uses the last one. A new last one could have 4 ledges. */
const LEVELS: Level[] = [
  { ledges: 1, wrongTurns: 1 },
  { ledges: 2, wrongTurns: 1 },
  { ledges: 2, wrongTurns: 2 },
  { ledges: 3, wrongTurns: 2 },
  { ledges: 3, wrongTurns: 3 },
]

export const levelAt = (jumps: number): Level => LEVELS[Math.min(jumps, LEVELS.length) - 1]

export function mazeAt(jumps: number, random?: () => number): Maze {
  const { ledges, wrongTurns } = levelAt(jumps)
  return newMaze(ledges, random, wrongTurns)
}
