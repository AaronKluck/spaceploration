import { describe, expect, it } from 'vitest'
import type { DrumSong } from '../content/stops'
import { SONGS } from '../content/trappist1'
import { dice } from './dice'
import { beatsOf, darkness, drumsAt, drumsIn, DRUMS, EVERY, firstFor, fits, isWon, placed, wrongBeats } from './drumBoard'
import { deal, openingOf, ways } from './drumDeal'
import { fitter, guesser, wins, type Player } from './drumPlayers'

const TRIES = 3
const ALL = SONGS.flatMap((songs, star) => songs.map((rules, i) => ({ star: star + 1, number: i + 1, rules })))

/** How often a player gets a song right before the tries are gone. */
function winRate(rules: DrumSong, player: Player, tries = TRIES, games = 3000): number {
  const random = dice(7)
  return Array.from({ length: games }).filter(() => wins(deal(rules, random), player, tries, random)).length / games
}
const run = (star: number, player: Player, tries?: number): number => SONGS[star - 1].reduce((chance, rules) => chance * winRate(rules, player, tries), 1)

describe.each(ALL)('song $number for star $star', ({ rules }) => {
  it('is dealt fairly, and only one way is right', () => {
    const random = dice(3)
    for (let i = 0; i < 200; i++) {
      const song = deal(rules, random)
      expect(ways(song)).toEqual([song.answer])
      expect([drumsIn(song.answer).length, song.tray.length]).toEqual([rules.play, rules.play + (rules.extra ?? 0)])
      expect(Math.max(...song.dark)).toBe(rules.twice ? 2 : 1)
    }
  })

  // The first song is only there to show how it works.
  it.runIf(rules.play > 1)('is seldom won by guessing', () => expect(winRate(rules, guesser)).toBeLessThan(0.3))
})

describe('one star', () => {
  it('is always won by turning planets until they fit', () => {
    for (const rules of SONGS[0]) expect(winRate(rules, fitter, 1)).toBe(1)
  })

  it('is hardly ever won by guessing', () => expect(run(1, guesser)).toBeLessThan(0.02))
})

describe('the rules', () => {
  it('has every planet come around again after its own number of beats', () => {
    expect(DRUMS.map((drum) => beatsOf(drum, 1))).toEqual([[1, 3, 5, 7, 9, 11], [1, 4, 7, 10], [1, 5, 9], [1, 7]])
    expect([firstFor('g', 9), firstFor('g', -1), firstFor('h', 12)]).toEqual([1, 3, 0])
  })

  it('keeps the beats close to the real years, in days', () => {
    // https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1
    const years = { e: 6.101, f: 9.207, g: 12.352, h: 18.773 }
    for (const drum of DRUMS) expect(Math.abs(years[drum] / 3.05 / EVERY[drum] - 1)).toBeLessThan(0.03)
  })

  it('gets darker when two pass at once', () => {
    const state = { f: 0, g: 0 }
    expect(darkness(state)).toEqual([2, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0])
    expect(drumsAt(state, 0)).toEqual(['f', 'g'])
  })

  it('knows what fits, what is wrong, and when it is right', () => {
    const dark = darkness({ f: 0, g: 0 })
    expect([fits(dark, {}, 'g', 0), fits(dark, {}, 'g', 1), fits(dark, { f: 0 }, 'g', 0)]).toEqual([true, false, true])
    expect(wrongBeats(dark, { f: 0 })).toEqual([0, 4, 8])
    expect(isWon(dark, placed({ f: 0 }, 'g', 0))).toBe(true)
    expect(placed({ f: 0, g: 0 }, 'g')).toEqual({ f: 0 })
  })

  it('has some planets on the wheel already after a loss', () => {
    const song = deal({ play: 3, twice: true }, dice(1))
    expect([0, 1, 2].map((helped) => drumsIn(openingOf(song, helped)).length)).toEqual([0, 1, 2])
  })
})
