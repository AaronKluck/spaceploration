import { Vector3, type Object3D } from 'three'
import type { Puffs } from '../world/effects'
import type { Ending } from './balloonCourse'
import type { BalloonView } from './balloonView'

/** Seconds that a balloon with a hole whizzes around. */
const WHIZZ = 1.7

export interface End {
  how: Ending
  /** Seconds since the ride ended, and where. */
  age: number
  from: Vector3
  /** He is at his ship, and flies home with it. */
  docked: boolean
}

/** How far up something is, some seconds after his ship sets off. */
export const liftOff = (age: number): number => Math.max(0, age - 0.5) ** 2 * 5

/** Moves the balloon the way the ride ended. Says how full its bag is, if that changes. */
export function playEnd({ how, age, from, docked }: End, balloon: Object3D, view: BalloonView, puffs: Puffs): number | undefined {
  if (how === 'storm') return age < WHIZZ ? whizz(age, from, balloon, view.size, puffs) : drop(age - WHIZZ, from, balloon, view)
  if (how === 'hot') return popUp(age, balloon)
  if (docked) {
    balloon.position.x -= Math.min(0.55, age) * view.size
    balloon.position.y += liftOff(age)
  } else balloon.position.x += age * 3.2
  return undefined
}

/** The gas shoots out, and the balloon flies all over the place. */
function whizz(age: number, from: Vector3, { position, rotation }: Object3D, size: number, puffs: Puffs): number {
  const wild = Math.sin((age / WHIZZ) * Math.PI) ** 0.5
  position.set(from.x + Math.sin(age * 7) * 1.5 * wild * size, from.y + Math.sin(age * 11) * 0.55 * wild * size, 0.6)
  rotation.z = Math.sin(age * 9) * 1.4 * wild
  puffs.add(position, new Vector3(-Math.cos(age * 7) * 3, -1, 0), 0.4 * size, 0.7, '#f3ecff')
  return 1 - age * 0.32
}

/** Empty, it falls to the ground. */
function drop(age: number, from: Vector3, { position, rotation }: Object3D, { floor, size }: BalloonView): number {
  position.set(from.x, Math.max(floor + 0.45 * size, from.y - age ** 2 * 12), 0.6)
  rotation.z = 0
  return 0.45
}

/** Hot air shoots up, spinning. */
function popUp(age: number, { position, rotation }: Object3D): number {
  position.y += age ** 2 * 7
  rotation.y = age * 9
  return 1.5
}
