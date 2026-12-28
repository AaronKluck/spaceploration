import { ConeGeometry, CylinderGeometry, Group, MathUtils, Mesh, SphereGeometry, Vector3, type BufferGeometry, type MeshPhysicalMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const RODS = 7
const HORNS = 11
/** Toes on each of its two feet. */
const TOES = 4
/** Half as wide as the arch. */
const WIDE = 0.62

interface Rod {
  hanging: Group
  glow: MeshPhysicalMaterial
  /** How hard it swings, from 1 to 0. */
  swing: number
  wait: number
}

/**
 * A made-up animal that rings, about 1.4 tall, on y = 0: a living arch with glass rods under it, and a glowing ball that
 * runs into them. It mixes an inchworm, a sea slug's glowing horns, the glass threads of a sponge and a gecko's toes.
 */
export class Chimeling {
  readonly group = new Group()
  private readonly arch: Noodle
  private readonly toes: Noodle[]
  private readonly horns: Mesh[]
  private readonly rods: Rod[]
  private readonly ball: Mesh
  private readonly string: Noodle
  private time = Math.random() * 9
  /** The ball goes from one side to the other with every hit. */
  private side = 1
  private at = 1
  private readonly spot = new Vector3()

  constructor(tint = '#39a9ff') {
    const skin = flesh('chimeling-skin', '0.6, 0.9, 1.0', { color: '#ffffff' }, `
      float belly = smoothstep(0.35, 0.65, noise(vec3(vAt.y * 34.0, vAt.x * 3.0, 1.0)));
      diffuseColor.rgb = mix(vec3(0.06, 0.16, 0.42), vec3(0.95, 0.42, 0.62), belly * 0.75);`)
    this.arch = new Noodle(44, 14, (t) => (0.105 + 0.03 * Math.cos((t - 0.5) * 2 * Math.PI) + 0.012 * Math.cos(t * 88)) * Math.sqrt(Math.min(1, Math.min(t, 1 - t) * 110)), skin)
    this.toes = Array.from({ length: TOES * 2 }, () => new Noodle(18, 10, (t) => (0.025 + 0.07 * (1 - t) ** 2 + 0.034 * Math.exp(-(((t - 0.88) / 0.1) ** 2))) * Math.sqrt(1 - t ** 8), skin))
    const horn = flesh(`chimeling-horn-${tint}`, '1.0, 1.0, 1.0', { color: '#ffffff' }, `
      float up = smoothstep(0.0, 0.24, vPart.y);
      diffuseColor.rgb = mix(vec3(0.95, 0.42, 0.62), vec3(1.0, 0.85, 0.4), up);
      totalEmissiveRadiance += vec3(1.0, 0.6, 0.15) * up * up * 0.5;`)
    this.horns = Array.from({ length: HORNS }, () => new Mesh(once('chimeling-horn', hornShape), horn))
    const glass = flesh(`chimeling-glass-${tint}`, '0.8, 1.0, 1.0', { color: tint, emissive: tint, emissiveIntensity: 0.15, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82 })
    this.rods = Array.from({ length: RODS }, (_, i) => {
      const glow = glass.clone()
      const rod = new Mesh(once(`chimeling-rod-${i}`, () => rodShape(0.62 - Math.abs(i - (RODS - 1) / 2) * 0.1)), glow)
      rod.castShadow = true
      return { hanging: new Group().add(rod), glow, swing: 0, wait: 0 }
    })
    this.ball = new Mesh(once('chimeling-ball', ballShape), flesh('chimeling-ball', '1.0, 1.0, 0.7', { color: '#ffd35a', emissive: '#ffae2e', emissiveIntensity: 0.8 }))
    this.string = new Noodle(10, 5, () => 0.012, skin)
    this.group.add(this.arch.mesh, this.string.mesh, this.ball, ...this.toes.map(({ mesh }) => mesh), ...this.horns, ...this.rods.map(({ hanging }) => hanging))
  }

  /** The ball swings to the other side, and the rods ring one after the other. */
  hit(): void {
    this.side = -this.side
    this.rods.forEach((rod, i) => (rod.wait = 0.001 + (this.side > 0 ? i : RODS - 1 - i) * 0.025))
  }

  update(dt: number): void {
    this.time += dt * (calm.matches ? 0.3 : 1)
    this.at = MathUtils.damp(this.at, this.side, 9, dt)
    this.arch.bend((t, out) => this.along(t, out))
    this.toes.forEach((toe, i) => this.stand(toe, i))
    this.horns.forEach((horn, i) => {
      const t = 0.14 + (i / (HORNS - 1)) * 0.72
      this.along(t, horn.position)
      horn.rotation.set(Math.sin(this.time * 1.6 + i) * 0.12 + (i % 2 ? 0.45 : -0.45), 0, (0.5 - t) * 2.7)
      horn.scale.setScalar(0.75 + Math.sin((i / (HORNS - 1)) * Math.PI) * 0.45)
    })
    this.rods.forEach((rod, i) => this.hang(rod, i, dt))
    this.swingBall()
  }

  /** The middle line of the arch. It breathes, and leans a little. */
  private along(t: number, out: Vector3): void {
    const turn = (t - 0.5) * Math.PI
    out.set(Math.sin(turn) * WIDE + Math.cos(turn) * Math.sin(this.time * 0.9) * 0.05, 0.1 + Math.max(0, Math.cos(turn)) ** 0.75 * (1.04 + Math.sin(this.time * 1.7) * 0.02), Math.sin(t * Math.PI * 2) * 0.09)
  }

  private stand(toe: Noodle, i: number): void {
    const foot = i < TOES ? 0 : 1
    const turn = ((i % TOES) - (TOES - 1) / 2) * 0.85 + (foot ? Math.PI / 2 : -Math.PI / 2)
    const lift = Math.max(0, Math.sin(this.time * 1.2 + i * 2.1) - 0.7) * 0.2
    this.along(foot, this.spot)
    const { x, z } = this.spot
    toe.bend((t, out) => out.set(x + Math.sin(turn) * t * 0.26, 0.11 - t * 0.075 + lift * t * t, z + Math.cos(turn) * t * 0.26))
  }

  private hang(rod: Rod, i: number, dt: number): void {
    const isDue = rod.wait > 0 && (rod.wait -= dt) <= 0
    rod.swing = isDue ? 1 : Math.max(0, rod.swing - dt * 1.5)
    this.along(0.27 + (i / (RODS - 1)) * 0.46, rod.hanging.position)
    rod.hanging.position.y -= 0.07
    rod.hanging.rotation.set(Math.sin(rod.swing * 21 + i) * rod.swing * 0.4 + Math.sin(this.time * 1.3 + i) * 0.03, 0, Math.sin(this.time * 1.1 + i * 0.7) * 0.03 + Math.sin(rod.swing * 17) * rod.swing * 0.12)
    rod.glow.emissiveIntensity = 0.15 + rod.swing * 1.3
  }

  /** It hangs on a string in front of the rods. */
  private swingBall(): void {
    this.along(0.5, this.spot)
    const { x, y } = this.spot
    const turn = this.at * 0.62 + Math.sin(this.time * 2.1) * 0.04
    this.string.bend((t, out) => out.set(x + Math.sin(turn) * t * 0.72, y - Math.cos(turn) * t * 0.72, 0.02 + Math.sin(t * Math.PI * 0.5) * 0.15))
    this.ball.position.set(x + Math.sin(turn) * 0.72, y - Math.cos(turn) * 0.72, 0.17)
  }
}

const hornShape = (): BufferGeometry => mergeGeometries([new ConeGeometry(0.036, 0.24, 10, 6).translate(0, 0.17, 0), new SphereGeometry(0.03, 12, 9).translate(0, 0.27, 0)])

/** Six-sided, thicker at its lower end, like a crystal. */
const rodShape = (long: number): BufferGeometry =>
  mergeGeometries([new CylinderGeometry(0.008, 0.008, 0.1, 6).translate(0, -0.03, 0), new CylinderGeometry(0.022, 0.042, long, 6).translate(0, -0.07 - long / 2, 0), new ConeGeometry(0.042, 0.07, 6).rotateX(Math.PI).translate(0, -0.105 - long, 0)]).toNonIndexed()

const ballShape = (): BufferGeometry =>
  mergeGeometries([new SphereGeometry(0.068, 18, 14), ...Array.from({ length: 12 }, (_, i) => {
    const [turn, up] = [i * 2.4, Math.asin(1 - ((i + 0.5) / 12) * 2)]
    return new SphereGeometry(0.02, 8, 6).translate(Math.cos(turn) * Math.cos(up) * 0.072, Math.sin(up) * 0.072, Math.sin(turn) * Math.cos(up) * 0.072)
  })])
