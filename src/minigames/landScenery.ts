import { CylinderGeometry, Group, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { solid, studs } from '../world/toy'

export function landerModel(): Group {
  const g = new Group()
  g.add(
    solid(new CylinderGeometry(0.95, 1.05, 0.7, 8).translate(0, 1.05, 0), '#ffc21f'),
    solid(new CylinderGeometry(0.62, 0.8, 0.75, 8).translate(0, 1.75, 0), '#fbf6ea'),
    solid(new SphereGeometry(0.6, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 2.1, 0), '#fbf6ea'),
    solid(new TorusGeometry(0.24, 0.06, 12, 28).translate(0, 1.8, 0.7), '#4a4f5c'),
    solid(new SphereGeometry(0.22, 20, 14).scale(1, 1, 0.4).translate(0, 1.8, 0.69), '#7fe3ff'),
    solid(new CylinderGeometry(0.24, 0.42, 0.34, 24).translate(0, 0.6, 0), '#4a4f5c'),
  )
  for (let i = 0; i < 4; i++) {
    const leg = new Group()
    const strut = solid(new CylinderGeometry(0.06, 0.06, 1.3, 10), '#c3c8d6')
    strut.position.set(1.15, 0.62, 0)
    strut.rotation.z = 0.55
    leg.add(strut, solid(new CylinderGeometry(0.26, 0.3, 0.1, 20).translate(1.5, 0.06, 0), '#e8402f'))
    leg.rotation.y = Math.PI / 4 + (i * Math.PI) / 2
    g.add(leg)
  }
  return g
}

/** Flat ground with knobs, craters and hills, and a ring to land in. */
export function ground(color: string, rock: string): Group {
  const g = new Group()
  g.add(solid(new CylinderGeometry(60, 60, 1, 80).translate(0, -0.5, 0), color))
  const pad = solid(new TorusGeometry(2.3, 0.1, 10, 56).rotateX(Math.PI / 2).translate(0, 0.02, 0), '#ffc21f')
  g.add(pad)
  const spots: Vector3[] = []
  for (let i = 0; i < 260; i++) {
    const a = i * 2.39996
    const r = 3.4 + Math.sqrt(i) * 1.5
    spots.push(new Vector3(Math.cos(a) * r, 0.03, Math.sin(a) * r))
  }
  g.add(studs(new CylinderGeometry(0.32, 0.32, 0.14, 16), color, spots))
  // Craters: a raised ring with a darker floor.
  for (const [x, z, r] of [[-6, -4, 1.8], [6.5, -7, 2.6], [-11, -14, 3.6], [13, -16, 3], [4.6, 3.4, 0.8], [-4.4, 3.2, 0.7], [0, -22, 4.4]]) {
    g.add(
      solid(new TorusGeometry(r, r * 0.17, 12, 44).rotateX(Math.PI / 2).translate(x, 0, z), color),
      solid(new CylinderGeometry(r * 0.94, r * 0.94, 0.08, 40).translate(x, 0.03, z), rock),
    )
  }
  for (const [x, z, s] of [[-20, -30, 7], [-8, -38, 9], [10, -36, 8], [24, -30, 7], [36, -24, 6], [-34, -24, 7]])
    g.add(solid(new SphereGeometry(s, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(x, 0, z), rock))
  return g
}
