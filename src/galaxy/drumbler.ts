import { CatmullRomCurve3, Group, LatheGeometry, MathUtils, Mesh, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry, type MeshPhysicalMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const ARMS = 5
const FEET = 7
/** Seconds from the top of a swing until it hits, and back up. */
const SWING = 0.42

/**
 * A made-up animal that is its own drum, about 1.1 tall, on y = 0. It mixes a sea urchin's ribbed shell and tube feet, a
 * cicada's drum skin, a brittle star's arms with a mantis shrimp's clubs, and an axolotl's gills. It has no front.
 */
export class Drumbler {
  readonly group = new Group()
  private readonly top = new Group()
  private readonly head: Mesh
  private readonly skin: MeshPhysicalMaterial
  private readonly gills: Mesh
  private readonly arms: Noodle[]
  private readonly feet: Noodle[]
  private readonly clubs: Mesh[]
  private time = Math.random() * 9
  /** How long ago each arm started its last swing. */
  private readonly swings = Array.from({ length: ARMS }, () => 9)
  private next = 0
  private ring = 0

  constructor(tint = '#ffb02e') {
    const shell = new Mesh(once('drumbler-shell', shellShape), shellSkin())
    this.skin = drumSkin(tint).clone()
    this.head = new Mesh(once('drumbler-head', headShape), drumSkin(tint))
    this.head.material = this.skin
    this.head.position.y = 0.56
    const rim = new Mesh(once('drumbler-rim', rimShape), flesh('drumbler-rim', '1.0, 0.7, 0.8', { color: '#ff8fa8', roughness: 0.25, clearcoat: 1 }))
    rim.position.y = 0.55
    this.gills = new Mesh(once('drumbler-gills', gillShape), flesh(`drumbler-gills-${tint}`, '1.0, 0.8, 0.9', { color: tint, emissive: tint, emissiveIntensity: 0.35 }))
    shell.castShadow = true
    this.top.add(shell, this.head, rim, this.gills)
    const soft = flesh('drumbler-soft', '1.0, 0.5, 0.7', { color: '#8a2f6e' }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.55, 0.5), step(0.5, fract(vAt.y * 9.0)) * 0.5);')
    this.arms = Array.from({ length: ARMS }, () => new Noodle(18, 8, (t) => 0.062 - 0.03 * t, soft))
    this.feet = Array.from({ length: FEET }, () => new Noodle(16, 10, (t) => (0.06 - 0.03 * t + 0.032 * Math.exp(-(((t - 0.9) / 0.08) ** 2))) * Math.sqrt(1 - t ** 8), soft))
    this.clubs = this.arms.map(() => new Mesh(once('drumbler-club', () => new SphereGeometry(0.085, 14, 10).scale(1, 0.8, 1)), flesh(`drumbler-club-${tint}`, '1.0, 1.0, 0.8', { color: tint, emissive: tint, emissiveIntensity: 0.5, roughness: 0.15, clearcoat: 1 })))
    this.group.add(this.top, ...this.arms.map(({ mesh }) => mesh), ...this.feet.map(({ mesh }) => mesh), ...this.clubs)
  }

  /** The next arm hits the drum. */
  hit(): void {
    this.swings[this.next] = 0
    this.next = (this.next + 2) % ARMS
    this.ring = 1
  }

  update(dt: number): void {
    this.time += dt * (calm.matches ? 0.3 : 1)
    this.ring = Math.max(0, this.ring - dt * 2.2)
    const high = 0.42 + Math.sin(this.time * 1.9) * 0.015 - Math.sin(this.ring * Math.PI) * 0.05
    this.top.position.y = high
    this.top.scale.set(1 + this.ring * 0.05, 1 - this.ring * 0.06, 1 + this.ring * 0.05)
    this.head.scale.y = 1 + Math.sin(this.ring * 26) * this.ring * 0.9
    this.skin.emissiveIntensity = 0.25 + this.ring * 1.5
    this.gills.rotation.y = Math.sin(this.time * 0.8) * 0.06
    this.gills.scale.y = 1 + Math.sin(this.time * 1.9) * 0.08
    this.arms.forEach((arm, i) => this.swing(arm, i, high, dt))
    this.feet.forEach((foot, i) => this.stand(foot, i, high))
  }

  private swing(arm: Noodle, i: number, high: number, dt: number): void {
    const t = (this.swings[i] += dt) / SWING
    // Down fast, and up again slowly. Between hits it sways.
    const down = t < 0.25 ? MathUtils.smoothstep(t, 0, 0.25) : Math.max(0, 1 - (t - 0.25) / 0.75) ** 1.5
    const turn = ((i + 0.5) / ARMS) * Math.PI * 2 + Math.sin(this.time * 0.9 + i * 2) * 0.07 * (1 - down)
    const up = 1.02 + Math.sin(this.time * 1.5 + i * 1.7) * 0.05
    const tip = MathUtils.lerp(up, 0.62, down)
    const reach = MathUtils.lerp(0.5, 0.2, down)
    const at = (s: number, out: Vector3): void => {
      const [a, b, c, d] = [(1 - s) ** 3, 3 * s * (1 - s) ** 2, 3 * s * s * (1 - s), s ** 3]
      const far = a * 0.4 + b * 0.95 + c * (reach + 0.42) + d * reach
      out.set(Math.sin(turn) * far, high + a * 0.05 + b * 0.15 + c * (tip + 0.28) + d * tip, Math.cos(turn) * far)
    }
    arm.bend(at)
    at(1, this.clubs[i].position)
  }

  private stand(foot: Noodle, i: number, high: number): void {
    const turn = (i / FEET) * Math.PI * 2 + 0.2
    const step = Math.max(0, Math.sin(this.time * 1.4 + i * 2.4) - 0.75) * 0.3
    foot.bend((t, out) => {
      const far = 0.2 + t * 0.2 + Math.sin(t * Math.PI) * 0.09
      out.set(Math.sin(turn) * far, (high - 0.12) * (1 - t) + 0.02 + step * t, Math.cos(turn) * far)
    })
  }
}

