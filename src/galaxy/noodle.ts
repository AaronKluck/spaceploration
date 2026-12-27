import { BufferAttribute, BufferGeometry, Mesh, Vector3, type Material } from 'three'

/** A tube whose middle line can change on every frame, for legs and feelers. */
export class Noodle {
  readonly mesh: Mesh
  private readonly line: Vector3[]
  private readonly along = new Vector3()
  private readonly side = new Vector3()
  private readonly up = new Vector3()
  private readonly out = new Vector3()

  /** `radius` goes from 0, the start, to 1, the end. */
  constructor(private readonly rings: number, private readonly sides: number, private readonly radius: (t: number) => number, material: Material) {
    this.line = Array.from({ length: rings + 1 }, () => new Vector3())
    this.mesh = new Mesh(emptyTube(rings, sides), material)
    this.mesh.castShadow = true
    this.mesh.frustumCulled = false
  }

  /** `at` puts the point for each `t` from 0 to 1 into `out`. */
  bend(at: (t: number, out: Vector3) => void): void {
    this.line.forEach((point, i) => at(i / this.rings, point))
    this.side.set(1, 0, 0)
    for (let i = 0; i <= this.rings; i++) this.wrap(i)
    const { position, normal } = this.mesh.geometry.attributes
    position.needsUpdate = normal.needsUpdate = true
  }

  /** One ring of points around the line. */
  private wrap(i: number): void {
    const { line, rings, sides, along, side, up, out } = this
    const { position, normal } = this.mesh.geometry.attributes
    along.subVectors(line[Math.min(rings, i + 1)], line[Math.max(0, i - 1)]).normalize()
    side.addScaledVector(along, -side.dot(along)).normalize()
    up.crossVectors(along, side)
    const r = this.radius(i / rings)
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2
      out.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a))
      const n = i * (sides + 1) + j
      normal.setXYZ(n, out.x, out.y, out.z)
      position.setXYZ(n, line[i].x + out.x * r, line[i].y + out.y * r, line[i].z + out.z * r)
    }
  }
}

function emptyTube(rings: number, sides: number): BufferGeometry {
  const count = (rings + 1) * (sides + 1)
  const uv = new Float32Array(count * 2)
  const index: number[] = []
  for (let n = 0; n < count; n++) {
    const [i, j] = [Math.floor(n / (sides + 1)), n % (sides + 1)]
    uv.set([j / sides, i / rings], n * 2)
    if (i < rings && j < sides) index.push(n, n + 1, n + sides + 1, n + 1, n + sides + 2, n + sides + 1)
  }
  const shape = new BufferGeometry().setAttribute('uv', new BufferAttribute(uv, 2)).setIndex(index)
  for (const name of ['position', 'normal']) shape.setAttribute(name, new BufferAttribute(new Float32Array(count * 3), 3))
  return shape
}
