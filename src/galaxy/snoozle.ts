import { Group, IcosahedronGeometry, MathUtils, Mesh, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { grainByPlace, paint, solid } from '../world/paint'
import { roughen } from '../world/terrain'

type Mood = 'asleep' | 'happy' | 'running'

const HOP = 0.42

/** A made-up fuzzy animal that naps all day. About 1.2 wide, on y = 0, and it looks at us. */
export class Snoozle {
  readonly group = new Group()
  private readonly body = new Group()
  private readonly shut: Mesh
  private readonly open: Mesh
  private mood: Mood = 'asleep'
  private time = Math.random() * 9
  private left = 0
  /** Where it naps, and where it is going, from left to right. */
  private home = 0
  private goal = 0

  constructor() {
    const fur = solid(once('snoozle-fur', furShape), paint('#a9dcec', 'cloth'))
    const ears = solid(once('snoozle-ears', () => pair((side) => new SphereGeometry(0.17, 20, 14).scale(0.8, 1.9, 0.5).rotateZ(side * -0.75).translate(side * 0.42, 1.02, 0))), paint('#6fb1d4', 'cloth'))
    const pale = solid(once('snoozle-pale', paleShape), paint('#f7ead2', 'cloth'))
    const nose = solid(once('snoozle-nose', () => new SphereGeometry(0.075, 16, 12).scale(1.2, 0.85, 0.8).translate(0, 0.5, 0.7)), '#e86a9a')
    this.shut = solid(once('snoozle-shut', () => pair((side) => new TorusGeometry(0.095, 0.026, 8, 16, Math.PI).rotateZ(Math.PI).rotateX(-0.3).translate(side * 0.23, 0.68, 0.615))), '#2b1d57')
    this.open = solid(once('snoozle-open', () => pair((side) => new SphereGeometry(0.085, 16, 12).translate(side * 0.23, 0.67, 0.56))), '#2b1d57')
    this.body.add(fur, ears, pale, nose, this.shut, this.open)
    for (const small of [ears, pale, nose, this.shut, this.open]) small.castShadow = false
    this.group.add(this.body)
    this.feel('asleep')
  }

  place(x: number, z: number, y = 0): void {
    this.home = this.goal = x
    this.group.position.set(x, y, z)
  }

  /** It wakes up and hops for joy. */
  cheer(seconds: number): void {
    this.left = seconds
    this.feel('happy')
  }

  /** It runs off to the nearer side, without stopping. */
  run(): void {
    this.feel('running')
    this.goal = Math.sign(this.home || 1) * 13
  }

  comeBack(): void {
    if (this.goal === this.home) return
    this.feel('running')
    this.goal = this.home
    this.group.position.x = Math.sign(this.home || 1) * 9
  }

  private feel(mood: Mood): void {
    this.mood = mood
    this.shut.visible = mood === 'asleep'
    this.open.visible = !this.shut.visible
  }

  update(dt: number): void {
    this.time += dt
    const { position, rotation } = this.group
    if (this.mood === 'asleep') {
      const breath = calm.matches ? 0 : Math.sin(this.time * 1.8) * 0.035
      this.body.scale.set(1 - breath * 0.5, 0.94 + breath, 1)
      this.body.position.y = 0
      rotation.y = MathUtils.damp(rotation.y, 0, 5, dt)
      return
    }
    const hop = Math.abs(Math.sin(this.time * 7.5))
    this.body.position.y = hop * HOP * (calm.matches ? 0.2 : 1)
    this.body.scale.set(1.06 - hop * 0.1, 0.9 + hop * 0.14, 1)
    if (this.mood === 'happy') {
      this.left -= dt
      if (this.left <= 0) this.feel('asleep')
      return
    }
    const far = this.goal - position.x
    rotation.y = MathUtils.damp(rotation.y, Math.sign(far) * 1.2, 8, dt)
    const step = dt * 6.5
    if (Math.abs(far) > step) return void (position.x += Math.sign(far) * step)
    position.x = this.goal
    if (this.goal === this.home) this.feel('asleep')
  }
}

const pair = (make: (side: number) => BufferGeometry): BufferGeometry => mergeGeometries([-1, 1].map(make))

function furShape(): BufferGeometry {
  const lump = roughen(new IcosahedronGeometry(0.6, 14), 0.045, 9)
  return grainByPlace(lump.scale(1.06, 0.84, 0.94).translate(0, 0.5, 0), 0.8)
}

/** Its muzzle and feet. */
const paleShape = (): BufferGeometry =>
  mergeGeometries([
    new SphereGeometry(0.2, 20, 14).scale(1.35, 0.85, 0.8).translate(0, 0.41, 0.5),
    ...[-1, 1].map((side) => new SphereGeometry(0.15, 16, 12).scale(1, 0.62, 1.4).translate(side * 0.26, 0.09, 0.4)),
  ])
