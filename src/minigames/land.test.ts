import { describe, expect, it } from 'vitest'
import { places } from '../content/places'
import { FIELD_EDGE, newRockField, RING, smashRocks } from './landRocks'
import { jumpOff, Landing } from './landRules'

const FRAME = 1 / 60

/** Plays one whole try, and tells how it ended and how long it took. */
function play(landing: Landing, brake: (l: Landing) => boolean) {
  for (let seconds = 0; seconds < 90; seconds += FRAME) {
    if (brake(landing) !== landing.firing) landing.press(!landing.firing)
    const news = landing.update(FRAME)
    if (news === 'landed' || news === 'tooFast') return { news, seconds }
  }
  return { news: 'never', seconds: 90 }
}

const never = () => false
/** Slows down near the ground, like someone watching the bar. */
const careful = (l: Landing) => l.height < 9 && l.speed > l.safeSpeed * 0.7
const wait = (l: Landing, news: string) => {
  for (let i = 0; i < 6000; i++) if (l.update(FRAME) === news) return
  throw new Error(`never: ${news}`)
}

describe.each(Object.values(places))('landing on $name', ({ land, world }) => {
  const start = () => new Landing(land.gravity, world.air)

  it('works for someone who slows down', () => {
    expect(play(start(), careful).news).toBe('landed')
  })

  it('bounces someone who never slows down, then lets them try again from the top', () => {
    const landing = start()
    expect(play(landing, never).news).toBe('tooFast')
    wait(landing, 'again')
    expect(landing.height).toBe(26)
  })

  it('gets easier until even doing nothing works', () => {
    const landing = start()
    let misses = 0
    while (play(landing, never).news === 'tooFast') {
      misses++
      wait(landing, 'again')
    }
    expect(misses).toBeLessThan(6)
  })
})

describe('landing', () => {
  it('opens the parachute when asked, or by itself if he forgets', () => {
    const [asked, forgot] = [new Landing(2.6, true), new Landing(2.6, true)]
    expect(asked.press(true)).toBeUndefined()
    while (asked.height > 20) asked.update(FRAME)
    expect(asked.press(true)).toBe('chuteGood')
    wait(forgot, 'chuteLate')
    expect(forgot.height).toBeGreaterThan(14)
  })

  it('stays a game where there is almost no gravity', () => {
    expect(play(new Landing(0.02, false), never)).toMatchObject({ news: 'tooFast' })
    const { news, seconds } = play(new Landing(0.02, false), careful)
    expect(news).toBe('landed')
    expect(seconds).toBeLessThan(20)
  })

  it('never lets the engine push him back into space', () => {
    const landing = new Landing(0.02, false)
    landing.press(true)
    for (let i = 0; i < 6000; i++) landing.update(FRAME)
    expect(landing.height).toBeLessThan(26)
    landing.press(false)
    expect(play(landing, careful).seconds).toBeLessThan(20)
  })
})

describe('rocks', () => {
  const fields = Array.from({ length: 200 }, () => newRockField())
  const clearAt = (field: (typeof fields)[number], x: number) => !smashRocks(structuredClone(field), x, 0)

  it('leave a clear ring, and cover everything else, including the way straight down', () => {
    for (const field of fields) {
      expect(clearAt(field, field.ring)).toBe(true)
      expect(clearAt(field, field.start)).toBe(false)
      for (let x = -FIELD_EDGE + 1; x < FIELD_EDGE - 1; x += 0.1) {
        if (Math.abs(x - field.ring) > RING) expect(clearAt(field, x)).toBe(false)
      }
    }
  })

  it('smash, so the same spot is clear next time', () => {
    for (const field of fields) {
      expect(smashRocks(field, field.start, 0)).toBe(true)
      expect(clearAt(field, field.start)).toBe(true)
    }
  })

  it.each(Object.values(places))('can be missed by steering to the ring on $name', ({ land, world }) => {
    for (let i = 0; i < 50; i++) {
      const field = newRockField()
      const landing = new Landing(land.gravity, world.air, field)
      landing.steerTo = field.ring
      expect(play(landing, careful).news).toBe('landed')
      expect(Math.abs(landing.x - field.ring)).toBeLessThan(0.3)
    }
  })

  it('never stop someone who does not steer: the second try lands where the rocks were', () => {
    for (const { land, world } of Object.values(places)) {
      const landing = new Landing(land.gravity, world.air, newRockField())
      wait(landing, 'hitRock')
      wait(landing, 'again')
      expect(play(landing, careful).news).toBe('landed')
    }
  })

  it('can also be hit from the side', () => {
    const field = newRockField(() => 0.9)
    const landing = new Landing(0.8, false, field)
    const tall = field.rocks.find((r) => r.tall > 4)!
    landing.press(true)
    while (landing.height > 4) landing.press(landing.update(FRAME) === undefined && landing.speed > 2)
    landing.steerTo = tall.x
    wait(landing, 'hitRock')
    expect(tall.smashed).toBe(true)
    expect(landing.height).toBeGreaterThan(1)
  })
})

describe('jumping', () => {
  const height = ({ speed, pull }: { speed: number; pull: number }) => speed ** 2 / 2 / pull
  const seconds = ({ speed, pull }: { speed: number; pull: number }) => (2 * speed) / pull

  it('is as high as real gravity allows', () => {
    expect(height(jumpOff(1))).toBeCloseTo(0.49, 2)
    expect(height(jumpOff(1 / 6))).toBeCloseTo(0.49 * 6, 1)
    expect(height(jumpOff(0.025))).toBeCloseTo(0.49 * 40, 0)
  })

  it('never takes ages', () => {
    expect(seconds(jumpOff(1 / 6))).toBeCloseTo(3.8, 1)
    expect(seconds(jumpOff(0.025))).toBeCloseTo(8)
  })
})
