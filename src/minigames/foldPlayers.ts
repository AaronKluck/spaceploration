/** Pretend players, for testing that folding space needs thought. Each says where to fold next. */
import { creasesOf, fold, isSolved, sameCrease, solutions, trouble, TRIES, type Crease, type Sheet } from './foldRules'
import { temptations, type Deal } from './foldDeal'

/** `before` are the first folds of the tries that went wrong. */
type Player = (sheet: Sheet, folds: number, before: Crease[]) => Crease

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]

/** Thinks all the way to the end. */
export const thinker: Player = (sheet, folds) => pick(solutions(sheet, folds))[0]

/** Presses anything. */
export const guesser: Player = (sheet) => pick(creasesOf(sheet))

/** Tries out every line, because the ghost stars show what one fold does, but never plans further. Does not start the same way twice. */
export const oneAhead: Player = (sheet, _, before) => {
  const all = creasesOf(sheet)
  const wins = all.find((crease) => isSolved(fold(sheet, crease)))
  if (wins) return wins
  const isNew = (crease: Crease) => !before.some((b) => sameCrease(b, crease))
  const safe = all.filter((crease) => !trouble(fold(sheet, crease)).length)
  const tempting = temptations(sheet).filter(isNew)
  return pick([tempting, safe.filter(isNew), safe, all].find((list) => list.length)!)
}

/** True if one of his tries works. */
export function wins({ sheet, folds }: Deal, player: Player): boolean {
  const before: Crease[] = []
  for (let i = 0; i < TRIES; i++) {
    let now = sheet
    for (let left = folds; left && !trouble(now).length && !isSolved(now); left--) {
      const crease = player(now, left, now === sheet ? before : [])
      if (now === sheet) before.push(crease)
      now = fold(now, crease)
    }
    if (isSolved(now)) return true
  }
  return false
}
