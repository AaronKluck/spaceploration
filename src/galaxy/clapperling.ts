import { CatmullRomCurve3, Group, MathUtils, Mesh, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry, type MeshPhysicalMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { flesh } from './flesh'
import { Noodle } from './noodle'

/** Where each head grows, how high, and how big it is. */
const HEADS: { lean: [number, number]; high: number; size: number }[] = [
  { lean: [0.06, 0.02], high: 1.12, size: 1 },
  { lean: [-0.46, 0.14], high: 0.76, size: 0.74 },
  { lean: [0.44, 0.24], high: 0.62, size: 0.6 },
]
const TOES = 6

/** Fingers on each head. */
const FINGERS = 3

interface Head {
  top: Group
  fingers: Group[]
  core: Mesh
  stalk: Noodle
  /** 1 is shut. */
  shut: number
  wait: number
}

/**
 * A made-up animal with three heads that clap, about 1.5 tall, on y = 0. It mixes a starfish, the three-jawed pincers of a
 * sea urchin, a tree frog's round toes and an octopus's suckers. It has no front.
 */
export class Clapperling {
  readonly group = new Group()
  private readonly heads: Head[]
  private readonly toes: Noodle[]
  private time = Math.random() * 9

  constructor(tint = '#6fe065') {
    const soft = flesh('clapperling-soft', '1.0, 0.6, 0.4', { color: '#d8553a' }, `
      float bump = smoothstep(0.42, 0.6, noise(vPart * 17.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.82, 0.5), bump * 0.75);`)
    this.heads = HEADS.map(({ size }) => {
      const top = new Group()
      const fingers = Array.from({ length: FINGERS }, (_, i) => finger(tint, i))
      const core = new Mesh(once('clapperling-core', coreShape), flesh(`clapperling-core-${tint}`, '1.0, 1.0, 0.8', { color: tint, emissive: tint, emissiveIntensity: 0.8 }))
      top.add(core, ...fingers.map((one) => one.parent!))
      top.scale.setScalar(size)
      return { top, fingers, core, stalk: new Noodle(14, 9, (t) => (0.085 - 0.03 * Math.sin(t * Math.PI)) * size + 0.012 * Math.sin(t * 60), soft), shut: 0, wait: 9 }
    })
    const heart = new Mesh(once('clapperling-middle', () => new SphereGeometry(0.2, 20, 12).scale(1, 0.62, 1).translate(0, 0.11, 0)), soft)
    heart.castShadow = true
    this.toes = Array.from({ length: TOES }, () => new Noodle(12, 9, (t) => 0.1 * Math.sqrt(1 - t ** 3) * (1 - t * 0.55), soft))
    this.group.add(heart, ...this.toes.map(({ mesh }) => mesh), ...this.heads.flatMap(({ top, stalk }) => [top, stalk.mesh]))
  }

  /** All heads clap, the biggest first. */
  hit(): void {
    this.heads.forEach((head, i) => (head.wait = 0.001 + i * 0.045))
  }

  update(dt: number): void {
    this.time += dt * (calm.matches ? 0.3 : 1)
    this.heads.forEach((head, i) => this.move(head, i, dt))
    this.toes.forEach((toe, i) => {
      const turn = (i / TOES) * Math.PI * 2 + 0.3
      const lift = Math.max(0, Math.sin(this.time * 1.3 + i * 2.2) - 0.6) * 0.24
      toe.bend((t, out) => {
        const far = 0.08 + t * 0.44
        const bend = Math.sin(this.time * 0.8 + i) * 0.12 * t
        out.set(Math.sin(turn + bend) * far, 0.1 - t * 0.065 + lift * t * t, Math.cos(turn + bend) * far)
      })
    })
  }

  private move(head: Head, i: number, dt: number): void {
    const wasWaiting = head.wait > 0
    head.wait -= dt
    if (wasWaiting && head.wait <= 0) head.shut = 1
    head.shut = Math.max(0, head.shut - dt * 3)
    const open = 0.5 + Math.sin(this.time * 1.7 + i * 2) * 0.06
    const gap = head.shut > 0.55 ? 0 : MathUtils.lerp(open, 0, MathUtils.smoothstep(head.shut, 0, 0.55))
    for (const one of head.fingers) one.rotation.x = gap
    head.core.scale.setScalar(1 + head.shut * 0.5 + Math.sin(this.time * 2.3 + i) * 0.05)
    const { lean, high } = HEADS[i]
    const [x, z] = [lean[0] + Math.sin(this.time * 1.1 + i * 2) * 0.05, lean[1] + Math.cos(this.time * 0.9 + i) * 0.03]
    const y = high - (head.shut > 0.55 ? 0.05 : 0) + Math.sin(this.time * 1.7 + i) * 0.012
    head.top.position.set(x, y, z)
    head.top.rotation.set(0.12, 0.35 - x * 1.4 + Math.sin(this.time * 0.6 + i) * 0.2, -x * 0.5)
    head.stalk.bend((t, out) => out.set(x * t ** 1.6, 0.16 + (y - 0.14) * t, z * t ** 1.6 + Math.sin(t * Math.PI) * 0.05))
  }
}

/** One finger with a round pad, that turns around its lower end. Shut, the three pads meet in the middle. */
function finger(tint: string, i: number): Group {
  const bone = new Mesh(once('clapperling-finger', fingerShape), fingerSkin())
  const pad = new Mesh(once('clapperling-pad', () => new SphereGeometry(0.185, 32, 22).scale(1, 1, 0.42)), padSkin(tint))
  pad.position.set(0, 0.44, 0.17)
  pad.rotation.x = 0.12
  bone.castShadow = pad.castShadow = true
  const turning = new Group().add(bone, pad)
  new Group().add(turning).rotation.y = (i / FINGERS) * Math.PI * 2
  return turning
}

/** Out from the stalk, up, and in again, with a row of knuckles. */
function fingerShape(): BufferGeometry {
  const line = new CatmullRomCurve3([[0, -0.02, 0.02], [0, 0.03, 0.15], [0, 0.17, 0.3], [0, 0.33, 0.31], [0, 0.44, 0.21]].map((at) => new Vector3(...at)))
  const [rings, sides] = [60, 12]
  const shape = new TubeGeometry(line, rings, 1, sides)
  const [p, n] = [shape.getAttribute('position'), shape.getAttribute('normal')]
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / (sides + 1)) / rings
    const back = 1 - (0.062 - t * 0.012 + 0.012 * Math.cos(t * 38))
    p.setXYZ(i, p.getX(i) - n.getX(i) * back, p.getY(i) - n.getY(i) * back, p.getZ(i) - n.getZ(i) * back)
  }
  shape.computeVertexNormals()
  return shape
}

