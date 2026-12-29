/** The rules of folding space: a sheet of space with stars and black holes on it. Nothing here knows how it looks. */

/** Gold stars belong together, and so do blue ones. */
export type StarColor = 'gold' | 'blue'

export interface Cell {
  col: number
  row: number
}
export interface Star extends Cell {
  color: StarColor
  /** How many stars came together here. */
  count: number
}

/** What is left of the sheet: from `left` up to, but not including, `right`, and the same from `top` to `bottom`. */
export interface Sheet {
  left: number
  right: number
  top: number
  bottom: number
  stars: Star[]
  holes: Cell[]
}

/** A line between two rows of squares. `col` folds sideways, at the left side of that column, and `row` folds up or down. */
export interface Crease {
  along: 'col' | 'row'
  at: number
}

/** Tries for one map. Folding the sheet open again costs one. */
export const TRIES = 3

export const sameCell = (a: Cell, b: Cell): boolean => a.col === b.col && a.row === b.row
export const sameCrease = (a: Crease, b: Crease): boolean => a.along === b.along && a.at === b.at

/** Every line where the sheet can still fold. */
export function creasesOf({ left, right, top, bottom }: Sheet): Crease[] {
  const lines = (along: Crease['along'], from: number, to: number): Crease[] => Array.from({ length: Math.max(0, to - from - 1) }, (_, i) => ({ along, at: from + 1 + i }))
  return [...lines('col', left, right), ...lines('row', top, bottom)]
}

/** Every square of the sheet, row by row. */
export const cellsOf = ({ left, right, top, bottom }: Sheet): Cell[] =>
  Array.from({ length: (right - left) * (bottom - top) }, (_, i) => ({ col: left + (i % (right - left)), row: top + Math.floor(i / (right - left)) }))

/** The smaller part flips over. Is that the left or upper one? If both parts are as big, it is. */
export const isLow = ({ left, right, top, bottom }: Sheet, { along, at }: Crease): boolean => (along === 'col' ? at - left <= right - at : at - top <= bottom - at)

/** Is this on the part that flips? */
export const flips = (sheet: Sheet, crease: Crease, cell: Cell): boolean => cell[crease.along] < crease.at === isLow(sheet, crease)

/** The same square on the other side of the line, just as far away. */
const mirrored = ({ along, at }: Crease, { col, row }: Cell): Cell => ({ col, row, [along]: 2 * at - 1 - { col, row }[along] })

/** Will the part that flips lie on this square? */
export function isCovered(sheet: Sheet, crease: Crease, cell: Cell): boolean {
  const { col, row } = mirrored(crease, cell)
  return !flips(sheet, crease, cell) && col >= sheet.left && col < sheet.right && row >= sheet.top && row < sheet.bottom
}

/** Where something ends up after this fold. Only what is on the part that flips moves. */
export const landing = (sheet: Sheet, crease: Crease, cell: Cell): Cell =>
  flips(sheet, crease, cell) ? mirrored(crease, cell) : { col: cell.col, row: cell.row }

/** The smaller part lies on top of the bigger one now. Stars of one color that meet become one brighter star. */
export function fold(sheet: Sheet, crease: Crease): Sheet {
  const [low, high] = crease.along === 'col' ? ['left', 'right'] : ['top', 'bottom']
  const stars = joined(sheet.stars.map((star) => ({ ...star, ...landing(sheet, crease, star) })))
  return { ...sheet, [isLow(sheet, crease) ? low : high]: crease.at, stars, holes: sheet.holes.map((hole) => landing(sheet, crease, hole)) }
}

function joined(stars: Star[]): Star[] {
  const all: Star[] = []
  for (const star of stars) {
    const met = all.find((s) => s.color === star.color && sameCell(s, star))
    if (met) met.count += star.count
    else all.push(star)
  }
  return all
}

/** Squares where a black hole swallows a star, or where a gold and a blue star bump into each other. */
export const trouble = ({ stars, holes }: Sheet): Cell[] =>
  stars.filter((star) => holes.some((hole) => sameCell(hole, star)) || stars.some((other) => other.color !== star.color && sameCell(other, star)))

/** Every fold that does not go wrong right away. */
export const safeFolds = (sheet: Sheet): Crease[] => creasesOf(sheet).filter((crease) => !trouble(fold(sheet, crease)).length)

/** Squares where this fold brings stars of one color together, safely. */
export function meetings(sheet: Sheet, crease: Crease): Cell[] {
  const after = fold(sheet, crease)
  const bad = trouble(after)
  const from = (star: Star) => sheet.stars.filter((s) => s.color === star.color && sameCell(landing(sheet, crease, s), star))
  return after.stars.filter((star) => from(star).length > 1 && !bad.some((cell) => sameCell(cell, star)))
}

/** Stars of one color that this fold brings into one row or column, but not together: for each two of them, where they land. */
export function linedUp(sheet: Sheet, crease: Crease): [Cell, Cell][] {
  const { along } = crease
  const wereApart = sheet.stars.flatMap((a, i) => sheet.stars.slice(i + 1).filter((b) => a.color === b.color && a[along] !== b[along]).map((b) => [a, b]))
  const landed = wereApart.map(([a, b]): [Cell, Cell] => [landing(sheet, crease, a), landing(sheet, crease, b)])
  return landed.filter(([a, b]) => a[along] === b[along] && !sameCell(a, b))
}

/** The safe folds that show something green: a ring where stars meet, or a line between stars in a row. */
export const greenFolds = (sheet: Sheet): Crease[] => safeFolds(sheet).filter((crease) => meetings(sheet, crease).length || linedUp(sheet, crease).length)

/** Solved when all the stars of each color are one star. */
export const isSolved = (sheet: Sheet): boolean => !trouble(sheet).length && new Set(sheet.stars.map((s) => s.color)).size === sheet.stars.length

/** All the ways to finish in at most this many folds. */
export function solutions(sheet: Sheet, folds: number): Crease[][] {
  if (trouble(sheet).length) return []
  if (isSolved(sheet)) return [[]]
  if (!folds) return []
  return creasesOf(sheet).flatMap((crease) => solutions(fold(sheet, crease), folds - 1).map((rest) => [crease, ...rest]))
}

/** How often this many folds at random work out. */
export function luck(sheet: Sheet, folds: number): number {
  if (trouble(sheet).length) return 0
  if (isSolved(sheet)) return 1
  const creases = folds ? creasesOf(sheet) : []
  return creases.reduce((sum, crease) => sum + luck(fold(sheet, crease), folds - 1), 0) / Math.max(1, creases.length)
}
