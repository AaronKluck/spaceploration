import { beforeEach, expect, it } from 'vitest'
import { freshProgress, save } from '../save/save'
import { buildFor, loseStar, winStars } from './stars'

beforeEach(() => void Object.assign(save, freshProgress()))

it('blows out a star for each crash, but always leaves one', () => {
  const build = buildFor('moon')
  const lit = [1, 2, 3, 4].map(() => (loseStar(build), build.lit))
  expect(lit).toEqual([2, 1, 1, 1])
})

it('keeps the best result, and lights every star for the next try', () => {
  const build = buildFor('moon')
  loseStar(build)
  expect(winStars(build)).toBe(2)
  expect(winStars(build)).toBe(3)
  loseStar(build)
  expect(winStars(build)).toBe(2)
  expect(save.builds.moon).toMatchObject({ lit: 3, best: 3 })
  expect(buildFor('mars').best).toBe(0)
})
