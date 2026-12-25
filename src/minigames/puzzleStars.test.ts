import { afterEach, beforeEach, expect, it } from 'vitest'
import { places } from '../content/places'
import type { Prize } from '../content/place'
import { freshProgress, save } from '../save/save'
import { mostStarsAt, nextStarAt, starsAt, winStarsAt } from './puzzleStars'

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

it('gives one star for a prize he earned before there were stars', () => {
  save.earned.push(puzzle.reward)
  expect([starsAt(id), nextStarAt(id)]).toEqual([1, 2])
})

it('has only one star where a puzzle has no levels', () => {
  puzzle.levels = undefined
  expect([mostStarsAt(id), nextStarAt(id)]).toEqual([1, 1])
})
