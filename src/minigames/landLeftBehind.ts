import { BoxGeometry, CylinderGeometry, Group, MathUtils, Mesh, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ALIEN_METAL, shining } from '../world/kuiper/ruinsBuilt'
import { paint, solid } from '../world/paint'

/** What somebody left at the ruins. It says that they were here, but nothing about what they looked like. */
export function leftBehind(ringX: number): Group {
  const near = new Group().add(table(), toy())
  // In front of the stones, and in the picture after he lands. A tall screen has room below the lander, a wide one beside it.
  const isTall = innerHeight > innerWidth
  near.position.set(ringX + (isTall ? 0.9 : 3.2), 0, isTall ? 4.6 : 2.3)
  near.scale.setScalar(isTall ? 0.62 : 0.7)
  return new Group().add(gate(), near)
}

/** The giant gate, far behind the cliff and half buried, with its ring of pillars. */
function gate(): Group {
  const pillars = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + 0.2
    const tall = 17 + 5 * Math.sin(i * 7.3)
    return new CylinderGeometry(0.9, 1.7, tall, 6).translate(0, tall / 2 - 1, 0).rotateZ(i === 5 ? 0.5 : 0.05 * Math.sin(i * 3)).translate(Math.cos(a) * 27, 0, Math.sin(a) * 15)
  })
  const g = new Group().add(
    solid(mergeGeometries([new TorusGeometry(13, 2, 16, 80).translate(0, 7, 0), ...pillars])!, paint(ALIEN_METAL, 'metal')),
    new Mesh(new TorusGeometry(10.8, 0.4, 8, 80).translate(0, 7, 0), shining('#58f3ff')),
  )
  g.position.set(-26, 0, -78)
  g.rotation.y = 0.3
  return g
}

/** A round table with three cups. One chair is giant, and one is tiny. */
function table(): Group {
  const chair = (size: number, x: number) => {
    const parts: BufferGeometry[] = [new BoxGeometry(1, 0.14, 1).translate(0, 0.9, 0), new BoxGeometry(1, 1.3, 0.14).translate(0, 1.6, -0.43)]
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(new BoxGeometry(0.13, 0.9, 0.13).translate(lx * 0.42, 0.45, lz * 0.42))
    return mergeGeometries(parts)!.scale(size, size, size).rotateY(x < 0 ? 0.7 : -0.7).translate(x, 0, -0.35)
  }
  const cups = [[0.42, 0.12, 0.3], [-0.1, 0.32, 0.17], [-0.45, -0.05, 0.1]].map(([x, z, size]) => new CylinderGeometry(size * 0.6, size * 0.45, size * 1.2, 20).translate(x, 1.17 + size * 0.6, z))
  return new Group().add(
    solid(mergeGeometries([new CylinderGeometry(0.95, 0.95, 0.12, 40).translate(0, 1.1, 0), new CylinderGeometry(0.14, 0.4, 1.1, 16).translate(0, 0.55, 0)])!, paint(ALIEN_METAL, 'metal')),
    solid(mergeGeometries([chair(1.3, 1.8), chair(0.42, -1.25)])!, '#b48cf0'),
    solid(mergeGeometries(cups)!, '#ffb23e'),
  )
}

/** A spinning top that somebody forgot. */
function toy(): Mesh {
  const parts = [new SphereGeometry(0.26, 24, 16).scale(1, 0.62, 1), new CylinderGeometry(0.04, 0.04, 0.34, 10).translate(0, 0.26, 0), new CylinderGeometry(0.01, 0.13, 0.22, 16).rotateX(Math.PI).translate(0, -0.2, 0)]
  const top = solid(mergeGeometries(parts.map((part) => part.toNonIndexed()))!, '#ff5fa2')
  top.position.set(-0.75, 0.22, 0.95)
  top.rotation.z = MathUtils.degToRad(-58)
  return top
}
