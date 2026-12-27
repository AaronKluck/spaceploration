import { CatmullRomCurve3, Color, Group, MathUtils, MeshPhysicalMaterial, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { grainByPlace, paint, solid } from '../world/paint'

const FRESH = new Color('#e0315f')
const GRAY = new Color('#6b5560')

/** A made-up plant with a big fluffy head. About 1.7 tall, on y = 0. */
export class Puffletop {
  readonly group = new Group()
  private readonly head = new Group()
  private readonly color: MeshPhysicalMaterial
  private time = Math.random() * 9
  private puff = 0
  private droop = 0
  /** It hangs its head if it gets no light. */
  isSad = false

  constructor() {
    const stem = solid(once('puffletop-stem', stemShape), paint('#5b2a52', 'cloth'))
    // Its own paint, because every plant wilts on its own.
    this.color = paint('#e0315f', 'cloth').clone()
    const fluff = solid(once('puffletop-head', headShape), this.color)
    this.head.position.y = 1.05
    this.head.add(fluff)
    this.group.add(stem, this.head)
  }

  /** Poof! */
  tickle(): void {
    this.puff = 1
  }

  /** The middle of its head. */
  top(out: Vector3): Vector3 {
    return this.head.localToWorld(out.set(0, 0.35, 0))
  }

  update(dt: number): void {
    this.time += dt
    this.puff = Math.max(0, this.puff - dt * 1.6)
    this.droop = MathUtils.damp(this.droop, this.isSad ? 1 : 0, 6, dt)
    const size = 1 + Math.sin(this.puff * Math.PI) * 0.45 - this.droop * 0.22
    this.head.scale.setScalar(size)
    const sway = calm.matches ? 0 : Math.sin(this.time * 1.3) * 0.05
    this.head.rotation.z = sway - this.droop * 1.5
    this.color.color.lerpColors(FRESH, GRAY, this.droop)
  }
}

/** A stem with two leaves that curl up. */
function stemShape(): BufferGeometry {
  const tube = (points: [number, number, number][], r: number) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 14, r, 8)
  return mergeGeometries([
    tube([[0, -0.1, 0], [0.05, 0.4, 0], [-0.02, 0.8, 0], [0, 1.12, 0]], 0.055),
    ...[-1, 1].map((side) => tube([[0, 0.12, 0], [side * 0.28, 0.42, 0.06], [side * 0.5, 0.38, 0.1], [side * 0.48, 0.2, 0.1]], 0.05)),
  ])
}

/** Many soft balls, like a pompom. */
function headShape(): BufferGeometry {
  const count = 34
  const balls = Array.from({ length: count }, (_, i) => {
    // Evenly around the middle.
    const y = 1 - ((i + 0.5) / count) * 2
    const [r, a] = [Math.sqrt(1 - y * y), i * 2.4]
    const size = 0.17 + (i % 3) * 0.018
    return new SphereGeometry(size, ...(quality.light ? ([10, 7] as const) : ([14, 10] as const))).translate(Math.cos(a) * r * 0.36, y * 0.36 + 0.36, Math.sin(a) * r * 0.36)
  })
  return grainByPlace(mergeGeometries([new SphereGeometry(0.36, 16, 12).translate(0, 0.36, 0), ...balls]), 0.5)
}
