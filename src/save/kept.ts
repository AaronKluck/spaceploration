import { parseProgress, type Progress } from './progress'
import { read, write } from './storage'

/** A game from before he skipped ahead, and when that was. */
export interface Kept {
  at: number
  game: Progress
}

/** The oldest ones make room for new ones. */
const MOST = 30

/** The newest comes first. */
export function keptGames(): Kept[] {
  try {
    const list = JSON.parse(read('kept') ?? '[]') as Kept[]
    return list.map(({ at, game }) => ({ at, game: parseProgress(JSON.stringify(game)) }))
  } catch {
    return []
  }
}

/** Keeps every game that is not in the list yet. */
export function keepGames(games: Progress[], at = Date.now()): void {
  const list = keptGames()
  const isNew = (game: Progress) => !list.some((kept) => isSame(kept.game, game))
  write('kept', JSON.stringify([...games.filter(isNew).map((game) => ({ at, game })), ...list].slice(0, MOST)))
}

/** The sound button does not make it another game. */
const isSame = (a: Progress, b: Progress): boolean => textOf(a) === textOf(b)
const textOf = (game: Progress): string => JSON.stringify(parseProgress(JSON.stringify({ ...game, sound: true })))
