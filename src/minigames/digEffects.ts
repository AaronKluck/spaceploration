import { MathUtils, Vector3, type Color, type Object3D, type Scene } from 'three'
import { calm } from '../core/engine'
import { Puffs } from '../world/effects'
import { GAS_HOLES } from './digBlocks'
import { DigRocks } from './digRocks'

const FIRE = ['#ffd23e', '#ff7a1a', '#e8402f', '#5a5560']
const GAS = ['#ffffff', '#dfe9f2']
const GRAVITY = 9
/** Seconds that gas keeps shooting up out of a broken gas block. */
const JET = 0.7
const SHAKE = 0.5

/** A random number from -size to size. */
const spread = (size: number): number => (Math.random() - 0.5) * 2 * size

/** Everything that flies around while digging: rocks, smoke, gas, and the astronaut. */
export class DigEffects {
  private readonly puffs = new Puffs(180)
  private readonly rocks = new DigRocks()
  private readonly home: Vector3
  private readonly jetFrom = new Vector3()
  private jetLeft = 0
  private shakeLeft = 0
  private toss = { speed: 0, age: 0 }
  /** The astronaut flops over when the drill runs out. */
  fainted = false
  /** 0 is standing, 1 is flat on the ground. */
  private lying = 0
  private buddyMoves = false

  constructor(
    scene: Scene,
    private readonly buddy: Object3D,
  ) {
    this.home = buddy.position.clone()
    scene.add(this.puffs.mesh, this.rocks.mesh)
  }

  throwRocks(from: Vector3, color: Color, count: number, size = 1): void {
    this.rocks.throw(from, color, count, size)
  }

  dust(at: Vector3, count: number, soil: string): void {
    this.puffs.burst(at, count, 1.6, 0.4, [soil, '#ffffff'], 0.8)
  }

  glitter(at: Vector3, color: string): void {
    this.puffs.burst(at, 12, 2.4, 0.2, [color, '#ffffff'], 0.9)
  }

  /** Ice that melted away. */
  steam(at: Vector3): void {
    this.puffs.burst(at.setZ(0.5), 5, 1.4, 0.5, GAS, 0.9)
  }

  /** The drill gives up. */
  fizzle(): void {
    this.puffs.burst(this.home, 14, 2, 0.5, ['#5a5560', '#8a8590'], 1.2)
    this.fainted = true
  }

  /** A few sparkles, for a hint. */
  twinkle(at: Vector3, color: string): void {
    this.puffs.burst(at.setZ(0.7), 2, 1, 0.16, [color, '#ffffff'], 0.7)
  }

  bang(at: Vector3): void {
    this.puffs.burst(at.setZ(0.6), 26, 6, 0.9, FIRE, 0.9)
    this.shakeLeft = SHAKE
    this.throwBuddy(3.5)
  }

  /** A little puff from one of the holes in a gas block. */
  wisp(at: Vector3): void {
    const hole = GAS_HOLES[Math.floor(Math.random() * GAS_HOLES.length)]
    this.puffs.add(at.add(hole.at), new Vector3(spread(0.15), 0.7, 0.5), hole.r * 1.6, 1.1)
  }

  jet(from: Vector3): void {
    this.jetFrom.copy(from)
    this.jetLeft = JET
    this.throwBuddy(5.5)
  }

  private throwBuddy(speed: number): void {
    this.puffs.burst(this.home, 8, 2, 0.4, GAS, 0.8)
    this.toss = { speed, age: 0 }
  }

  /** Big throws also send the astronaut tumbling over the hole and back. */
  private moveBuddy(dt: number, cheer: number): void {
    this.toss.age += dt
    const { speed, age } = this.toss
    const part = (age * GRAVITY) / (2 * speed)
    const flying = part < 1
    const tumble = flying && speed > 5
    this.buddy.position.y = this.home.y + (flying ? speed * age * (1 - part) : cheer + 0.3 * this.lying)
    this.buddy.position.x = this.home.x + (tumble ? Math.sin(part * Math.PI) * 1.2 : 0)
    this.lying = MathUtils.damp(this.lying, this.fainted ? 1 : 0, 7, dt)
    this.buddy.rotation.z = tumble ? -part * Math.PI * 2 : -1.5 * this.lying
  }

  /** How far to move the camera this frame, to shake it. */
  shake(): number {
    return calm.matches ? 0 : spread(this.shakeLeft * 0.25)
  }

  /** True while something is moving that throws a shadow. */
  get moving(): boolean {
    return this.buddyMoves || this.rocks.throwShadows
  }

  /** `cheer` is how high the astronaut is jumping for joy. */
  update(dt: number, cheer: number): void {
    this.shakeLeft = Math.max(0, this.shakeLeft - dt)
    if (this.jetLeft > 0) {
      this.jetLeft -= dt
      for (const color of GAS) this.puffs.add(this.jetFrom, new Vector3(spread(0.8), 6 + Math.random() * 4, 1.5), 0.6, 0.9, color)
    }
    const { x, y } = this.buddy.position
    this.moveBuddy(dt, cheer)
    this.buddyMoves = Math.hypot(this.buddy.position.x - x, this.buddy.position.y - y) > 0.0001
    this.rocks.update(dt)
    this.puffs.update(dt)
  }
}
