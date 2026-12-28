import { CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, Vector2, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'

/** A black tree with round roofs, one above the other, to catch the light of two suns. About as high as it has roofs. */
export class Pagoda {
  readonly group = new Group()
  private time = Math.random() * 9
  private shaken = 0

  constructor(roofs: number) {
    const tree = new Mesh(once(`pagoda-${roofs}`, () => treeShape(roofs)), once('pagoda-skin', () => new MeshPhysicalMaterial({ color: '#15131d', roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.35 })))
    tree.castShadow = tree.receiveShadow = true
    this.group.add(tree)
  }

  shake(): void {
    this.shaken = 1
  }

  update(dt: number): void {
    this.time += dt
    this.shaken = Math.max(0, this.shaken - dt * 0.5)
    const wind = calm.matches ? 0 : 0.012
    this.group.children[0].rotation.z = Math.sin(this.time * 0.9) * wind + Math.sin(this.time * 9) * this.shaken * 0.07
  }
}

function treeShape(roofs: number): BufferGeometry {
  const high = roofs * 0.9
  const trunk = new CylinderGeometry(0.05, 0.13, high + 0.1, 10, 6).translate(0, high / 2, 0)
  // A little crooked, and wider at the bottom.
  const p = trunk.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getY(i) * 1.3) * 0.05)
  return mergeGeometries([trunk, ...Array.from({ length: roofs }, (_, i) => roof(1 - (i / roofs) * 0.55).translate(Math.sin((i + 1) * 1.17) * 0.05, (i + 1) * 0.9, 0))])
}

/** Thin, and hanging down a little at its wavy rim. */
function roof(size: number): BufferGeometry {
  const points = [[0.001, 0.16], [0.2, 0.13], [0.5, 0.05], [0.74, -0.06], [0.84, -0.17], [0.78, -0.13], [0.48, -0.01], [0.001, 0.06]]
  const shape = new LatheGeometry(points.map(([r, y]) => new Vector2(r * size, y * size)), 40)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 7) * 0.05 * Math.hypot(p.getX(i), p.getZ(i)) ** 2)
  shape.computeVertexNormals()
  return shape
}
