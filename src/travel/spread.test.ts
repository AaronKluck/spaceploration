import { describe, expect, it } from 'vitest'
import { spread, type Box } from './spread'

const room = { width: 390, top: 100, bottom: 680 }
const tag = (x: number, y: number): Box => ({ x, y, width: 100, height: 50 })

/** Pairs of names that cover each other, and names that cover a circle. */
function covered(tags: Box[]): number {
  const names = spread(tags, 26, room)
  const hits = (a: { x: number; y: number }, b: { x: number; y: number }, w: number, h: number) =>
    Math.abs(a.x - b.x) < w && Math.abs(a.y - b.y) < h
  const pairs = names.flatMap((a, i) => names.slice(i + 1).filter((b) => hits(a, b, 99, 49)))
  const circles = names.flatMap((a) => tags.filter((t) => hits(a, t, 59, 34)))
  return pairs.length + circles.length
}

describe('names on the real map', () => {
  it('stay right under their circles when there is room', () => {
    expect(spread([tag(100, 200), tag(280, 400)], 26, room)).toEqual([{ x: 100, y: 246 }, { x: 280, y: 446 }])
  })
  it('move apart when their circles are close together', () => {
    expect(covered([tag(200, 300), tag(215, 310)])).toBe(0)
    expect(covered([tag(200, 300), tag(200, 300)])).toBe(0)
    expect(covered([tag(150, 300), tag(170, 330), tag(200, 310), tag(230, 350), tag(180, 380)])).toBe(0)
  })
  it('stay off buttons', () => {
    const button = { x: 200, y: 250, width: 60, height: 60 }
    const [name] = spread([tag(200, 200)], 26, room, [button])
    expect(Math.abs(name.x - 200) >= 80 || Math.abs(name.y - 250) >= 55).toBe(true)
  })
  it('stay on the screen', () => {
    for (const name of spread([tag(2, 110), tag(388, 675)], 26, room)) {
      expect(name.x).toBeGreaterThanOrEqual(50)
      expect(name.x).toBeLessThanOrEqual(340)
      expect(name.y).toBeGreaterThanOrEqual(125)
      expect(name.y).toBeLessThanOrEqual(655)
    }
  })
})
