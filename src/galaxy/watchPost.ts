import { CylinderGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, type Vector3 } from 'three'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'
import { chairs } from './chairs'
import { LaterMachine } from './laterMachine'
import { flat, GOLD, line, STONE } from './postParts'
import { sail } from './sail'

/** How far the floor goes. */
const FLOOR = 4.6
/** Where the machine stands. */
const MACHINE: [number, number] = [0.25, -1.7]

/** Somebody built this, long ago: a round floor that hangs on a golden sail, in the light of the star at `sun`. Its top is at y = 0. */
export function watchPost(sun: Vector3, inFront = false): { group: Group; machine: LaterMachine } {
  const machine = new LaterMachine()
  machine.group.position.set(MACHINE[0], 0, MACHINE[1])
  const group = new Group().add(floor(), sail(sun, FLOOR - 0.12, inFront), machine.group, ...chairs())
  return { group, machine }
}

function floor(): Group {
  const plate = solid(once('post-floor', () => new LatheGeometry(line([0, -1.9], [0.5, -1.7], [0.9, -0.95], [FLOOR - 0.7, -0.42], [FLOOR, -0.24], [FLOOR, -0.04], [FLOOR - 0.06, 0], [0, 0]), 72)), paint(STONE, 'rock'))
  const inlay = [1.15, 2.5, 3.9].map((far) => flat(solid(once(`post-inlay-${far}`, () => new TorusGeometry(far, 0.035, 6, 90)), paint(GOLD, 'metal'))))
  const rays = Array.from({ length: 9 }, (_, i) => {
    const ray = solid(once('post-ray', () => new CylinderGeometry(0.028, 0.028, 1.32, 6).rotateZ(Math.PI / 2).translate(3.2, 0, 0)), paint(GOLD, 'metal'))
    ray.rotation.y = (i / 9) * Math.PI * 2
    return ray
  })
  const lamps = Array.from({ length: 18 }, (_, i) => {
    const lamp = new Mesh(once('post-lamp', () => new SphereGeometry(0.085, 12, 8)), once('post-lamp-paint', () => new MeshBasicMaterial({ color: '#7dffe8', toneMapped: false })))
    lamp.position.set(Math.cos((i / 18) * Math.PI * 2) * (FLOOR - 0.12), 0.05, Math.sin((i / 18) * Math.PI * 2) * (FLOOR - 0.12))
    return lamp
  })
  return new Group().add(plate, ...inlay, ...rays, ...lamps)
}
