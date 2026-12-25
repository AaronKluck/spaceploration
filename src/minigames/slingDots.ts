import { InstancedMesh, MeshBasicMaterial, Object3D, SphereGeometry } from 'three'
import { near, type Point } from './slingGravity'

const MOST = 160
const holder = new Object3D()

/** A dotted line. */
export class Dots {
  readonly mesh: InstancedMesh<SphereGeometry, MeshBasicMaterial>

  /** With `fade`, the dots get smaller toward the end. */
  constructor(
    color: string,
    private readonly size: number,
    private readonly gap: number,
    private readonly fade: boolean,
    opacity = 1,
  ) {
    this.mesh = new InstancedMesh(new SphereGeometry(1, 12, 8), new MeshBasicMaterial({ color, transparent: opacity < 1, opacity }), MOST)
    this.mesh.frustumCulled = false
    this.mesh.raycast = () => undefined
    this.mesh.count = 0
  }

  color(color: string): void {
    this.mesh.material.color.set(color)
  }

  hide(): void {
    this.mesh.count = 0
  }

  show(path: Point[]): void {
    const spots: Point[] = []
    let since = 0
    for (let i = 1; i < path.length && spots.length < MOST; i++) {
      since += near(path[i], path[i - 1])
      if (since < this.gap) continue
      since = 0
      spots.push(path[i])
    }
    spots.forEach(({ x, y }, i) => {
      holder.position.set(x, y, 0)
      holder.scale.setScalar(this.size * (this.fade ? 1.15 - (0.75 * i) / spots.length : 1))
      holder.updateMatrix()
      this.mesh.setMatrixAt(i, holder.matrix)
    })
    this.mesh.count = spots.length
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
