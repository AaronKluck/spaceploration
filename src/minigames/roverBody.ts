import { MathUtils, Vector3, type Group, type Scene } from 'three'
import { Puffs } from '../world/effects'
import { rover, type Rover } from '../world/rover'
import type { Pose, Trip } from './roverRules'
import { angleOf, HELP, standOf } from './roverStage'

/** How brightly its eyes shine. */
const AWAKE = 1.4
/** Anything higher than this is a hop, not a slope. */
const HOP = 0.3

/** The rover's model, and everything it can do with its body. It does not know why. */
export class RoverBody {
  private readonly model: Rover
  readonly look: Group
  readonly head: Group
  readonly puffs = new Puffs(160)
  trip!: Trip

  constructor(
    scene: Scene,
    private readonly dust: string,
    solar: boolean,
  ) {
    this.model = rover(solar)
    this.look = this.model.group
    this.head = this.model.head
    this.look.rotation.order = 'YXZ'
    scene.add(this.look, this.puffs.mesh)
  }

  /** Stands still and upright, wide awake. */
  stand(pose: Pose): void {
    this.look.position.copy(this.spotOf(pose))
    this.look.rotation.set(0, angleOf(pose), 0)
    this.head.rotation.set(0, 0, 0)
    this.sag(0)
  }

  /** Where it stands on a square, on top of the hill if there is one. */
  spotOf(pose: Pose): Vector3 {
    return standOf(this.trip, pose)
  }

  /** A spot this far in front of it. */
  ahead(far: number): Vector3 {
    const turn = this.look.rotation.y
    return this.look.position.clone().add(new Vector3(Math.sin(turn) * far, 0, Math.cos(turn) * far))
  }

  /** The same, but higher or lower. */
  above(far: number, up: number): Vector3 {
    return this.ahead(far).add(new Vector3(0, up, 0))
  }

  /** Turns the wheels. The two sides go different ways when it turns on the spot. */
  spin(left: number, dt: number, right = left): void {
    this.model.wheels.forEach((wheel, i) => (wheel.rotation.x += (i < 3 ? left : right) * dt))
  }

  bounce(up: number): void {
    this.model.body.position.y = up
  }

  /** From 0, wide awake, to 1, out of power. */
  sag(tired: number): void {
    this.model.eyes.emissiveIntensity = AWAKE * (1 - tired)
    this.head.rotation.x = tired * 0.6
    this.bounce(-0.05 * tired)
  }

  kickUpDust(at: Vector3, count: number, speed: number, size: number): void {
    this.puffs.burst(at, count, speed, size, [this.dust, '#ffe3c8'], 0.8)
  }

  glitter(at: Vector3, color: string): void {
    this.puffs.burst(at, 14, 2.2, 0.22, [color, '#ffffff'], 0.9)
  }

  /** Sunlight fills up its battery. */
  soakUpSun(): void {
    this.puffs.burst(this.above(0, 0.5), 18, 1.6, 0.2, ['#ffd23e', '#fff3b0'], 1)
  }

  /** The plan arrives: a ring of light around its head. */
  listen(): void {
    const top = this.above(0, 1.05)
    for (let i = 0; i < 16; i++) {
      const turn = (i / 16) * Math.PI * 2
      this.puffs.add(top, new Vector3(Math.cos(turn), 0.1, Math.sin(turn)).multiplyScalar(1.4), 0.14, 0.6, HELP)
    }
  }

  /** Drops in from above, and bounces once. `t` goes from 0 to 1. */
  dropIn(t: number): void {
    this.look.position.y += t < 0.6 ? (1 - (t / 0.6) ** 2) * 3 : Math.sin(((t - 0.6) / 0.4) * Math.PI) * 0.18
  }

  /** Part of the way from one square to the next. `t` goes from 0 to 1. */
  between(from: Pose, to: Pose, t: number): void {
    const [a, b] = [this.spotOf(from), this.spotOf(to)]
    const down = a.y - b.y
    this.look.position.copy(a).lerp(b, t)
    // It rolls to the edge of a ledge first, and then drops.
    if (down > HOP) this.look.position.y = a.y - down * MathUtils.smoothstep(t, 0.4, 0.75)
    this.look.rotation.y = angleOf(from) + MathUtils.lerp(0, turnBetween(from, to), t)
    this.look.rotation.x = Math.sin(t * Math.PI) * down * 1.6
  }
}

/** The short way around, so it never spins the long way. */
function turnBetween(from: Pose, to: Pose): number {
  const right = (to.facing - from.facing + 4) % 4
  return (right === 3 ? 1 : -right) * (Math.PI / 2)
}
