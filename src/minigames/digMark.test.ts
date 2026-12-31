import { expect, it } from 'vitest'
import { hasSideDig } from './digMark'

it('knows where there is a dig next to the puzzle', () => {
  expect((['mars', 'pluto', 'ruins', 'iapetus', 'cancri'] as const).every(hasSideDig)).toBe(true)
  expect((['moon', 'vesta', 'jupiter', 'europa', 'crab'] as const).some(hasSideDig)).toBe(false)
})
