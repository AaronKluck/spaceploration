/** Pretend players, for testing that folding space needs thought. Each says where to fold next. */
import { creasesOf, fold, greenFolds, isSolved, safeFolds, sameCrease, solutions, trouble, TRIES, type Crease, type Sheet } from './foldRules'
import { temptations, type Deal } from './foldDeal'

/** `before` are the first folds of the tries that went wrong. */
type Player = (sheet: Sheet, folds: number, before: Crease[]) => Crease

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]

/** Thinks all the way to the end. */
export const thinker: Player = (sheet, folds) => pick(solutions(sheet, folds))[0]

/** Presses anything. */
export const guesser: Player = (sheet) => pick(creasesOf(sheet))

/** Tries out every line, because the ghost stars show what one fold does, but never plans further. */
export const oneAhead: Player = (sheet, _, before) => best(sheet, temptations(sheet), before)

/** The same, but also likes to bring stars into line: fold halfway between them one way, and then the other way. */
export const liner: Player = (sheet, _, before) => {
  const safe = safeFolds(sheet)
  const spread = (crease: Crease) => new Set(fold(sheet, crease).stars.flatMap(({ color, col, row }) => [`${color} col ${col}`, `${color} row ${row}`])).size
  const least = Math.min(...safe.map(spread))
  return best(sheet, safe.filter((crease) => spread(crease) === least), before)
}

/** Looks for something green, and brings the stars closer together when nothing is. */
export const bringer: Player = (sheet, _, before) => {
  const green = greenFolds(sheet)
  const closer = safeFolds(sheet).filter((crease) => apart(fold(sheet, crease)) < apart(sheet))
  return best(sheet, green.length ? green : closer, before)
}

/** How far stars of one color are from each other, all together. */
const apart = ({ stars }: Sheet): number =>
  stars.flatMap((a) => stars.filter((b) => b.color === a.color).map((b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row))).reduce((sum, far) => sum + far, 0)

/** Wins right away if one fold can do that. Otherwise takes one of the lines he likes, but does not start the same way twice. */
function best(sheet: Sheet, liked: Crease[], before: Crease[]): Crease {
  const all = creasesOf(sheet)
  const wins = all.find((crease) => isSolved(fold(sheet, crease)))
  if (wins) return wins
  const isNew = (crease: Crease) => !before.some((b) => sameCrease(b, crease))
  const safe = safeFolds(sheet)
  return pick([liked.filter(isNew), safe.filter(isNew), safe, all].find((list) => list.length)!)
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
