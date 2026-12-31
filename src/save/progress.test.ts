import { expect, it } from 'vitest'
import { freshProgress, parseProgress } from './progress'

it('starts fresh when there is nothing useful saved', () => {
  for (const text of [null, '', 'not json', 'null', '42', '{"design":3,"earned":"x"}'])
    expect(parseProgress(text)).toEqual(freshProgress())
})

it('keeps what was saved', () => {
  const p = { ...freshProgress(), earned: ['iceFuel' as const], visited: ['moon' as const], runs: { 'mars 2': 3 }, sound: false }
  expect(parseProgress(JSON.stringify(p))).toEqual(p)
})
