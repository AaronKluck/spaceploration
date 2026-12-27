import { CatmullRomCurve3, DoubleSide, Group, MathUtils, Mesh, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const LEGS = 3
const { lerp } = MathUtils

/**
 * A made-up animal, about 1.2 tall, on y = 0. It mixes a limpet's shell, legs like a daddy longlegs,
 * a scallop's row of eyes all the way around, and a barnacle's fan on top. It has no front.
 */
export class ShellWalker {
  readonly group = new Group()
  /** Everything above the legs. */
  private readonly top = new Group()
  private readonly soft = new Group()
  private readonly fan: Mesh
  private readonly legs: Noodle[]
  /** Runs faster when it dances. */
  private time = Math.random() * 9
  private left = 0
  private joy = 0
  private isHiding = false
  /** 1 is clamped down to the ground. */
  private hidden = 0

  constructor() {
    const shell = new Mesh(once('walker-shell', shellShape), shellSkin())
    const belly = new Mesh(once('walker-belly', () => new SphereGeometry(0.5, 24, 14).scale(1, 0.62, 1)), softSkin())
    const eyes = new Mesh(once('walker-eyes', eyeShape), flesh('walker-eyes', '1.0, 0.9, 0.5', { color: '#ffd35a', emissive: '#ff9d1e', emissiveIntensity: 0.9, roughness: 0.05, clearcoat: 1 }))
    this.fan = new Mesh(once('walker-fan', fanShape), flesh('walker-fan', '1.0, 0.7, 0.3', { color: '#ffcf5a', emissive: '#ff9a2e', emissiveIntensity: 0.4 }))
    this.fan.position.set(0.2, 0.93, 0)
    shell.castShadow = belly.castShadow = true
    this.soft.add(belly, eyes)
    this.top.add(shell, this.soft, this.fan)
    this.legs = Array.from({ length: LEGS }, () => new Noodle(16, 9, thick, softSkin()))
    const body = new Group().add(this.top, ...this.legs.map(({ mesh }) => mesh))
    body.scale.setScalar(0.45)
    this.group.add(body)
  }

  place(x: number, z: number, y = 0): void {
    this.group.position.set(x, y, z)
  }

  /** It dances for joy. */
  cheer(seconds: number): void {
    this.left = seconds
  }

  /** It drops, and holds on tight under its shell. */
  hide(): void {
    this.isHiding = true
  }

  comeOut(): void {
    this.isHiding = false
  }

  update(dt: number): void {
    this.left = Math.max(0, this.left - dt)
    this.joy = MathUtils.damp(this.joy, this.left ? 1 : 0, 6, dt)
    // Down in a blink, and up again slowly.
    this.hidden = MathUtils.damp(this.hidden, this.isHiding ? 1 : 0, this.isHiding ? 11 : 2.2, dt)
    const awake = 1 - this.hidden
    this.time += dt * (1 + this.joy * 2.2) * (calm.matches ? 0.3 : 1)
    this.group.children[0].rotation.y += dt * (0.26 + this.joy * 1.4) * awake * (calm.matches ? 0 : 1)
    const high = lerp(1.5, 0.03, this.hidden) + Math.sin(this.time * 2.1) * (0.03 + this.joy * 0.22) * awake
    this.top.position.y = high
    this.top.rotation.z = Math.sin(this.time * 1.05) * (0.05 + this.joy * 0.14) * awake
    this.soft.scale.setScalar(lerp(1, 0.55, this.hidden))
    // It fishes for food in the wind.
    this.fan.scale.set(0.65 + Math.sin(this.time * 1.3) * 0.35, 1, 1).multiplyScalar(Math.max(0.01, awake))
    this.legs.forEach((leg, i) => this.stand(leg, i, high))
  }

  private stand(leg: Noodle, i: number, high: number): void {
    // It stands for most of a step, and swings its foot forward in the rest.
    const step = (this.time * 0.33 + i / LEGS) % 1
    const [swing, up] = step < 0.25 ? [step * 8 - 1, Math.sin(step * 4 * Math.PI) * 0.22] : [1 - ((step - 0.25) / 0.75) * 2, 0]
    const k = this.hidden
    const turn = (i / LEGS) * Math.PI * 2 + swing * 0.28 * (1 - k)
    const [knee, foot] = [lerp(1.5, 0.5, k), lerp(1.15, 0.42, k)]
    const [kneeY, footY] = [lerp(high + 0.95, 0.12, k), up * (1 - k) + 0.05]
    leg.bend((t, out) => {
      const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t]
      const far = a * 0.36 + b * knee + c * foot
      out.set(Math.sin(turn) * far, a * high + b * kneeY + c * footY, Math.cos(turn) * far)
    })
  }
}

