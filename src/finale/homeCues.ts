import { HOME_LINES as LINES } from '../content/homeLines'
import type { StopId } from '../content/stops'
import type { Line } from '../narration/narrator'

/** The stars on the way home, the farthest first, and how many seconds each one takes to fly past. */
export const ON_THE_WAY = ['crab', 'betelgeuse', 'kepler16', 'cancri', 'trappist1', 'alphaCentauri'] as const satisfies StopId[]
export const ONE_STAR = 4.6
/** All the jars he has, in the order in which they light up. */
export const JARS: StopId[] = ['sagittariusA', ...ON_THE_WAY]

export interface Cues {
  /** In seconds. The next part comes by itself, unless it waits for him. */
  long: number
  /** What is said, and when. The times fit the recordings. */
  lines: [at: number, line: Line][]
}

export const CUES = {
  /** Once around the black hole, and away. */
  around: { long: 14, lines: [[0.6, LINES.go], [9.6, LINES.bye]] },
  /** Past the stars where he has been. */
  past: { long: ON_THE_WAY.length * ONE_STAR, lines: ON_THE_WAY.map((id, i) => [i * ONE_STAR + 0.7, LINES[id]]) },
  /** Our Sun, and Earth. */
  arrive: { long: 9, lines: [[0.8, LINES.sun], [4, LINES.earth]] },
  /** Down on Earth. It waits for him. */
  night: { long: Infinity, lines: [[1.4, LINES.night]] },
  /** His stars light up in the sky. */
  sky: { long: 33.5, lines: [[4.6, LINES.there], [8.1, LINES.old], [15.8, LINES.mammoths], [23.3, LINES.back], [26.7, LINES.find]] },
  end: { long: Infinity, lines: [] },
} satisfies Record<string, Cues>

export type Part = keyof typeof CUES
export const PARTS = Object.keys(CUES) as Part[]
