import { CylinderGeometry, Group, SphereGeometry, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { COLORS, drum, paint, solid } from './paint'

/** Where the ropes meet the load, below the middle of the bag. */
const DROP = 0.72

export interface Balloon {
  group: Group
  /** The part with the gas in it. Change its scale to fill or empty it. */
  bag: Group
}

/** A big shiny balloon, about 0.9 wide, with something hanging from it. The top of the load is at y = 0. */
export function balloon(load: Object3D, band = COLORS.red): Balloon {
  const bag = new Group().add(
    solid(once(`balloon-bag-${quality.light}`, puffyBag), COLORS.white),
    solid(once('balloon-band', () => drum(0.452, -0.05, 0.09, 0.03)), band),
    solid(once('balloon-cap', () => new SphereGeometry(0.455, 48, 12, 0, Math.PI * 2, 0, 0.42)), band),
  )
  bag.position.y = DROP
  const ropes = solid(once('balloon-ropes', makeRopes), paint(COLORS.metal, 'metal'))
  return { group: new Group().add(bag, ropes, load), bag }
}

/** Puffed out between the seams, and narrower at the bottom. */
function puffyBag(): SphereGeometry {
  const shape = quality.light ? new SphereGeometry(0.45, 48, 24) : new SphereGeometry(0.45, 96, 48)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const seam = Math.abs(Math.sin(Math.atan2(z, x) * 6)) ** 0.5
    const around = (0.965 + 0.035 * seam) * (y < 0 ? 1 - 0.35 * (y / 0.45) ** 2 : 1)
    p.setXYZ(i, x * around, y < 0 ? y * 1.12 : y, z * around)
  }
  shape.computeVertexNormals()
  return shape
}

const makeRopes = () =>
  mergeGeometries(
    [0, 1, 2, 3].map((i) =>
      new CylinderGeometry(0.008, 0.008, 0.4, 6).rotateZ(-0.62).translate(0.13, 0.17, 0).rotateY((i + 0.5) * (Math.PI / 2)),
    ),
  )
