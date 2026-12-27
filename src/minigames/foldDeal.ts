import type { SpaceMap } from '../content/place'
import { creasesOf, fold, isSolved, landing, linedUp, luck, meetings, sameCell, solutions, TRIES, trouble, type Cell, type Crease, type Sheet, type Star, type StarColor } from './foldRules'

export interface Deal {
  sheet: Sheet
  /** Folds he gets for one try. It never works with fewer. */
  folds: SpaceMap['folds']
  /** One way that works. */
  answer: Crease[]
}

/** Folding at random may work this often, at most. */
const LUCK = { 2: 0.045, 3: 0.012 } as const

type Random = () => number
const pick = <T>(list: T[], random: Random): T => list[Math.floor(random() * list.length)]

function shuffle<T>(list: T[], random: Random): T[] {
  const mixed = [...list]
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[mixed[i], mixed[j]] = [mixed[j], mixed[i]]
  }
  return mixed
}

/** A new map of space. It can always be solved, and never in fewer folds than he has. */
export function deal(map: SpaceMap, random: Random = Math.random): Deal {
  for (;;) {
    const made = draft(map, random)
    if (made) return made
  }
}

/** One try at a new map. Most tries are not good enough, so this often returns nothing. */
export function draft(map: SpaceMap, random: Random = Math.random): Deal | undefined {
  const made = scatter(map, random)
  return made && isFair(made, map) ? made : undefined
}

/** Folds an empty sheet first. Everything that ends up in one square is a good spot for stars that belong together. */
function scatter(map: SpaceMap, random: Random): Deal | undefined {
  const { size, folds, gold, blue = 0, holes = 0 } = map
  const empty: Sheet = { left: 0, right: size, top: 0, bottom: size, stars: [], holes: [] }
  const answer: Crease[] = []
  let last = empty
  for (let i = 0; i < folds; i++) {
    const crease = pick(creasesOf(last), random)
    answer.push(crease)
    last = fold(last, crease)
  }
  if (goesOneWay(answer)) return undefined
  const cells = Array.from({ length: size * size }, (_, i): Cell => ({ col: i % size, row: Math.floor(i / size) }))
  const ends = cells.map((cell) => endOf(empty, answer, cell))
  const meetingAt = (end: Cell) => cells.filter((_, i) => sameCell(ends[i], end))
  const targets = shuffle(cells.filter((c) => meetingAt(c).length >= Math.max(gold, 2)), random)
  const goldEnd = targets.pop()
  if (!goldEnd) return undefined
  const starsAt = (end: Cell, count: number, color: StarColor): Star[] => shuffle(meetingAt(end), random).slice(0, count).map((cell) => ({ ...cell, color, count: 1 }))
  const stars = starsAt(goldEnd, gold, 'gold')
  if (blue) {
    const blueEnd = pick(cells.filter((c) => !sameCell(c, goldEnd) && meetingAt(c).length >= blue), random)
    if (!blueEnd) return undefined
    stars.push(...starsAt(blueEnd, blue, 'blue'))
  }
  if (!needsBothWays(stars)) return undefined
  const sheet = { ...empty, stars }
  const free = shuffle(cells.filter((cell) => !stars.some((s) => sameCell(s, cell))), random)
  // Holes go where the answer stays safe.
  while (sheet.holes.length < holes) {
    const hole = free.pop()
    if (!hole) return undefined
    const tried = { ...sheet, holes: [...sheet.holes, hole] }
    if (works(tried, answer)) sheet.holes = tried.holes
  }
  return { sheet, folds, answer }
}

/** Folding twice in the same direction is too easy, so he always needs both. */
const goesOneWay = (creases: Crease[]): boolean => creases.every(({ along }) => along === creases[0].along)

/** Sideways folds never change a row, and the others never change a column. So stars that belong together must be apart in both. */
function needsBothWays(stars: Star[]): boolean {
  const isApart = (along: Crease['along']) => stars.some((a) => stars.some((b) => a.color === b.color && a[along] !== b[along]))
  return isApart('col') && isApart('row')
}

const endOf = (sheet: Sheet, creases: Crease[], cell: Cell): Cell => {
  let [at, now] = [cell, sheet]
  for (const crease of creases) [at, now] = [landing(now, crease, at), fold(now, crease)]
  return at
}

function works(sheet: Sheet, creases: Crease[]): boolean {
  let now = sheet
  for (const crease of creases) if (trouble((now = fold(now, crease))).length) return false
  return isSolved(now)
}

function isFair({ sheet, folds }: Deal, { holes, tricky, gentle }: SpaceMap): boolean {
  if (gentle && !followsGreen(sheet, folds)) return false
  if (tricky !== undefined && temptingShare(sheet, folds) > tricky) return false
  if (solutions(sheet, folds - 1).length || luck(sheet, folds) > LUCK[folds]) return false
  return !holes || holesMatter(sheet, folds)
}

/** Does he always finish in time if every fold makes something green: a ring where stars meet, or a line between stars in a row? */
export function followsGreen(sheet: Sheet, folds: number): boolean {
  if (isSolved(sheet)) return true
  const green = creasesOf(sheet).filter((crease) => meetings(sheet, crease).length || linedUp(sheet, crease).length)
  return folds > 0 && green.length > 0 && green.every((crease) => followsGreen(fold(sheet, crease), folds - 1))
}

/** Black holes are not only there to look at: they close at least one way that would work without them. */
export function holesMatter(sheet: Sheet, folds: number): boolean {
  if (folds > 2) return luck({ ...sheet, holes: [] }, folds) > luck(sheet, folds)
  // With one fold each way there is only one pair of lines, so no other way to close. But some line shows a red ring.
  return creasesOf(sheet).some((crease) => trouble(fold(sheet, crease)).length)
}

/** How many of the tempting first folds can still end well, from 0 to 1. */
export function temptingShare(sheet: Sheet, folds: number): number {
  const tempting = temptations(sheet)
  return tempting.filter((crease) => solutions(fold(sheet, crease), folds - 1).length).length / Math.max(1, tempting.length)
}

/** The safe folds that bring the most stars together right now. */
export function temptations(sheet: Sheet): Crease[] {
  const safe = creasesOf(sheet).map((crease) => ({ crease, after: fold(sheet, crease) })).filter(({ after }) => !trouble(after).length)
  const fewest = Math.min(...safe.map(({ after }) => after.stars.length))
  return safe.filter(({ after }) => after.stars.length === fewest).map(({ crease }) => crease)
}

/** After he lost a map, the first line of the answer glows on his last try, later on the last two, and then right away. */
export const showsHint = (lostMaps: number, usedTries: number): boolean => lostMaps > 0 && lostMaps + usedTries >= TRIES
