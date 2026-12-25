import { Group } from 'three'
import { partModel } from '../builder/rocketModel'

const WIDTH = 0.5
const HEIGHT = 0.85

/** Two big tanks on top of a world of radius 1. */
export function fuelStop(): Group {
  const group = new Group()
  group.position.y = 0.94
  for (const [i, kind] of (['iceFuel', 'oxygen'] as const).entries()) {
    const tank = partModel(kind)
    tank.scale.set(WIDTH, HEIGHT, WIDTH)
    tank.position.x = (i - 0.5) * 0.5
    group.add(tank)
  }
  return group
}
