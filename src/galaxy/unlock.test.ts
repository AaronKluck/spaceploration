import { beforeEach, expect, it } from 'vitest'
import { JAR_LINES } from '../content/galaxyLines'
import { WARP_DRIVE } from '../content/place'
import { starlight } from '../content/starlight'
import { stops, type StopId } from '../content/stops'
import { freshProgress } from '../save/progress'
import { save } from '../save/save'
import { canWarpTo, nextJarAt } from './unlock'

const all = Object.keys(stops) as StopId[]

beforeEach(() => void Object.assign(save, freshProgress(), { earned: [WARP_DRIVE] }))

it('always knows where to win the next jar while a star is too far away, and that jar helps', () => {
  while (all.some((id) => !canWarpTo(id))) {
    const next = nextJarAt()!
    expect(canWarpTo(next)).toBe(true)
    expect(JAR_LINES).toHaveProperty(next)
    save.earned.push(starlight(next).reward)
  }
  expect(save.earned.length).toBeLessThanOrEqual(all.length)
})
