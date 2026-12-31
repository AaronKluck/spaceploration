import { expect, it, vi } from 'vitest'
import { secretTaps, sideOf, type Side } from './secretTaps'

function opens(sides: Side[], wait = 400): boolean {
  const open = vi.fn()
  const tap = secretTaps(open)
  sides.forEach((side, i) => tap(side, 5000 + i * wait))
  return open.mock.calls.length > 0
}

it('opens after taps on one end and the other, in turns', () => {
  expect(opens(['left', 'right', 'left', 'right', 'left'])).toBe(true)
  expect(opens(['right', 'left', 'left', 'right', 'left', 'right', 'left'])).toBe(true)
})

it('stays shut for other taps', () => {
  expect(opens(['left', 'right', 'left', 'right'])).toBe(false)
  expect(opens(Array<Side>(20).fill('left'))).toBe(false)
  expect(opens(['left', 'right', 'middle', 'left', 'right', 'left'])).toBe(false)
  expect(opens(['left', 'right', 'left', 'right', 'left'], 3000)).toBe(false)
})

it('knows which end he tapped', () => {
  const box = { left: 100, width: 300 }
  expect([120, 250, 390].map((x) => sideOf(x, box))).toEqual(['left', 'middle', 'right'])
})
