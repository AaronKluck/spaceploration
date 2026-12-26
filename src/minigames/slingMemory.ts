import { Group, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry } from 'three'
import { Dots } from './slingDots'
import { nearMiss, whyMissed, type Level } from './slingGravity'
import { pulledBack } from './slingProbe'
import type { Memory } from './slingRules'

const MISSED = '#ff9a2b'
const HIT = '#79e88f'

/** His last throw at this gate, so that he can do better on purpose: orange for a miss, green for a hit. */
export class LastThrow {
  readonly group = new Group()
  private readonly paint = new MeshBasicMaterial()
  private readonly trail = new Dots(MISSED, 0.055, 0.32, false, 0.85)
  /** Where he had pulled the probe to. */
  private readonly pull = new Mesh(new TorusGeometry(0.3, 0.035, 10, 40), this.paint)
  /** Where a moving gate was when the probe came closest, and where the probe was. */
  private readonly gate = new Mesh(new TorusGeometry(1, 0.045, 10, 72), this.paint)
  private readonly probe = new Mesh(new SphereGeometry(0.16, 20, 16), this.paint)

  constructor() {
    this.group.add(this.trail.mesh, this.pull, this.gate, this.probe)
  }

  show(level: Level, last?: Memory): void {
    this.group.visible = !!last
    if (!last) return
    const { flight, shot } = last
    const color = flight.end === 'gate' ? HIT : MISSED
    this.paint.color.set(color)
    this.trail.color(color)
    this.trail.show(flight.path)
    const { x, y } = pulledBack(level.from, shot)
    this.pull.position.set(x, y, 0)
    this.showGate(level, last)
  }

  /** Not if he missed the blue ring, because then that is what he should look at. */
  private showGate(level: Level, { flight }: Memory): void {
    this.gate.visible = this.probe.visible = !!level.orbit && whyMissed(level, flight).ring === 'gate'
    const { step, where } = nearMiss(level, flight)
    this.gate.position.set(where.x, where.y, 0)
    this.gate.scale.setScalar(where.r)
    this.probe.position.set(flight.path[step].x, flight.path[step].y, 0)
  }
}
