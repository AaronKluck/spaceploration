import { Group, LatheGeometry, MathUtils, SphereGeometry, TorusGeometry, type Object3D } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'
import { DARK, GOLD, line, TEAL } from './postParts'
import { star } from './star'

/** Three rings that turn around a tiny star. Whoever used it could see what comes later. */
export class LaterMachine {
  readonly group = new Group()
  private readonly rings = [1.02, 0.84, 0.66].map(ring)
  private readonly core = star(['#8a1a06', '#e2491a', '#ffa35c'])
  /** From 0 to 1. */
  busy = 0
  private speed = 0

  constructor() {
    const foot = solid(once('later-foot', () => new LatheGeometry(line([0, 0], [0.62, 0], [0.6, 0.1], [0.3, 0.2], [0.13, 0.45], [0.16, 0.6], [0, 0.6]), 32)), paint(DARK, 'metal'))
    const all = new Group().add(this.core, ...this.rings)
    all.position.y = 1.68
    this.group.add(foot, all)
  }

  update(dt: number): void {
    this.speed = MathUtils.damp(this.speed, this.busy, 1.6, dt)
    const turn = dt * (calm.matches ? 0.1 : 0.35 + this.speed * 7)
    this.rings.forEach((ring, i) => {
      ring.rotation.x += turn * [0.6, -0.9, 1.2][i]
      ring.rotation.y += turn * [0.8, 0.7, -1][i]
    })
    this.core.scale.setScalar(0.26 * (1 + this.speed * 0.25))
  }
}

/** Four beads sit on each ring. */
function ring(far: number, i: number): Object3D {
  const [color, other] = i % 2 ? [TEAL, GOLD] : [GOLD, TEAL]
  const mesh = solid(once(`later-ring-${i}`, () => new TorusGeometry(far, 0.055, 10, 72)), paint(color, 'metal'))
  for (const turn of [0, 1, 2, 3].map((n) => (n * Math.PI) / 2)) {
    const bead = solid(once('later-bead', () => new SphereGeometry(0.1, 14, 10)), paint(other, 'metal'))
    bead.position.set(Math.cos(turn) * far, Math.sin(turn) * far, 0)
    mesh.add(bead)
  }
  mesh.rotation.set(i * 0.9, i * 1.1 + 0.3, 0)
  return mesh
}
