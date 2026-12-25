import { MathUtils, Vector3 } from 'three'
import { expect, it } from 'vitest'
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