const fingerSkin = (): MeshPhysicalMaterial =>
  flesh('clapperling-finger', '0.5, 0.7, 1.0', { color: '#ffffff', roughness: 0.25, clearcoat: 1 }, `
    float ring = 0.5 + 0.5 * cos(vAt.x * 38.0);
    diffuseColor.rgb = mix(vec3(0.08, 0.05, 0.3), vec3(0.25, 0.3, 0.85), ring);`)

/** Dark blue with spots on its back. The side that claps has rings like a sucker, and glows. */
const padSkin = (tint: string): MeshPhysicalMaterial =>
  flesh(`clapperling-pad-${tint}`, '0.6, 0.8, 1.0', { color: tint, roughness: 0.22, clearcoat: 1 }, `
    float far = length(vPart.xy) / 0.185, inside = smoothstep(0.015, -0.015, vPart.z);
    float rings = 0.5 + 0.5 * cos(far * 22.0);
    vec3 glow = diffuseColor.rgb * (0.55 + 0.6 * rings);
    float spot = smoothstep(0.5, 0.62, noise(vPart * 24.0 + 3.0));
    diffuseColor.rgb = mix(mix(vec3(0.1, 0.07, 0.4), vec3(1.0, 0.55, 0.25), spot), glow, inside);
    totalEmissiveRadiance += glow * inside * 0.35;`)

/** A glowing ball with stubby feelers, down between the fingers. */
const coreShape = (): BufferGeometry =>
  mergeGeometries([
    new SphereGeometry(0.105, 20, 14).translate(0, 0.1, 0),
    ...Array.from({ length: 11 }, (_, i) => {
      const [turn, up] = [i * 2.4, 0.3 + (i / 11) * 1.1]
      return new SphereGeometry(0.028, 8, 6).translate(Math.cos(turn) * Math.cos(up) * 0.115, 0.1 + Math.sin(up) * 0.115, Math.sin(turn) * Math.cos(up) * 0.115)
    }),
  ])
