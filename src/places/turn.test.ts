import { MathUtils, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { latLon } from '../world/worlds'
import { Turn } from './turn'

const PIXELS_AROUND = (Math.PI * 2) / 0.006
const degreesApart = (a: Vector3, b: Vector3) => MathUtils.radToDeg(a.angleTo(b))
const drag = (turn: Turn, dx: number, dy: number, steps = 100) => {
  for (let i = 0; i < steps; i++) turn.drag(dx / steps, dy / steps, false)
}

it('starts with the chosen side in front', () => {
  expect(degreesApart(new Turn(latLon(0, -95)).middle, latLon(5.7, -95))).toBeLessThan(0.1)
})

it.each([1, -1])('goes all the way around, over both poles, without getting stuck (%i)', (way) => {
  const turn = new Turn(latLon(0, 40))
  const start = turn.middle
  drag(turn, 0, (way * PIXELS_AROUND) / 2)
  expect(degreesApart(turn.middle, start)).toBeGreaterThan(179)
  drag(turn, 0, (way * PIXELS_AROUND) / 2)
  expect(degreesApart(turn.middle, start)).toBeLessThan(1)
})

it('follows his finger even when the world is upside down', () => {
  const turn = new Turn(latLon(0, 0))
  drag(turn, 0, PIXELS_AROUND / 2)
  const spot = turn.middle
  drag(turn, 50, 0)
  expect(spot.applyQuaternion(turn.now).x).toBeGreaterThan(0.2)
})

it('brings any spot to the middle', () => {
  for (const spot of [latLon(90, 0), latLon(-90, 0), latLon(20, 170), latLon(0, 180)]) {
    const turn = new Turn(latLon(0, 0))
    turn.toward(spot)
    for (let i = 0; i < 180; i++) turn.update(1 / 60, false)
    expect(degreesApart(turn.middle, spot)).toBeLessThan(0.1)
  }
})

describe('spinning by itself', () => {
  const wait = (turn: Turn, seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) turn.update(1 / 60, true)
  }
  const moved = (turn: Turn, act: () => void) => {
    const before = turn.middle
    act()
    return degreesApart(turn.middle, before)
  }

  it('stops while he touches it, and goes on after', () => {
    const turn = new Turn(latLon(0, 0))
    turn.held = true
    expect(moved(turn, () => wait(turn, 2))).toBe(0)
    turn.held = false
    expect(moved(turn, () => wait(turn, 2))).toBeGreaterThan(5)
  })
  it('keeps going after a flick, but not if he stops before letting go', () => {
    const spinAfter = (pause: number) => {
      const turn = new Turn(latLon(0, 0))
      turn.held = true
      turn.drag(20, 0, true)
      wait(turn, pause)
      turn.held = false
      return moved(turn, () => wait(turn, 1))
    }
    expect(spinAfter(0)).toBeGreaterThan(40)
    expect(spinAfter(0.5)).toBeLessThan(5)
  })
})

it('knows which way to go to a spot he cannot see yet', () => {
  const turn = new Turn(latLon(0, 40))
  // East is on the right and north is up, also for spots around the edge.
  expect(Math.cos(turn.wayTo(latLon(5, 100)))).toBeGreaterThan(0.95)
  expect(Math.cos(turn.wayTo(latLon(5, -70)))).toBeLessThan(-0.95)
  expect(Math.sin(turn.wayTo(latLon(80, 40)))).toBeGreaterThan(0.95)
})
