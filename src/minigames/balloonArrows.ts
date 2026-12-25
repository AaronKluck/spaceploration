import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshPhysicalMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three'
import { choices, COLS, type Course, type Ride } from './balloonCourse'
import type { BalloonView } from './balloonView'

const [ARROW, HINT] = ['#1f5cf0', '#ffc21f']
/** The same purple as in the counter. */
const GAS = '#7b3fe4'
const MOST = COLS * 6

function many(shape: BufferGeometry, count: number): InstancedMesh {
  const mesh = new InstancedMesh(shape, new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.5 }), count)
  mesh.setColorAt(0, new Color())
  mesh.count = 0
  mesh.frustumCulled = false
  return mesh
}

/** Arrows that show where the wind would take him from here, at every height he can reach. Small dots mark every step. */
export class WindArrows {
  readonly group = new Group()
  private readonly marks = many(new SphereGeometry(0.055, 14, 10), MOST)
  private readonly shafts = many(new CylinderGeometry(0.075, 0.075, 1, 18).rotateZ(-Math.PI / 2), 8)
  private readonly heads = many(new ConeGeometry(0.25, 0.44, 32).rotateZ(-Math.PI / 2), 8)
  private readonly gas = many(new SphereGeometry(0.14, 20, 14), 8)
  private readonly m = new Matrix4()
  private readonly turn = new Quaternion()
  private readonly at = new Vector3()
  private readonly big = new Vector3()
  private readonly color = new Color()
  /** 0 is hidden, 1 is all there. */
  private grown = 0

  constructor() {
    this.group.add(this.marks, this.shafts, this.heads, this.gas)
  }

  /** Without a ride, only the small dots show. */
  update(dt: number, clock: number, view: BalloonView, course: Course, ride?: Ride, hint?: number): void {
    this.grown = ride ? Math.min(1, this.grown + dt * 3) : 0
    for (const mesh of this.all) mesh.count = 0
    this.markSteps(clock, view, course)
    for (const to of ride ? choices(course, ride) : []) {
      this.point(clock, view, ride!.col, to, course.winds[to], to === hint)
      if (to !== ride!.row) this.showGas(view, ride!, to)
    }
    for (const { instanceMatrix, instanceColor } of this.all) instanceMatrix.needsUpdate = instanceColor!.needsUpdate = true
  }

  /** An arrow that grows out of the balloon. Its head stops at the last step. */
  private point(clock: number, view: BalloonView, col: number, row: number, wind: number, hinted: boolean): void {
    const size = view.size * (hinted ? 1.3 + 0.25 * Math.sin(clock * 7) : 1)
    this.color.set(hinted ? HINT : ARROW)
    const tip = (Math.min(wind, COLS - col) + 0.08 * Math.sin(clock * 4)) * this.grown
    view.at(col + tip - 0.12 * size, row, this.at, -0.6)
    this.put(this.heads, size)
    const back = 0.3 * view.size
    const long = Math.max(0.01, tip - back)
    view.at(col + back + long / 2 - 0.2, row, this.at, -0.6)
    this.put(this.shafts, size, long)
  }

  /** One ball of gas for every step up or down. */
  private showGas(view: BalloonView, { col, row }: Ride, to: number): void {
    this.color.set(GAS)
    view.at(col, to - Math.sign(to - row) * 0.5, this.at, 1.2)
    this.put(this.gas, this.grown * view.size)
  }

  private get all(): InstancedMesh[] {
    return [this.marks, this.shafts, this.heads, this.gas]
  }

  /** A small dot wherever a stretch can end, so that he can count ahead. */
  private markSteps(clock: number, view: BalloonView, { winds }: Course): void {
    this.color.set('#fff6dc')
    for (const [row, wind] of winds.entries()) {
      for (let col = 0; col < COLS; col++) {
        view.at(col, row, this.at, -0.9)
        this.put(this.marks, view.size * (1 + 0.35 * Math.max(0, Math.sin(clock * wind * 1.6 - col * 1.6))))
      }
    }
  }

  private put(mesh: InstancedMesh, size: number, long = size): void {
    mesh.setColorAt(mesh.count, this.color)
    mesh.setMatrixAt(mesh.count++, this.m.compose(this.at, this.turn, this.big.set(long, size, size)))
  }
}
