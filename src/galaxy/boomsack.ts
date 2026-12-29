import { CatmullRomCurve3, DoubleSide, Group, MathUtils, Mesh, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry, type MeshPhysicalMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const SACKS = 5
const FEELERS = 7

/**
 * A made-up animal that booms, about 1.5 tall, on y = 0. It mixes a worm snail's corkscrew shell, the air sacks of a
 * grouse, a sea anemone's feelers and the ruffled foot of a sea slug.
 */
export class Boomsack {
  readonly group = new Group()
  private readonly body = new Group()
  private readonly sacks: Mesh[]
  private readonly skins: MeshPhysicalMaterial[]
  private readonly foot: Mesh
  private readonly feelers: Noodle[]
  private readonly air = Array.from({ length: SACKS }, () => 0)
  private readonly want = Array.from({ length: SACKS }, () => 0)
  private time = Math.random() * 9
  private next = 0

  constructor(tint = '#ff5a4a') {
    const shell = new Mesh(once('boomsack-shell', shellShape), shellSkin())
    shell.castShadow = true
    this.foot = new Mesh(once('boomsack-foot', footShape), footSkin())
    this.foot.castShadow = true
    const soft = flesh('boomsack-soft', '0.6, 1.0, 0.9', { color: '#1f8f8a' }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.2, 0.32), smoothstep(0.45, 0.6, noise(vPart * 13.0)));')
    const neck = new Mesh(once('boomsack-neck', () => new SphereGeometry(0.2, 20, 14).scale(1, 1.25, 1)), soft)
    neck.position.set(0, 0.62, 0)
    this.skins = Array.from({ length: SACKS }, () => sackSkin(tint).clone())
    this.sacks = this.skins.map((skin, i) => {
      const one = new Mesh(once('boomsack-sack', () => new SphereGeometry(1, 28, 20).translate(0, 0, 0.92)), skin)
      one.position.set(0, 0.6, 0)
      one.rotation.set(0.12, (i / SACKS) * Math.PI * 2, 0, 'YXZ')
      one.castShadow = true
      return one
    })
    this.feelers = Array.from({ length: FEELERS }, () => new Noodle(20, 8, (t) => (t < 1 ? 0.024 - 0.012 * t + 0.028 * Math.exp(-(((t - 0.93) / 0.07) ** 2)) : 0.001), flesh('boomsack-feeler', '1.0, 0.9, 0.5', { color: '#ffd35a', emissive: '#ffa62e', emissiveIntensity: 0.35 })))
    this.body.add(shell, neck, ...this.sacks, ...this.feelers.map(({ mesh }) => mesh))
    this.group.add(this.foot, this.body)
  }

  /** The next sack fills up and booms. */
  hit(): void {
    this.want[this.next] = 1
    this.next = (this.next + 2) % SACKS
  }

  update(dt: number): void {
    this.time += dt * (calm.matches ? 0.3 : 1)
    this.sacks.forEach((sack, i) => {
      this.air[i] = MathUtils.damp(this.air[i], this.want[i], this.want[i] ? 16 : 3.4, dt)
      if (this.air[i] > 0.9) this.want[i] = 0
      const size = 0.142 + Math.sin(this.time * 1.6 + i) * 0.006 + this.air[i] * 0.16
      sack.scale.setScalar(size)
      this.skins[i].emissiveIntensity = 0.12 + this.air[i] * 0.95
    })
    const full = Math.max(...this.air)
    this.body.scale.set(1 + full * 0.03, 1 - full * 0.05, 1 + full * 0.03)
    this.body.rotation.z = Math.sin(this.time * 0.9) * 0.03
    this.foot.scale.set(1 + Math.sin(this.time * 1.3) * 0.03, 1, 1 - Math.sin(this.time * 1.3) * 0.03)
    this.feelers.forEach((feeler, i) => {
      const [turn, sway] = [((i + 0.5) / FEELERS) * Math.PI * 2, Math.sin(this.time * 1.2 + i * 1.8) * 0.07]
      feeler.bend((t, out) => {
        const far = 0.17 + t * 0.36
        out.set(Math.sin(turn + sway * t) * far, 0.79 + Math.sin(t * 2.3) * 0.2, Math.cos(turn + sway * t) * far)
      })
    })
  }
}

