import {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  MeshPhysicalMaterial,
  SphereGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { plastic, solid } from './toy'

/** A striped parachute. Attach it so y = 0 is where the strings meet. */
export function parachute(): Group {
  const g = new Group()
  const wedges = 10
  for (let i = 0; i < wedges; i++) {
    const size = (Math.PI * 2) / wedges
    const wedge = solid(
      new SphereGeometry(1.3, 6, 10, i * size, size, 0, Math.PI / 2.3),
      new MeshPhysicalMaterial({ color: i % 2 ? '#fbf6ea' : '#e8402f', roughness: 0.5, side: DoubleSide }),
    )
    wedge.position.y = 1
    g.add(wedge)
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const rope = solid(new CylinderGeometry(0.012, 0.012, 1.95, 5).translate(0, 0.975, 0), '#fbf6ea')
    rope.rotation.order = 'YXZ'
    rope.rotation.set(0, a, -0.68)
    g.add(rope)
  }
  return g
}

/** A little toy astronaut, about 0.8 tall, standing on y = 0. */
export function astronaut(): Group {
  const g = new Group()
  const white = plastic('#fbf6ea')
  const body = solid(new RoundedBoxGeometry(0.34, 0.34, 0.24, 4, 0.08).translate(0, 0.36, 0), white)
  const pack = solid(new RoundedBoxGeometry(0.28, 0.32, 0.14, 3, 0.05).translate(0, 0.39, -0.17), '#c3c8d6')
  const helmet = solid(new SphereGeometry(0.2, 28, 20).translate(0, 0.68, 0), white)
  const visor = solid(new SphereGeometry(0.16, 24, 16).scale(1, 0.78, 0.6).translate(0, 0.68, 0.11), '#ffb21f')
  const badge = solid(new BoxGeometry(0.14, 0.08, 0.02).translate(0, 0.4, 0.125), '#2f7de1')
  g.add(body, pack, helmet, visor, badge)
  for (const side of [-1, 1]) {
    const arm = solid(new CapsuleGeometry(0.06, 0.16, 4, 12), white)
    arm.position.set(side * 0.23, 0.38, 0.02)
    arm.rotation.z = side * 0.5
    const leg = solid(new CapsuleGeometry(0.075, 0.1, 4, 12), white)
    leg.position.set(side * 0.09, 0.13, 0)
    const boot = solid(new RoundedBoxGeometry(0.15, 0.08, 0.2, 3, 0.03), '#e8402f')
    boot.position.set(side * 0.09, 0.04, 0.02)
    g.add(arm, leg, boot)
  }
  return g
}

export function cloud(): Group {
  const g = new Group()
  for (const [x, y, z, r] of [[0, 0, 0, 1], [-1, -0.2, 0.1, 0.7], [1, -0.15, 0, 0.75], [0.45, 0.35, -0.2, 0.7], [-1.7, -0.4, 0, 0.42], [1.7, -0.38, 0, 0.45]]) {
    const puff = solid(new SphereGeometry(r, 20, 14).translate(x, y, z), '#ffffff')
    puff.castShadow = false
    g.add(puff)
  }
  return g
}
