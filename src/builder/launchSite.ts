import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { cloud } from '../world/props'
import { plastic, solid, studs } from '../world/toy'

export const PAD_HEIGHT = 0.3

/** The grassy island with the launch pad. */
export function launchSite(): Group {
  const g = new Group()
  const grass = solid(new CylinderGeometry(15, 15, 0.8, 72).translate(0, -0.4, 0), '#4cb85a')
  const sand = solid(new CylinderGeometry(16.4, 16.8, 0.5, 72).translate(0, -0.55, 0), '#f3d891')
  const sea = new Mesh(new CylinderGeometry(300, 300, 0.1, 64).translate(0, -0.75, 0), new MeshBasicMaterial({ color: '#3fa9e8' }))
  const pad = solid(new CylinderGeometry(2, 2.15, PAD_HEIGHT, 48).translate(0, PAD_HEIGHT / 2, 0), '#c3c8d6')
  const ring = solid(new RingGeometry(1.45, 1.62, 48).rotateX(-Math.PI / 2).translate(0, PAD_HEIGHT + 0.004, 0), '#ffc21f')
  g.add(grass, sand, sea, pad, ring)

  const spots: Vector3[] = []
  for (let x = -14; x <= 14; x += 0.9) {
    for (let z = -14; z <= 14; z += 0.9) {
      const r = Math.hypot(x, z)
      if (r > 2.7 && r < 14.3) spots.push(new Vector3(x, 0.05, z))
    }
  }
  g.add(studs(new CylinderGeometry(0.26, 0.26, 0.12, 14), '#4cb85a', spots))

  // The red tower beside the rocket.
  const tower = new Group()
  const red = plastic('#e8402f')
  for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]])
    tower.add(solid(new BoxGeometry(0.13, 5.6, 0.13).translate(x, 2.8, z), red))
  for (let y = 0.7; y < 5.7; y += 0.8) {
    for (const [w, d, x, z] of [[0.9, 0.1, 0, 0.4], [0.9, 0.1, 0, -0.4], [0.1, 0.9, 0.4, 0], [0.1, 0.9, -0.4, 0]])
      tower.add(solid(new BoxGeometry(w, 0.1, d).translate(x, y, z), '#fbf6ea'))
  }
  tower.add(solid(new BoxGeometry(1.2, 0.2, 1.2).translate(0, 5.7, 0), '#ffc21f'))
  tower.position.set(-3.1, 0, -1.7)
  g.add(tower)

  for (const [x, z, r, color] of [[-9, -10, 3.4, '#3da34c'], [-4.5, -12, 2.6, '#57c465'], [8, -11, 3.8, '#3da34c'], [11, -7, 2.2, '#57c465'], [3.5, -13, 2, '#57c465']] as const)
    g.add(solid(new SphereGeometry(r, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1).translate(x, 0, z), color))

  // Round toy trees.
  for (const [x, z, s] of [[5, -5, 1], [6.4, -4, 0.75], [-6.5, -4.6, 0.95], [7.5, -6.5, 1.15], [-7.8, -3.2, 0.7]]) {
    const tree = new Group()
    tree.add(
      solid(new CylinderGeometry(0.13, 0.17, 0.9, 14).translate(0, 0.45, 0), '#a9714a'),
      solid(new SphereGeometry(0.65, 24, 18).translate(0, 1.35, 0), '#2f9e4f'),
    )
    tree.position.set(x, 0, z)
    tree.scale.setScalar(s)
    g.add(tree)
  }
  const pool = solid(new TorusGeometry(1.1, 0.16, 12, 40).rotateX(Math.PI / 2).translate(5.6, 0.12, 2), '#ff8fb1')
  g.add(pool, solid(new CylinderGeometry(1.05, 1.05, 0.12, 40).translate(5.6, 0.1, 2), '#5cc8f2'))

  for (const [x, y, z, s] of [[-7, 9, -9, 1], [6.5, 12, -11, 1.2], [-4, 19, -8, 1.1], [5, 26, -9, 1.3], [-6, 34, -10, 1.4]]) {
    const c = cloud()
    c.position.set(x, y, z)
    c.scale.setScalar(s)
    g.add(c)
  }
  return g
}
