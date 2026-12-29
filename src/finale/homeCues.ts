import { HOME_LINES as LINES } from '../content/homeLines'
import type { StopId } from '../content/stops'
import type { Line } from '../narration/narrator'

/** The stars on the way home, the farthest first, and how many seconds each one takes to fly past. */
export const ON_THE_WAY = ['crab', 'betelgeuse', 'kepler16', 'cancri', 'trappist1', 'alphaCentauri'] as const satisfies StopId[]
export const ONE_STAR = 4.6
/** All the jars he has, in the order in which they light up. */
export const JARS: StopId[] = ['sagittariusA', ...ON_THE_WAY]

interface Cues {
  /** In seconds. It takes longer if there is more to say, and forever if it waits for him. */
  long: number
  /** What is said, and when at the earliest. */
  lines: [at: number, line: Line][]
}

export const CUES = {
  /** Once around the black hole, and away. */
  around: { long: 14, lines: [[0.6, LINES.go], [9.6, LINES.bye]] },
  /** Past the stars where he has been. */
  past: { long: ON_THE_WAY.length * ONE_STAR, lines: ON_THE_WAY.map((id, i) => [i * ONE_STAR + 0.7, LINES[id]]) },
  /** Our Sun, and Earth. */
  arrive: { long: 10.5, lines: [[0.8, LINES.sun], [4.4, LINES.earth]] },
  /** Down on Earth. It waits for him. */
  night: { long: Infinity, lines: [[1.4, LINES.night]] },
  /** His stars light up in the sky. */
  sky: { long: 12, lines: [[5.4, LINES.there], [9, LINES.old], [0, LINES.mammoths], [0, LINES.back], [0, LINES.find]] },
  /** Where he sees what he has won in the puzzles. */
  puzzles: { long: 12, lines: [[0.3, LINES.puzzles], [0, LINES.two], [0, LINES.three]] },
  end: { long: Infinity, lines: [] },
} satisfies Record<string, Cues>

export type Part = keyof typeof CUES
export const PARTS = Object.keys(CUES) as Part[]

/** About how many seconds it takes to say something, with a little rest after it. */
const seconds = ({ text }: Line): number => 1.3 + text.length * 0.068

/** When everything in a part is said. No line starts before the one before it is over. */
export function timesOf(part: Part): { starts: number[]; long: number } {
  const { lines, long }: Cues = CUES[part]
  let free = 0
  const starts = lines.map(([at, line]) => {
    const start = Math.max(at, free)
    free = start + seconds(line)
    return start
  })
  return { starts, long: Math.max(long, free) }
}
