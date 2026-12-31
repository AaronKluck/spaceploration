import { beforeEach, expect, it } from 'vitest'
import { freshProgress } from '../save/progress'
import { save } from '../save/save'
import type { Design, StackPart } from './rules'
import { buildFor, loseStar, neatness, winStars } from './stars'

beforeEach(() => void Object.assign(save, freshProgress()))

it('blows out a star for each crash, but always leaves one', () => {
  const build = buildFor('moon')
  const lit = [1, 2, 3, 4].map(() => (loseStar(build), build.lit))
  expect(lit).toEqual([2, 1, 1, 1])
})

it('keeps the best result, and lights every star for the next try', () => {
  const build = buildFor('moon')
  loseStar(build)
  expect(winStars(build, 3)).toBe(2)
  expect(winStars(build, 3)).toBe(3)
  loseStar(build)
  expect(winStars(build, 3)).toBe(2)
  expect(save.builds.moon).toMatchObject({ lit: 3, best: 3 })
  expect(buildFor('mars').best).toBe(0)
})

it('gives more stars to a lighter rocket, unless a crash put them out', () => {
  const rocket = (stack: StackPart[], boosters = false): Design => ({ stack, left: boosters, right: boosters, fins: true })
  const pair: StackPart[] = ['engine', 'fuel', 'oxygen', 'cabin']
  const neatest = rocket(['engine', 'fuel', 'oxygen', 'fuel', 'oxygen', 'cabin'])
  expect(neatness(neatest, neatest)).toBe(3)
  expect(neatness(rocket(pair, true), neatest)).toBe(2)
  expect(neatness(rocket(neatest.stack, true), neatest)).toBe(2)
  expect(neatness(rocket(['engine', 'fuel', 'oxygen', ...neatest.stack.slice(1)], true), neatest)).toBe(1)

  const build = buildFor('moon')
  expect(winStars(build, 2)).toBe(2)
  loseStar(build)
  loseStar(build)
  expect(winStars(build, 2)).toBe(1)
})
