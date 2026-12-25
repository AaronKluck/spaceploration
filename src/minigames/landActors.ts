import { Group, MathUtils, type Raycaster } from 'three'
import { Flame } from '../world/effects'
import { astronaut, parachute } from '../world/props'
import { jumpOff, type Landing } from './landRules'
import { landerModel } from './landScenery'

const CHUTE_SIZE = 1.5
/** The parachute floats off just before the feet come into view. */
const CHUTE_GONE = 7

/** The lander you see: it follows the rules, with fire, a parachute and a tumble when it bounces. */
export class LanderActor {
  readonly group = new Group()
  private readonly flame = new Flame(1.1)
  private readonly chute = parachute()
  private chuteOpen = 0
  private spin = 0
  private tumbled = 0
  private tilt = 0
  private sway = 0
  private clock = 0

  constructor() {
    this.flame.group.position.y = 0.55
    this.chute.position.y = 2.6
    this.group.add(landerModel(), this.flame.group, this.chute)
  }

  openChute(): void {
    this.chuteOpen = 0.01
  }

  tumble(): void {
    this.spin = 3.4
  }

  reset(): void {
    this.chuteOpen = this.spin = this.tumbled = this.sway = 0
  }

  update(landing: Landing, dt: number): void {
    this.clock += dt
    if (landing.hovering) this.sway = Math.sin(this.clock * 1.4) * 0.25
    this.spin *= Math.exp(-0.8 * dt)
    this.tumbled += this.spin * dt
    // It leans into a turn.
    this.tilt = MathUtils.damp(this.tilt, landing.sideSpeed * -0.07, 8, dt)
    this.group.rotation.z = this.tumbled + this.tilt
    this.group.position.set(landing.x + this.sway, landing.height, 0)
    this.flame.power(landing.firing ? 1 : 0)
    this.showChute(landing, dt)
  }

  private showChute({ mode, height }: Landing, dt: number): void {
    if (this.chuteOpen) this.chuteOpen = Math.min(1, this.chuteOpen + dt * 3)
    this.chute.visible = this.chuteOpen > 0 && height > CHUTE_GONE && mode === 'fall'
    this.chute.scale.setScalar(CHUTE_SIZE * Math.max(0.01, this.chuteOpen))
  }
}

/** The astronaut who climbs out after a landing, and jumps when tapped. */
export class Jumper {
  readonly body = astronaut()
  /** How high he is right now. */
  height = 0
  private speed = 0
  private clock = 0
  private readonly leap: ReturnType<typeof jumpOff>

  constructor(weight: number) {
    this.leap = jumpOff(weight)
    this.body.visible = false
  }

  climbOut(x: number): void {
    this.body.visible = true
    this.body.position.set(x + 2.1, 0, 1.6)
  }

  touchedBy = (ray: Raycaster): boolean => this.body.visible && ray.intersectObject(this.body, true).length > 0

  /** False if he is already in the air. */
  jump(): boolean {
    if (this.height > 0) return false
    this.speed = this.leap.speed
    this.height = 0.001
    return true
  }

  /** True at the moment his feet touch the ground again. */
  update(dt: number): boolean {
    this.clock += dt
    this.body.rotation.y = 0.2 + Math.sin(this.clock * 1.2) * 0.25
    if (this.height === 0) return false
    this.speed -= this.leap.pull * dt
    this.height = this.body.position.y = Math.max(0, this.height + this.speed * dt)
    return this.height === 0
  }
}
