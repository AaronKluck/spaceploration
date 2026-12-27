import { CatmullRomCurve3, Group, LatheGeometry, MathUtils, Mesh, MeshPhysicalMaterial, SphereGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const LEGS = 3

/** A made-up animal of glass that lives on hot stones, about 0.9 tall, on y = 0. It has no front. */
export class Glasshopper {
  readonly group = new Group()
  /** Where the little ones sit. */
  readonly back = new Group()
  private readonly top = new Group()
  private readonly hairs: Mesh
  private readonly heart: Mesh
  private readonly legs: Noodle[]
  private time = Math.random() * 9
  /** 1 is squashed flat, and -1 is stretched long. */
  squash = 0

  constructor() {
    this.heart = new Mesh(once('hopper-heart', () => new SphereGeometry(0.15, 16, 12).scale(1, 1.2, 1)), flesh('hopper-heart', '1.0, 0.8, 0.4', { color: '#ff5a2a', emissive: '#ff3d12', emissiveIntensity: 1.3 }))
    this.heart.position.y = 0.02
    this.hairs = new Mesh(once('hopper-hairs', hairs), flesh('hopper-hairs', '0.3, 0.9, 1.0', { color: '#c8fbff', emissive: '#39d5e8', emissiveIntensity: 0.55 }))
    const shell = new Mesh(once('hopper-shell', shellShape), glass())
    shell.castShadow = true
    shell.renderOrder = 2
    this.back.position.y = 0.26
    this.top.add(this.heart, shell, this.hairs, this.back)
    this.legs = Array.from({ length: LEGS }, () => new Noodle(12, 7, (t) => 0.05 - 0.028 * t + 0.02 * Math.exp(-(((t - 0.5) / 0.08) ** 2)), flesh('hopper-legs', '0.3, 0.9, 1.0', { color: '#1c8f9c', roughness: 0.15, clearcoat: 1 })))
    const body = new Group().add(this.top, ...this.legs.map(({ mesh }) => mesh))
    body.scale.setScalar(1.25)
    this.group.add(body)
  }

  update(dt: number): void {
    this.time += dt * (calm.matches ? 0.3 : 1)
    const high = 0.42 - this.squash * 0.2 + Math.sin(this.time * 2.4) * 0.012
    this.top.position.y = high
    this.top.scale.set(1 + this.squash * 0.16, 1 - this.squash * 0.18, 1 + this.squash * 0.16)
    this.hairs.rotation.y = Math.sin(this.time * 0.7) * 0.25
    this.heart.scale.setScalar(1 + Math.max(0, Math.sin(this.time * 5)) * 0.14)
    this.legs.forEach((leg, i) => {
      const turn = ((i + 0.25) / LEGS) * Math.PI * 2
      const [knee, foot] = [0.46 + this.squash * 0.1, Math.max(0.1, 0.34 + this.squash * 0.1)]
      leg.bend((t, out) => {
        const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t]
        const far = a * 0.14 + b * knee + c * foot
        out.set(Math.sin(turn) * far, a * high + b * (high + 0.42) + c * Math.min(0.02, this.squash * 0.2), Math.cos(turn) * far)
      })
    })
  }
}

const TINTS = ['#ff7fb8', '#ffd34a', '#8df06a', '#b48cff', '#ff9a4a', '#5fd8ff', '#ff6a6a']

/** A little one: only a drop of glass with a glowing heart and three hairs. About 0.3 tall. */
export class LittleOne {
  readonly group = new Group()
  private time = Math.random() * 9

  constructor(number: number) {
    const tint = TINTS[number % TINTS.length]
    const heart = new Mesh(once('little-heart', () => new SphereGeometry(0.085, 12, 9)), flesh(`little-heart-${tint}`, '1.0, 1.0, 0.8', { color: tint, emissive: tint, emissiveIntensity: 1.1 }))
    const shell = new Mesh(once('little-shell', () => new LatheGeometry(drop(0.17, 0.34), 20)), glass())
    const hair = new Mesh(once('little-hairs', () => threads(4, 0.2, 0.012).translate(0, 0.12, 0)), flesh(`little-hair-${tint}`, '1.0, 1.0, 1.0', { color: tint, emissive: tint, emissiveIntensity: 0.6 }))
    shell.castShadow = true
    shell.renderOrder = 2
    this.group.add(heart, shell, hair)
    for (const part of this.group.children) part.position.y += 0.15
  }

  update(dt: number): void {
    this.time += dt * (calm.matches ? 0.3 : 1)
    const hop = Math.max(0, Math.sin(this.time * 4.2)) * 0.05
    this.group.children.forEach((part) => (part.position.y = 0.15 + hop))
    this.group.rotation.y = Math.sin(this.time * 1.3) * 0.5
  }
}

const glass = (): MeshPhysicalMaterial =>
  flesh('hopper-glass', '0.35, 0.95, 1.0', { color: '#9ff3ff', transparent: true, opacity: 0.42, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false })

/** A round drop with a point on top. */
const drop = (wide: number, tall: number): Vector2[] =>
  Array.from({ length: 17 }, (_, i) => {
    const t = i / 16
    return new Vector2(Math.max(0.001, wide * Math.sin(Math.PI * t ** 0.75) ** 0.8), (t - 0.42) * tall)
  })

/** Like a glass sponge: a drop with ribs that twist. */
function shellShape(): BufferGeometry {
  const shape = new LatheGeometry(drop(0.31, 0.62), 60)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const wide = 1 + 0.06 * Math.cos(Math.atan2(z, x) * 10 + y * 9)
    p.setXYZ(i, x * wide, y, z * wide)
  }
  shape.computeVertexNormals()
  return shape
}

const hairs = (): BufferGeometry => threads(9, 0.62, 0.012).translate(0, 0.14, 0)

/** Threads of glass that lean out, with a drop on each end. */
function threads(count: number, long: number, thick: number): BufferGeometry {
  return mergeGeometries(
    Array.from({ length: count }, (_, i) => {
      const [turn, up] = [(i / count) * Math.PI * 2 * 1.618, 0.75 + ((i * 7) % 5) * 0.07]
      const at = (t: number): Vector3 => new Vector3(Math.cos(turn) * long * (0.1 + t * t * 0.55), long * up * Math.sin(t * 1.5), Math.sin(turn) * long * (0.1 + t * t * 0.55))
      const end = at(1)
      return [new TubeGeometry(new CatmullRomCurve3([0, 0.35, 0.7, 1].map(at)), 8, thick, 5), new SphereGeometry(thick * 2.6, 8, 6).translate(end.x, end.y, end.z)]
    }).flat(),
  )
}

export const squashAt = (t: number): number => (t < 0.16 ? t / 0.16 : t < 0.84 ? -Math.sin(((t - 0.16) / 0.68) * Math.PI) * 0.9 : MathUtils.lerp(0.9, 0, (t - 0.84) / 0.16))
