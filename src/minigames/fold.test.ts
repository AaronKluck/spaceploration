import { describe, expect, it } from 'vitest'
import type { FoldRules, SpaceMap } from '../content/place'
import { places } from '../content/places'
import { deal, followsGreen, holesMatter, showsHint, temptingShare } from './foldDeal'
import { bringer, guesser, liner, oneAhead, thinker, wins } from './foldPlayers'
import { creasesOf, flips, fold, greenFolds, isCovered, isSolved, landing, linedUp, meetings, solutions, trouble, type Crease, type Sheet, type Star } from './foldRules'
import { LEVELS_FOR } from './puzzleStars'

const GAMES = 60
const { levels } = places.ruins.puzzle as FoldRules

const star = (col: number, row: number, color: Star['color'] = 'gold', count = 1): Star => ({ col, row, color, count })
const sheet = (more: Partial<Sheet> = {}): Sheet => ({ left: 0, right: 5, top: 0, bottom: 5, stars: [], holes: [], ...more })

describe.each(levels.map((maps, i) => ({ stars: i + 1, maps })))('folding space, for $stars stars', ({ stars, maps }) => {
  const deals = maps.map((map) => Array.from({ length: GAMES }, () => deal(map)))
  /** How often he wins the whole run without losing a map: each map is dealt on its own, so the chances multiply. */
  const winsRun = (player: Parameters<typeof wins>[1]) => deals.reduce((all, some) => all * (some.filter((d) => wins(d, player)).length / GAMES), 1)

  it('takes as many maps as in every other puzzle', () => expect(maps).toHaveLength({ 1: 3, ...LEVELS_FOR }[stars]!))
  it('never needs fewer folds than on the map before', () => expect(maps.map((m) => m.folds)).toEqual(maps.map((m) => m.folds).sort()))
  it('is always won by thinking', () => expect(winsRun(thinker)).toBe(1))
  it('is lost by pressing anything', () => expect(winsRun(guesser)).toBeLessThan(0.02))
  it.runIf(stars > 1)('is often lost by only looking one fold ahead, and more often for more stars', () => {
    expect(winsRun(oneAhead)).toBeLessThan([0.1, 0.05][stars - 2])
  })

  it.runIf(stars > 1)('is often lost by always folding halfway between two stars', () => expect(winsRun(liner)).toBeLessThan([0.4, 0.2][stars - 2]))
  it.runIf(stars === 1)('is always won by lining the stars up, for one star', () => {
    expect(winsRun(liner)).toBe(1)
    expect(deals.flat().every(({ sheet, folds }) => followsGreen(sheet, folds))).toBe(true)
  })
  it.runIf(stars === 2)('is won by following green and then bringing the stars closer, for two stars', () => {
    expect(winsRun(bringer)).toBeGreaterThan(0.9)
    expect(deals.at(-1)!.some(({ sheet, folds }) => followsGreen(sheet, folds))).toBe(false)
  })
  it.runIf(stars === 3)('is often lost even by bringing the stars closer, for three stars', () => expect(winsRun(bringer)).toBeLessThan(0.5))
  it('can never be solved by folding in only one direction', () => {
    const isOneWay = (way: Crease[]) => way.every(({ along }) => along === way[0].along)
    const easy = deals.flat().filter(({ sheet, folds }) => solutions(sheet, folds).some(isOneWay))
    expect(easy).toEqual([])
  })
  it('always has black holes after the first star', () => expect(maps.every((m) => !!m.holes)).toBe(stars > 1))

  it.each(maps.map((map, i): [string, SpaceMap, number] => [JSON.stringify(map), map, i]))('is dealt fairly with %s', (_, map, i) => {
    for (const { sheet, folds, answer } of deals[i]) {
      expect(folds).toBe(map.folds)
      expect(solutions(sheet, folds)).toContainEqual(answer)
      expect(solutions(sheet, folds - 1)).toEqual([])
      const count = (color: string) => sheet.stars.filter((s) => s.color === color).length
      expect([count('gold'), count('blue'), sheet.holes.length]).toEqual([map.gold, map.blue ?? 0, map.holes ?? 0])
      const spots = [...sheet.stars, ...sheet.holes].map(({ col, row }) => `${col} ${row}`)
      expect(new Set(spots).size).toBe(spots.length)
      if (map.tricky) expect(temptingShare(sheet, folds)).toBeLessThanOrEqual(map.tricky)
      if (map.gentle) expect(followsGreen(sheet, folds)).toBe(true)
      if (map.holes) expect(holesMatter(sheet, folds)).toBe(true)
    }
  })
})

it('starts with two stars and two folds', () => expect(levels[0][0]).toEqual({ size: 5, folds: 2, gold: 2 }))