/** A round pot with ribs, open on top. */
function shellShape(): BufferGeometry {
  const line = [[0.02, -0.2], [0.2, -0.18], [0.36, -0.08], [0.45, 0.08], [0.47, 0.24], [0.43, 0.42], [0.36, 0.55]].map(([x, y]) => new Vector3(x, y))
  const shape = new LatheGeometry(new CatmullRomCurve3(line).getPoints(26).map(({ x, y }) => new Vector2(x, y)), 80)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const wide = 1 + 0.045 * Math.abs(Math.cos(Math.atan2(z, x) * 5)) ** 0.6 * Math.sin(MathUtils.clamp((y + 0.2) / 0.75, 0, 1) * Math.PI)
    p.setXYZ(i, x * wide, y, z * wide)
  }
  shape.computeVertexNormals()
  return shape
}

/** Dark, with rows of knobs and pores that glow. */
const shellSkin = (): MeshPhysicalMaterial =>
  flesh('drumbler-shell', '0.4, 0.6, 1.0', { color: '#ffffff', roughness: 0.25, clearcoat: 1 }, `
    float side = fract(vAt.x * 10.0) - 0.5, row = fract(vAt.y * 13.0) - 0.5;
    vec3 c = mix(vec3(0.05, 0.02, 0.12), vec3(0.28, 0.05, 0.3), smoothstep(0.1, 0.9, vAt.y) + (noise(vPart * 9.0) - 0.5) * 0.4);
    float knob = smoothstep(0.3, 0.12, length(vec2(side * 1.7, row)));
    c = mix(c, vec3(0.75, 0.2, 0.42), knob * 0.8);
    diffuseColor.rgb = c;
    float pore = smoothstep(0.16, 0.05, length(vec2((abs(side) - 0.4) * 2.4, row)));
    totalEmissiveRadiance += vec3(0.1, 0.95, 0.85) * pore * 0.9;`)

/** Thin skin with veins, and some light shines through. */
const drumSkin = (tint: string): MeshPhysicalMaterial =>
  flesh(`drumbler-skin-${tint}`, '1.0, 0.8, 0.5', { color: tint, emissive: tint, emissiveIntensity: 0.25, roughness: 0.3 }, `
    float far = length(vPart.xz) / 0.36, turn = atan(vPart.z, vPart.x);
    float vein = smoothstep(0.06, 0.0, abs(fract(turn * 1.7507 + noise(vPart * 8.0) * 0.35) - 0.5) * (0.4 + far)) * smoothstep(0.15, 0.4, far);
    float rings = 0.5 + 0.5 * sin(far * 26.0);
    diffuseColor.rgb *= 0.75 + 0.3 * rings * (1.0 - far * 0.6);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.08, 0.16), vein * 0.7);`)

const headShape = (): BufferGeometry => {
  const shape = new LatheGeometry(Array.from({ length: 12 }, (_, i) => new Vector2((i / 11) * 0.36, -0.075 * Math.cos((i / 11) * Math.PI * 0.5) + 0.03)), 48)
  const n = shape.getAttribute('normal')
  if (n.getY(0) < 0) for (let i = 0; i < shape.index!.count; i += 3) { const a = shape.index!.getX(i); shape.index!.setX(i, shape.index!.getX(i + 2)); shape.index!.setX(i + 2, a) }
  shape.computeVertexNormals()
  return shape
}

const rimShape = (): BufferGeometry =>
  mergeGeometries([new TorusGeometry(0.365, 0.035, 10, 60).rotateX(Math.PI / 2), ...Array.from({ length: 20 }, (_, i) => new SphereGeometry(0.036, 10, 8).translate(Math.cos((i / 20) * Math.PI * 2) * 0.385, 0.025, Math.sin((i / 20) * Math.PI * 2) * 0.385))])

/** Feathers between the arms that breathe. */
const gillShape = (): BufferGeometry =>
  mergeGeometries(
    Array.from({ length: ARMS }, (_, i) => {
      const turn = (i / ARMS) * Math.PI * 2
      const spine = (t: number): Vector3 => new Vector3(Math.sin(turn) * (0.42 + t * 0.34), 0.3 + t * 0.34 - t * t * 0.1, Math.cos(turn) * (0.42 + t * 0.34))
      const barbs = Array.from({ length: 22 }, (_, n) => {
        const [t, side] = [0.1 + Math.floor(n / 2) * 0.09, n % 2 ? 1 : -1]
        const from = spine(t)
        const end = from.clone().add(new Vector3(Math.cos(turn) * side * 0.12 + Math.sin(turn) * 0.09, 0.02, -Math.sin(turn) * side * 0.12 + Math.cos(turn) * 0.09).multiplyScalar(1.3 * Math.sin(0.5 + t * 2.2)))
        return new TubeGeometry(new CatmullRomCurve3([from, from.clone().lerp(end, 0.5).add(new Vector3(0, 0.03, 0)), end]), 4, 0.011, 5)
      })
      return [new TubeGeometry(new CatmullRomCurve3([0, 0.5, 1].map(spine)), 8, 0.02, 6), ...barbs]
    }).flat(),
  )
