import { CylinderGeometry, Group, MathUtils, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { PlaceId, World } from '../content/places'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { COLORS, drum, paint, solid } from '../world/paint'
import { boulder, heightAt, stones, terrain, type Terrain } from '../world/terrain'
import { shiny } from './mirrorModels'

/** The Sun is behind the far wall and very low, so its light never gets down to the floor. */
export const SUN = new Vector3(-1.2, 1.9, -9)
/** The floor is flat out to here. Then the wall goes up to the rim. */
const FLAT = 4.3
const RIM = 6.9
const HIGH = 2.3

const CRATERS = [[10.5, -8, 1.7], [-11, -4, 1.3], [-9, -13, 2.2], [3, -15, 2.4], [12, 4, 1.5], [-11, 6, 1.8]]

function wall(x: number, z: number): number {
  const r = Math.hypot(x, z)
  const height = MathUtils.smoothstep(r, FLAT, RIM) * HIGH - MathUtils.smoothstep(r, RIM, RIM + 4) * HIGH * 0.6
  // The ground makes everything flatter near the middle. This cancels it.
  return height / Math.max(0.05, MathUtils.smoothstep(r, FLAT, FLAT * 2.6))
}

const land = (world: World): Terrain => ({
  soil: world.ground,
  rock: world.rock,
  craters: CRATERS.map(([x, z, r]) => ({ x, z, r })),
  hills: wall,
  flat: FLAT,
  width: 90,
  detail: quality.light ? 130 : 240,
})

export const groundAt = (world: World, x: number, z: number): number => heightAt(land(world), x, z)

/** A crater so deep that its floor is always in the dark, with bright sunlight around it. */
export const darkCrater = (id: PlaceId, world: World): Group =>
  once(`mirror-crater-${id}-${quality.light}`, () => {
    const place = (at: Vector3) => {
      const r = FLAT + 0.7 + Math.random() ** 1.4 * 14
      const a = Math.random() * Math.PI * 2
      at.set(Math.cos(a) * r, 0, Math.sin(a) * r)
      at.y = groundAt(world, at.x, at.z)
    }
    const ground = terrain(land(world))
    // The wall keeps the floor in the dark.
    ground.castShadow = true
    return new Group().add(ground, stones(140, world.rock, place, boulder(quality.light ? 3 : 6)))
  })

/** Where sunlight hits the dish, and where it leaves the box below it, seen from the foot of the mast. */
export const DISH = new Vector3(0, 1.25, 0)
export const LAMP = new Vector3(0, 0.3, 0.1)

/** A shiny dish on a mast, up in the sunlight. It sends the light down into a box with a shutter. */
export function sunCatcher(): { body: Group; shutter: Group } {
  const body = new Group()
  const steel = paint(COLORS.steel, 'metal')
  const dish = new Group().add(
    solid(new CylinderGeometry(0.46, 0.46, 0.05, 40), paint(COLORS.yellow)),
    solid(new CylinderGeometry(0.4, 0.4, 0.07, 40), shiny()),
  )
  dish.position.copy(DISH)
  // Halfway between the low Sun and straight down.
  dish.rotation.x = -2.45
  body.add(
    dish,
    solid(new CylinderGeometry(0.05, 0.07, 1.2, 16).translate(0.3, 0.6, -0.15), steel),
    solid(new CylinderGeometry(0.03, 0.03, 0.4, 12).rotateZ(Math.PI / 2).translate(0.16, 1.18, -0.15), steel),
    solid(new RoundedBoxGeometry(0.74, 0.5, 0.42, 4, 0.08).translate(0, 0.3, -0.12), COLORS.white),
    solid(drum(0.24, 0, 0.1).rotateX(Math.PI / 2).translate(0, 0.3, 0.06), paint(COLORS.yellow)),
    solid(new RoundedBoxGeometry(0.84, 0.1, 0.52, 3, 0.03).translate(0, 0.05, -0.12), paint(COLORS.dark, 'metal')),
  )
  const shutter = new Group()
  for (const side of [-1, 1]) {
    const door = solid(new RoundedBoxGeometry(0.21, 0.4, 0.05, 3, 0.015), paint(COLORS.red))
    door.position.set(side * 0.105, 0.3, 0.2)
    door.userData.side = side
    shutter.add(door)
  }
  body.add(shutter)
  return { body, shutter }
}

/** 0 is closed, 1 is open. */
export function openShutter(shutter: Group, amount: number): void {
  for (const door of shutter.children) door.position.x = (door.userData.side as number) * (0.105 + amount * 0.22)
}
