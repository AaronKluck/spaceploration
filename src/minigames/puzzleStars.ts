import type { Prize } from '../content/place'
import { places, type PlaceId, type Sight } from '../content/places'
import { stops, type Stop, type StopId } from '../content/stops'
import { save, store } from '../save/save'

/** Every puzzle can be won again in a harder way, for more stars. One star earns the prize, and the rest are for fun. */

/** How many levels he has to finish in a row for two stars and for three, in every puzzle. One star stays short: two or three. */
export const LEVELS_FOR = { 2: 5, 3: 7 } as const

/** Puzzles are at places near our Sun, and at other stars. */
export type PuzzleId = PlaceId | StopId

export const isStop = (id: PuzzleId): id is StopId => id in stops

const puzzleAt = (id: PuzzleId): Prize | undefined => (isStop(id) ? (stops[id] as Stop).imagined.puzzle : (places[id] as Sight).puzzle)

/** How many stars there are to win. */
export const mostStarsAt = (id: PuzzleId): number => puzzleAt(id)?.levels?.length ?? 1

/** How many stars he has won. The prize alone is worth one, because he may have earned it before there were stars. */
export function starsAt(id: PuzzleId): number {
  const puzzle = puzzleAt(id)
  return Math.max(save.stars[id] ?? 0, puzzle && save.earned.includes(puzzle.reward) ? 1 : 0)
}

/** The next star to go for, or the hardest one once he has them all. */
export const nextStarAt = (id: PuzzleId): number => Math.min(starsAt(id) + 1, mostStarsAt(id))

/** What to offer after winning for this many stars: one more, even if he has won that before. Nothing comes after the hardest. */
export const starsAfter = (id: PuzzleId, stars: number): number | undefined => (stars < mostStarsAt(id) ? stars + 1 : undefined)

const runKey = (id: PuzzleId, stars: number): string => `${id} ${stars}`

/** How many levels of this run he has finished already. He goes on from there if he left in the middle of a long run. */
export function runAt(id: PuzzleId, stars: number): number {
  if (stars !== 2 && stars !== 3) return 0
  const done = save.runs[runKey(id, stars)]
  return Number.isInteger(done) && done > 0 && done < LEVELS_FOR[stars] ? done : 0
}

/** Remembers how many levels of this run he has finished. Call it after every level, and when a loss takes one away. Winning forgets the run. */
export function keepRun(id: PuzzleId, stars: number, done: number): void {
  save.runs[runKey(id, stars)] = done
  store()
}

/** He won the puzzle for this many stars. Returns true if that is more than ever before. */
export function winStarsAt(id: PuzzleId, stars: number): boolean {
  const isNew = stars > starsAt(id)
  save.stars[id] = Math.max(starsAt(id), stars)
  delete save.runs[runKey(id, stars)]
  store()
  return isNew
}
