import { CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, TorusGeometry } from 'three'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'
import { chairs } from './chairs'
import { LaterMachine } from './laterMachine'
import { flat, GOLD, line, STONE } from './postParts'

/** How far the floor goes. */
const FLOOR = 4.6
/** Where the machine stands. */
const MACHINE: [number, number] = [0.25, -1.7]

/** Somebody built this, long ago: a round floor that hangs on a golden sail. Its top is at y = 0. */
export function watchPost(): { group: Group; machine: LaterMachine } {
  const machine = new LaterMachine()
  machine.group.position.set(MACHINE[0], 0, MACHINE[1])
  const group = new Group().add(floor(), sail(), machine.group, ...chairs())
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

/** A golden bowl as thin as a soap bubble, far above, with ropes down to the floor. */
function sail(): Group {
  const shine = once('post-sail-paint', () => new MeshPhysicalMaterial({ color: '#ffc85a', emissive: '#a34a10', emissiveIntensity: 1.3, metalness: 0.6, roughness: 0.32, side: DoubleSide, transparent: true, opacity: 0.86 }))
  const cloth = new Mesh(once('post-sail', () => new LatheGeometry(line([0.6, 12.4], [3, 12.1], [6, 11.2], [8.4, 9.7], [9.6, 8.2]), 9)), shine)
  // None in front, where he looks in.
  const ropes = [2, 3, 4, 5, 6, 7].map((i) => {
    const a = (i / 9) * Math.PI * 2
    const rope = new Mesh(once('post-rope', () => new CylinderGeometry(0.022, 0.022, 1, 5).translate(0, 0.5, 0)), paint(GOLD, 'metal'))
    const [from, to] = [FLOOR - 0.12, 9.6]
    rope.position.set(Math.sin(a) * from, 0, Math.cos(a) * from)
    rope.rotation.set(0, a, 0)
    rope.rotateX(Math.atan2(to - from, 8.2))
    rope.scale.y = Math.hypot(to - from, 8.2)
    return rope
  })
  return new Group().add(cloth, ...ropes)
}
