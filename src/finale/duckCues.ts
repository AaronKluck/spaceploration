import { DUCK_LINES as LINES } from '../content/duckLines'
import type { Line } from '../narration/narrator'
import { LAST_SECONDS } from './falling'

/** How much slower than real everything inside is, and how many of the last seconds we see from beside the duck. */
export const [SLOW, BESIDE] = [0.5, 6.4]
/** Beside the duck, how fast it sways, and how long the clock is stopped: three times back and forth, so that it does not jump. */
export const SWAY = 0.75
const STOPPED = (3 * 2 * Math.PI) / SWAY

interface Cues {
  /** In seconds. The next part comes by itself, unless it waits for him. */
  long: number
  /** What is said, and when. The times fit the recordings. */
  lines: [at: number, line: Line][]
}

/** The parts of the story, in order. */
export const CUES = {
  /** The ship flies close. */
  close: { long: Infinity, lines: [[0.6, LINES.close], [6, LINES.duck]] },
  /** The duck falls, as the ship sees it. */
  drop: { long: 24.4, lines: [[0.8, LINES.clocks], [10, LINES.still], [14.8, LINES.dark], [20, LINES.where], [22, LINES.camera]] },
  /** Back again, and into its camera. */
  rewind: { long: 4.4, lines: [] },
  /** Its own way down. "One" is at the edge. */
  ride: { long: 20, lines: [[0.4, LINES.math], [8, LINES.arcs], [17.3, LINES.edge]] },
  inside: { long: (LAST_SECONDS - BESIDE) / SLOW, lines: [[0.3, LINES.inside], [6.6, LINES.back]] },
  /** Why its feet are pulled harder. */
  why: { long: STOPPED, lines: [[0.3, LINES.stop], [4.2, LINES.closer], [8.8, LINES.earth], [17.2, LINES.steep]] },
  /** It gets longer and longer. */
  noodle: { long: BESIDE / SLOW, lines: [[0.3, LINES.noodle], [9.8, LINES.spaghetti]] },
  end: { long: Infinity, lines: [[0.8, LINES.middle], [6.5, LINES.box], [11.5, LINES.home]] },
} satisfies Record<string, Cues>

export type Part = keyof typeof CUES
export const PARTS = Object.keys(CUES) as Part[]
