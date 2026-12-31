import { afterEach, beforeEach, expect, it } from 'vitest'
import { places } from '../content/places'
import type { Prize } from '../content/place'
import { freshProgress } from '../save/progress'
import { save } from '../save/save'
import { keepRun, LEVELS_FOR, mostStarsAt, nextStarAt, runAt, starsAfter, starsAt, winStarsAt } from './puzzleStars'

// Any place does, so this one borrows some levels.
const id = 'moon'
const puzzle: Prize = places[id].puzzle
const { levels } = puzzle

beforeEach(() => {
  Object.assign(save, freshProgress())
  puzzle.levels = ['easy', 'harder', 'hardest']
})
afterEach(() => void (puzzle.levels = levels))

it('starts with no stars, and goes for one more each time', () => {
  expect([starsAt(id), nextStarAt(id), mostStarsAt(id)]).toEqual([0, 1, 3])
  for (const stars of [1, 2, 3]) {
    expect(winStarsAt(id, stars)).toBe(true)
    expect([starsAt(id), nextStarAt(id)]).toEqual([stars, Math.min(3, stars + 1)])
  }
})

it('keeps his best', () => {
  winStarsAt(id, 2)
  expect(winStarsAt(id, 1)).toBe(false)
  expect(starsAt(id)).toBe(2)
})

it('offers one star more than he just played for, whatever he has won before', () => {
  for (const won of [0, 1, 2, 3]) {
    save.stars[id] = won
    expect([1, 2, 3].map((stars) => starsAfter(id, stars))).toEqual([2, 3, undefined])
  }
})

it('gives one star for a prize he earned before there were stars', () => {
  save.earned.push(puzzle.reward)
  expect([starsAt(id), nextStarAt(id)]).toEqual([1, 2])
})

it('has only one star where a puzzle has no levels', () => {
  puzzle.levels = undefined
  expect([mostStarsAt(id), nextStarAt(id)]).toEqual([1, 1])
})

it('goes on with a long run where he left it, for each number of stars', () => {
  expect(runAt(id, 2)).toBe(0)
  keepRun(id, 2, 3)
  keepRun(id, 3, 6)
  expect([runAt(id, 2), runAt(id, 3), runAt('mars', 2)]).toEqual([3, 6, 0])
})

it('starts a run from the beginning again once he has won it', () => {
  keepRun(id, 2, 4)
  keepRun(id, 3, 1)
  winStarsAt(id, 2)
  expect([runAt(id, 2), runAt(id, 3)]).toEqual([0, 1])
})

it('always starts the short run for one star from the beginning', () => {
  keepRun(id, 1, 2)
  expect(runAt(id, 1)).toBe(0)
})

it('starts over if the saved run makes no sense', () => {
  for (const done of [-1, 1.5, LEVELS_FOR[2], 'x' as unknown as number]) {
    keepRun(id, 2, done)
    expect(runAt(id, 2)).toBe(0)
  }
})

it('works the same for a puzzle at another star', () => {
  expect([starsAt('alphaCentauri'), nextStarAt('alphaCentauri'), mostStarsAt('alphaCentauri')]).toEqual([0, 1, 3])
  keepRun('alphaCentauri', 2, 3)
  expect(runAt('alphaCentauri', 2)).toBe(3)
  winStarsAt('alphaCentauri', 2)
  expect([starsAt('alphaCentauri'), runAt('alphaCentauri', 2)]).toEqual([2, 0])
})