/** A leg gets thinner to the foot, with a knob at the knee. */
const thick = (t: number): number => 0.085 - 0.05 * t + 0.045 * Math.exp(-(((t - 0.5) / 0.06) ** 2)) + Math.max(0, t - 0.93) * 1.1

const softSkin = () => flesh('walker-soft', '1.0, 0.5, 0.3', { color: '#ff7d5c' }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.1, 0.3), smoothstep(0.4, 0.62, noise(vPart * 10.0)) * 0.6);')

/** Dark at the top and coral at the rim, with growth lines and glowing spots. */
const shellSkin = () =>
  flesh('walker-shell', '0.2, 0.7, 0.9', { color: '#2c2f7a', side: DoubleSide, roughness: 0.22, clearcoat: 1 }, `
    float low = 1.0 - vAt.y;
    float line = smoothstep(0.35, 0.75, noise(vec3(vPart.xz * 1.5, low * 26.0)));
    vec3 c = mix(vec3(0.1, 0.05, 0.3), vec3(0.03, 0.5, 0.55), smoothstep(0.25, 0.8, low + (noise(vPart * 5.0) - 0.5) * 0.4));
    c = mix(c, vec3(0.95, 0.5, 0.42), smoothstep(0.78, 1.0, low));
    diffuseColor.rgb = c * (0.65 + 0.6 * line);
    totalEmissiveRadiance += vec3(0.1, 0.9, 0.8) * smoothstep(0.55, 0.75, noise(vPart * 9.0) * 0.6 + noise(vPart.zxy * 19.0) * 0.4) * 0.35;`)

/** A pointed cone with ribs. The point leans over a little. */
function shellShape(): BufferGeometry {
  const shape = new SphereGeometry(1, 66, 20, 0, Math.PI * 2, 0, Math.PI / 2)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [y, r, a] = [p.getY(i), Math.hypot(p.getX(i), p.getZ(i)), Math.atan2(p.getZ(i), p.getX(i))]
    const wide = r * 0.78 * (1 + 0.05 * Math.cos(a * 11) * r)
    p.setXYZ(i, Math.cos(a) * wide + y * y * 0.2, y ** 2 * 0.98, Math.sin(a) * wide)
  }
  shape.computeVertexNormals()
  return shape
}

const eyeShape = (): BufferGeometry =>
  mergeGeometries(Array.from({ length: 15 }, (_, i) => new SphereGeometry(i % 3 ? 0.05 : 0.085, 12, 9).translate(Math.cos(i * 0.4189) * 0.6, -0.07, Math.sin(i * 0.4189) * 0.6)))

const fanShape = (): BufferGeometry =>
  mergeGeometries(
    Array.from({ length: 9 }, (_, i) => {
      const s = i / 4 - 1
      const long = 0.62 * (1 - Math.abs(s) * 0.35)
      return new TubeGeometry(new CatmullRomCurve3([0, 0.4, 0.75, 1].map((t) => new Vector3(s * 0.45 * t, long * Math.sin(t * 1.5), long * 0.6 * t * t))), 8, 0.018, 5)
    }),
  )
