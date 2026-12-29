import { describe, expect, it } from 'vitest'
import type { DrumSong } from '../content/stops'
import { SONGS } from '../content/trappist1'
import { dice } from './dice'
import { beatsOf, darkness, drumsAt, drumsIn, DRUMS, EVERY, firstFor, fits, isWon, placed, wrongBeats } from './drumBoard'
import { deal, openingOf, ways, type Song } from './drumDeal'
import { careful, fitter, guesser, mostDots, thinker, wins, type Player } from './drumPlayers'

const TRIES = 3
const ALL = SONGS.flatMap((songs, star) => songs.map((rules, i) => ({ star: star + 1, number: i + 1, rules })))

/** Finding a good song takes the longest, so every player gets the same ones. */
const dealt = new Map(ALL.map(({ rules }) => [rules, once(() => songsOf(rules))]))
function songsOf(rules: DrumSong): Song[] {
  const random = dice(3)
  return Array.from({ length: 200 }, () => deal(rules, random))
}
function once<T>(make: () => T): () => T {
  let made: T | undefined
  return () => (made ??= make())
}

/** How often a player gets a song right before the tries are gone. */
function winRate(rules: DrumSong, player: Player, tries = TRIES, games = 1200): number {
  const [random, songs] = [dice(7), dealt.get(rules)!()]
  return Array.from({ length: games }, (_, i) => songs[i % songs.length]).filter((song) => wins(song, player, tries, random)).length / games
}
const run = (star: number, player: Player, tries?: number): number => SONGS[star - 1].reduce((chance, rules) => chance * winRate(rules, player, tries), 1)

describe.each(ALL)('song $number for star $star', ({ rules }) => {
  it('is dealt fairly, and only one way is right', () => {
    for (const song of dealt.get(rules)!()) {
      expect(ways(song)).toEqual([song.answer])
      expect([drumsIn(song.answer).length, song.tray.length]).toEqual([rules.play, rules.play + (rules.extra ?? 0)])
      if (rules.twice !== undefined) expect(Math.max(...song.dark)).toBe(rules.twice ? 2 : 1)
      expect(song.seen.filter((circles) => circles === undefined).length).toBe(rules.hidden ?? 0)
      // The spot is one circle too many, and never behind a flare.
      const extra = song.seen.flatMap((circles, beat) => (circles === undefined || circles === song.dark[beat] ? [] : [circles - song.dark[beat]]))
      expect(extra).toEqual(rules.spot ? [1] : [])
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

describe('more stars', () => {
  it('are never won by guessing', () => expect(Math.max(run(2, guesser), run(3, guesser))).toBeLessThan(0.001))

  it('are seldom won without thinking ahead', () => {
    expect(run(2, fitter)).toBeLessThan(0.45)
    expect(run(3, careful)).toBeLessThan(0.05)
  })

  it('let someone win a song with two stars now and then who turns any planet until it fits', () => {
    for (const rules of SONGS[1]) expect(winRate(rules, fitter, 1)).toBeGreaterThan(0.2)
  })

  it('let someone who starts with the most dots win two stars, but not three', () => {
    for (const rules of SONGS[1]) expect(winRate(rules, mostDots)).toBeGreaterThan(0.65)
    expect(run(3, mostDots)).toBeLessThan(0.05)
  })

  it('let someone who looks one step ahead win two stars', () => {
    for (const rules of SONGS[1]) expect(winRate(rules, careful)).toBeGreaterThan(0.65)
  })

  it('can always be won by thinking, on the first try', () => {
    for (const rules of [...SONGS[1], ...SONGS[2]]) expect(winRate(rules, thinker, 1, 200)).toBe(1)
  })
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
