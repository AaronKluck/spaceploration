import { CatmullRomCurve3, Group, MathUtils, Quaternion, Scene, Vector3 } from 'three'
import { openSail, openWings, rocketModel } from '../builder/rocketModel'
import { stagesOf, type Design } from '../builder/rules'
import { rumble } from '../core/sound'
import { Flame, Puffs } from '../world/effects'

const SECONDS = 6
const SIZE = 0.3
const ENGINE_OFF_AT = 0.85
const UP = new Vector3(0, 1, 0)

/** The rocket flying from one world to another across the easy map. */
export class Trip {
  readonly rocket = new Group()
  done = false

  /** From 0 to 1. It starts below zero for a short pause before leaving. */
  private t = -0.12
  private puffClock = 0
  private readonly heading = new Vector3()
  private readonly flame = new Flame(0.9)
  private readonly turn = new Quaternion()

  constructor(
    scene: Scene,
    design: Design,
    private readonly path: CatmullRomCurve3,
    private readonly puffs: Puffs,
  ) {
    const top = topStage(design)
    top.group.position.y = this.flame.group.position.y = -top.height / 2
    this.rocket.add(top.group, this.flame.group)
    scene.add(this.rocket)
    this.update(0)
  }

  update(dt: number): void {
    this.t += dt / SECONDS
    const t = MathUtils.clamp(this.t, 0, 1)
    const along = MathUtils.smoothstep(t, 0, 1)
    this.path.getPointAt(along, this.rocket.position)
    this.path.getTangentAt(along, this.heading)
    this.rocket.quaternion.copy(this.turn.setFromUnitVectors(UP, this.heading))
    this.rocket.scale.setScalar(SIZE * (1 - 0.65 * MathUtils.smoothstep(t, 0.75, 1)))
    const burning = t < ENGINE_OFF_AT
    this.flame.power(burning ? 1 : 0)
    rumble(burning ? 0.3 : 0)
    if (burning && t > 0) this.trail(dt)
    this.done = this.t >= 1
  }

  private trail(dt: number): void {
    this.puffClock += dt
    if (this.puffClock < 0.05) return
    this.puffClock = 0
    const behind = this.rocket.position.clone().addScaledVector(this.heading, -0.65)
    this.puffs.add(behind, this.heading.clone().multiplyScalar(-0.4), 0.16 + Math.random() * 0.12, 1.8)
  }
}

/** A curve that lifts off from one world and arrives beside the other. */
export function flightPath(from: Vector3, fromSize: number, to: Vector3, toSize: number): CatmullRomCurve3 {
  const start = from.clone().add(new Vector3(0, fromSize + 0.3, 0.4))
  const end = to.clone().add(new Vector3(-toSize * 0.9, toSize * 0.9, toSize * 0.9))
  // Longer trips arc higher, over the worlds on the way.
  const lift = Math.max(1, from.distanceTo(to) * 0.4 - 0.2)
  const middle = start.clone().lerp(end, 0.5).add(new Vector3(0, lift, 1.4))
  return new CatmullRomCurve3([start, start.clone().add(new Vector3(0.1, 0.9, 0.6)), middle, end])
}

/** Only the top of the rocket makes it this far. */
function topStage(design: Design) {
  const stages = stagesOf(design.stack)
  const stack = stages[stages.length - 1] ?? ['cabin']
  const top = rocketModel({ stack, left: false, right: false, fins: stages.length < 2, shield: design.shield, wings: design.wings, battery: design.battery })
  openWings(top.group, 1)
  openSail(top.group, 0.6)
  return top
}
