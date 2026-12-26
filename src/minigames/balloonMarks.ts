import { Color, InstancedMesh, Matrix4, MeshPhysicalMaterial, Quaternion, Vector3, type BufferGeometry } from 'three'

const FORWARD = new Vector3(0, 0, 1)

interface Look {
  size: number
  color: string
  /** How long it is, if not as long as it is wide. */
  long?: number
  /** Turned this far, against the clock. */
  turn?: number
}

/** Many copies of one shape, put down again in every frame. */
export class Marks {
  readonly mesh: InstancedMesh
  private readonly m = new Matrix4()
  private readonly q = new Quaternion()
  private readonly scale = new Vector3()
  private readonly tint = new Color()

  constructor(shape: BufferGeometry, most: number) {
    this.mesh = new InstancedMesh(shape, new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.5 }), most)
    this.mesh.setColorAt(0, this.tint)
    this.mesh.frustumCulled = false
    this.clear()
  }

  clear(): void {
    this.mesh.count = 0
  }

  add(at: Vector3, { size, color, long = size, turn = 0 }: Look): void {
    const { mesh } = this
    this.m.compose(at, this.q.setFromAxisAngle(FORWARD, turn), this.scale.set(long, size, size))
    mesh.setColorAt(mesh.count, this.tint.set(color))
    mesh.setMatrixAt(mesh.count++, this.m)
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true
  }
}