/** A corkscrew that gets thinner to its tip, with ribs. */
function shellShape(): BufferGeometry {
  const line = Array.from({ length: 90 }, (_, i) => {
    const t = i / 89
    const [turn, far] = [t * Math.PI * 7, 0.15 * Math.min(1, t * 7) * (1 - t) ** 0.85]
    return new Vector3(Math.sin(turn) * far, 0.74 + t ** 0.9 * 0.86, Math.cos(turn) * far)
  })
  const [rings, sides] = [170, 20]
  const shape = new TubeGeometry(new CatmullRomCurve3(line), rings, 1, sides)
  const [p, n] = [shape.getAttribute('position'), shape.getAttribute('normal')]
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / (sides + 1)) / rings
    const thick = (0.165 * (1 - t) ** 0.85 + 0.012) * (1 + Math.max(0, Math.sin(t * 190)) * 0.09)
    const back = 1 - thick
    p.setXYZ(i, p.getX(i) - n.getX(i) * back, p.getY(i) - n.getY(i) * back, p.getZ(i) - n.getZ(i) * back)
  }
  shape.computeVertexNormals()
  return shape
}

const shellSkin = (): MeshPhysicalMaterial =>
  flesh('boomsack-shell', '0.9, 0.7, 1.0', { color: '#ffffff', roughness: 0.18, clearcoat: 1 }, `
    float zig = abs(fract(vAt.y * 3.0 + vAt.x * 10.0) - 0.5) * 0.09;
    float band = smoothstep(0.35, 0.6, fract(vAt.x * 15.0 + zig * 9.0 + noise(vPart * 6.0) * 0.4));
    vec3 c = mix(vec3(0.96, 0.86, 0.7), vec3(0.42, 0.12, 0.34), band);
    diffuseColor.rgb = mix(c, vec3(0.1, 0.45, 0.5), smoothstep(0.45, 1.0, vAt.x) * 0.55);`)

const sackSkin = (tint: string): MeshPhysicalMaterial =>
  flesh(`boomsack-sack-${tint}`, '1.0, 0.7, 0.4', { color: tint, emissive: tint, emissiveIntensity: 0.12, roughness: 0.16, clearcoat: 1 }, `
    float vein = smoothstep(0.05, 0.0, abs(noise(vPart * 3.4) - 0.5)) + smoothstep(0.04, 0.0, abs(noise(vPart * 7.0 + 4.0) - 0.5)) * 0.6;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.02, 0.14), vein * 0.65);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.8, 0.5), smoothstep(1.2, 1.95, vPart.z) * 0.5);`)

const footSkin = (): MeshPhysicalMaterial =>
  flesh('boomsack-foot', '0.6, 1.0, 1.0', { color: '#ffffff', side: DoubleSide }, `
    float far = length(vPart.xz);
    vec3 c = mix(vec3(0.02, 0.24, 0.34), vec3(0.12, 0.62, 0.58), smoothstep(0.1, 0.45, far) + (noise(vPart * 14.0) - 0.5) * 0.4);
    c = mix(c, vec3(1.0, 0.45, 0.55), smoothstep(0.5, 0.58, far));
    diffuseColor.rgb = c;`)

/** A cone of muscle that spreads into ruffles on the ground. */
function footShape(): BufferGeometry {
  const shape = new SphereGeometry(1, 96, 26, 0, Math.PI * 2, 0, Math.PI / 2)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [turn, down] = [Math.atan2(p.getZ(i), p.getX(i)), 1 - p.getY(i)]
    const far = 0.13 + 0.05 * down + 0.4 * down ** 4 + 0.05 * Math.sin(turn * 9) * down ** 5
    const y = 0.62 * (1 - down) ** 0.8 + 0.055 * (1 + Math.sin(turn * 9 + 1)) * down ** 6
    p.setXYZ(i, Math.cos(turn) * far * (down ? 1 : 0), y, Math.sin(turn) * far * (down ? 1 : 0))
  }
  shape.computeVertexNormals()
  return mergeGeometries([shape])
}
