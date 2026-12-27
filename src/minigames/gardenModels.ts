import { ConeGeometry, CylinderGeometry, Group, LatheGeometry, MathUtils, Mesh, MeshPhysicalMaterial, SphereGeometry, Vector2, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { paint } from '../world/paint'
import { boulder } from '../world/terrain'

/** How high each tier of a tree is, so that its shadow falls one square farther than the one of the tier below. */
const TIER = 0.56
const { damp, lerp } = MathUtils

/** A black tree with one round roof for every square its shadow is long. On y = 0. */
export class Pagoda {
  readonly group = new Group()
  private readonly tiers: Mesh[]
  private readonly trunk: Mesh
  private readonly seed: Mesh
  /** From 0, a seed, to 1. */
  grown = 0
  wants = 0

  constructor(readonly long: number) {
    this.trunk = new Mesh(once('pagoda-trunk', () => new CylinderGeometry(0.045, 0.09, 1, 10).translate(0, 0.5, 0)), bark())
    this.tiers = Array.from({ length: long }, () => new Mesh(once('pagoda-roof', roofShape), leaves()))
    this.seed = new Mesh(once('pagoda-seed', () => new SphereGeometry(0.17, 18, 12).scale(1, 0.75, 1).translate(0, 0.1, 0)), bark())
    this.group.add(this.trunk, this.seed, ...this.tiers)
    this.pose()
  }

  update(dt: number): void {
    this.grown = damp(this.grown, this.wants, 7, dt)
    if (Math.abs(this.grown - this.wants) < 0.004) this.grown = this.wants
    this.pose()
  }

  private pose(): void {
    // A small sprout shows how many roofs it will have.
    const tall = lerp(0.3, 1, this.grown)
    this.trunk.scale.set(1, this.long * TIER * tall, 1)
    this.tiers.forEach((tier, i) => {
      tier.position.y = (i + 1) * TIER * tall
      tier.scale.setScalar(lerp(0.36, 1 - (i / 3) * 0.12, this.grown))
    })
  }
}

/** A thin roof that hangs down a little at its rim. */
function roofShape(): BufferGeometry {
  const points = [[0.001, 0.12], [0.12, 0.1], [0.26, 0.05], [0.38, -0.03], [0.43, -0.1], [0.4, -0.08], [0.24, 0.0], [0.001, 0.05]]
  return new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 28)
}

const bark = () => paint('#17141f', 'cloth')
const leaves = () => once('pagoda-leaves', () => new MeshPhysicalMaterial({ color: '#1d1a2b', roughness: 0.4, clearcoat: 0.6, emissive: '#3a1f5c', emissiveIntensity: 0.25 }))

/** Somebody on a square who needs light, or the dark. */
export abstract class Dweller {
  readonly group = new Group()
  protected time = Math.random() * 9
  protected open = 0
  /** How happy it is, from 0 to 1. */
  joy = 0
  private hop = 0

  cheer(): void {
    this.hop = 1
  }

  update(dt: number): void {
    this.time += dt
    this.open = damp(this.open, this.joy, 5, dt)
    this.hop = Math.max(0, this.hop - dt * 0.55)
    this.group.position.y = Math.abs(Math.sin(this.hop * Math.PI * 4)) * this.hop * 0.4
    this.pose()
  }

  protected abstract pose(): void
}

/** It shuts itself up tight in the light. In the dark it opens, and glows. */
export class Glimmer extends Dweller {
  private readonly petals: Group[]
  private readonly core: Mesh
  private readonly glow: MeshPhysicalMaterial

  constructor() {
    super()
    this.glow = new MeshPhysicalMaterial({ color: '#0b6f78', emissive: '#28f0dc', emissiveIntensity: 0, roughness: 0.3 })
    this.core = new Mesh(once('glimmer-core', coreShape), this.glow)
    this.petals = Array.from({ length: 6 }, (_, i) => {
      const hinge = new Group()
      hinge.rotation.y = (i / 6) * Math.PI * 2
      const lean = new Group()
      lean.position.set(0, 0.06, 0.1)
      lean.add(new Mesh(once('glimmer-petal', petalShape), paint('#5b3fc4')))
      hinge.add(lean)
      return lean
    })
    this.group.add(this.core, ...this.petals.map((petal) => petal.parent!))
  }

  protected pose(): void {
    const shiver = this.joy > 0 && this.joy < 1 ? Math.sin(this.time * 17) * 0.03 : 0
    for (const petal of this.petals) petal.rotation.x = this.open * 0.95 + shiver
    this.core.scale.setScalar(0.25 + this.open * (0.8 + Math.sin(this.time * 3) * 0.05))
    this.glow.emissiveIntensity = this.open ** 3 * 2.4
  }
}

/** A curved scale, standing up, that meets the others at the top. */
function petalShape(): BufferGeometry {
  const shape = new SphereGeometry(0.34, 12, 14, Math.PI / 2 - 0.62, 1.24, 0.05, Math.PI * 0.66)
  return shape.scale(1, 1.15, 0.8).translate(0, 0.28, -0.1)
}

/** A ball with stalks, and a light at the end of each. */
const coreShape = (): BufferGeometry =>
  mergeGeometries([
    new SphereGeometry(0.17, 16, 12).translate(0, 0.2, 0),
    ...Array.from({ length: 7 }, (_, i) => {
      const lean = i ? 0.55 : 0
      const turn = (i / 6) * Math.PI * 2
      const [x, z] = [Math.sin(turn) * lean, Math.cos(turn) * lean]
      return [new SphereGeometry(0.055, 10, 8).translate(x * 0.62, 0.62 - lean * 0.2, z * 0.62), new CylinderGeometry(0.012, 0.018, 0.42, 6).translate(0, 0.21, 0).rotateX(Math.atan2(z, 0.8)).rotateZ(-Math.atan2(x, 0.8)).translate(0, 0.22, 0)]
    }).flat(),
  ])

/** A plant with a big golden dish. It stands up in full light, and hangs down in any shadow. */
export class Sundish extends Dweller {
  private readonly head = new Group()

  constructor() {
    super()
    const stem = new Mesh(once('sundish-stem', () => new CylinderGeometry(0.035, 0.06, 0.4, 10).translate(0, 0.2, 0)), paint('#7a2f6d', 'cloth'))
    const dish = new Mesh(once('sundish-dish', dishShape), paint('#ffb300', 'cloth'))
    const heart = new Mesh(once('sundish-heart', () => new SphereGeometry(0.12, 16, 12).translate(0, 0.08, 0)), paint('#e0315f', 'cloth'))
    this.head.position.y = 0.4
    this.head.add(dish, heart)
    this.group.add(stem, this.head)
  }

  protected pose(): void {
    this.head.scale.setScalar(lerp(0.62, 1, this.open))
    this.head.rotation.x = lerp(1.9, 0.35, this.open) + Math.sin(this.time * 1.4) * 0.05
  }
}

const dishShape = (): BufferGeometry =>
  mergeGeometries(Array.from({ length: 9 }, (_, i) => new ConeGeometry(0.1, 0.34, 8).scale(1, 1, 0.35).rotateX(Math.PI / 2 - 0.45).translate(0, 0.1, 0.24).rotateY((i / 9) * Math.PI * 2)))

export function rockModel(): Mesh {
  const mesh = new Mesh(once('garden-rock', () => boulder(6)), paint('#8d7f9c', 'rock'))
  mesh.scale.set(0.42, 0.95, 0.42)
  mesh.position.y = 0.45
  return mesh
}