describe('a fold', () => {
  it('can go along every line between two squares', () => expect(creasesOf(sheet())).toHaveLength(8))

  it('always flips the smaller part, so nothing sticks out', () => {
    for (const crease of creasesOf(sheet())) {
      const after = fold(sheet({ stars: Array.from({ length: 25 }, (_, i) => star(i % 5, Math.floor(i / 5))) }), crease)
      for (const { col, row } of after.stars) expect(col >= after.left && col < after.right && row >= after.top && row < after.bottom).toBe(true)
      expect((after.right - after.left) * (after.bottom - after.top)).toBe(after.stars.length)
    }
  })

  it('moves what is on the part that flips to the other side of the line, just as far away', () => {
    const crease = { along: 'col', at: 2 } as const
    expect(flips(sheet(), crease, { col: 0, row: 3 })).toBe(true)
    expect(landing(sheet(), crease, { col: 0, row: 3 })).toEqual({ col: 3, row: 3 })
    expect(landing(sheet(), crease, { col: 4, row: 3 })).toEqual({ col: 4, row: 3 })
    expect(landing(sheet(), { along: 'row', at: 4 }, { col: 1, row: 4 })).toEqual({ col: 1, row: 3 })
  })

  it('makes one star out of stars that meet', () => {
    const after = fold(sheet({ stars: [star(1, 1), star(2, 1), star(4, 4)] }), { along: 'col', at: 2 })
    expect(after.stars).toEqual([star(2, 1, 'gold', 2), star(4, 4)])
    expect([after.left, after.right, isSolved(after)]).toEqual([2, 5, false])
  })

  it('goes wrong when a star meets a black hole, or a star of the other color', () => {
    const crease = { along: 'col', at: 2 } as const
    expect(trouble(fold(sheet({ stars: [star(1, 1)], holes: [{ col: 2, row: 1 }] }), crease))).toHaveLength(1)
    expect(trouble(fold(sheet({ stars: [star(1, 1), star(2, 1, 'blue')] }), crease))).toHaveLength(2)
    expect(trouble(fold(sheet({ stars: [star(1, 1)], holes: [{ col: 2, row: 2 }] }), crease))).toEqual([])
  })

  it('shows where stars will meet, but not where that goes wrong', () => {
    const crease = { along: 'col', at: 2 } as const
    const stars = [star(1, 1), star(2, 1), star(4, 4)]
    expect(meetings(sheet({ stars }), crease)).toEqual([star(2, 1, 'gold', 2)])
    expect(meetings(sheet({ stars, holes: [{ col: 1, row: 1 }] }), crease)).toEqual([])
  })

  it('shows where stars line up, but not if they already were in a row, or meet', () => {
    const crease = { along: 'col', at: 2 } as const
    expect(linedUp(sheet({ stars: [star(1, 1), star(2, 4)] }), crease)).toEqual([[{ col: 2, row: 1 }, { col: 2, row: 4 }]])
    expect(linedUp(sheet({ stars: [star(1, 1), star(2, 4, 'blue')] }), crease)).toEqual([])
    expect(linedUp(sheet({ stars: [star(1, 1), star(1, 4)] }), crease)).toEqual([])
    expect(linedUp(sheet({ stars: [star(1, 1), star(2, 1)] }), crease)).toEqual([])
  })

  it('is green when it brings stars together or into line, but not if a black hole gets one', () => {
    const stars = [star(1, 1), star(2, 3)]
    expect(greenFolds(sheet({ stars }))).toEqual([{ along: 'col', at: 2 }])
    expect(greenFolds(sheet({ stars, holes: [{ col: 2, row: 1 }] }))).toEqual([])
    expect(greenFolds(sheet({ stars: [star(1, 1), star(1, 3)] }))).toEqual([])
  })

  it('covers only squares that something lands on', () => {
    const covered = [0, 1, 2, 3, 4].filter((col) => isCovered(sheet(), { along: 'col', at: 2 }, { col, row: 0 }))
    expect(covered).toEqual([2, 3])
  })

  it('is done when each color is one star, in two different squares', () => {
    expect(isSolved(sheet({ stars: [star(1, 1), star(2, 1, 'blue')] }))).toBe(true)
    expect(isSolved(sheet({ stars: [star(1, 1), star(1, 1, 'blue')] }))).toBe(false)
  })
})

it('helps more with every map he loses', () => {
  const triesWithHint = (lost: number) => [0, 1, 2].filter((used) => showsHint(lost, used)).length
  expect([0, 1, 2, 3, 9].map(triesWithHint)).toEqual([0, 1, 2, 3, 3])
})
