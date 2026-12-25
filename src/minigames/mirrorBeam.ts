import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, ShaderMaterial, Vector3 } from 'three'
import { clock } from '../world/shading'

interface Look {
  color: string
  wide: number
  bright: number
  /** Makes the light run along in short dashes. */
  dashed?: boolean
}

/** One piece of light: its corners, and how far the light has come before it starts. */
export interface Stretch {
  points: Vector3[]
  start: number
}

/** Light that can split up: one beam for every stretch, all with the same look. */
export class Beams {
  readonly group = new Group()
  /** How far the light goes before the last beam ends. */
  long = 0
  private readonly beams: Beam[] = []
  private stretches: Stretch[] = []

  constructor(private readonly look: Look) {}

  follow(stretches: Stretch[], fade?: number): void {
    this.stretches = stretches
    while (this.beams.length < stretches.length) this.beams.push(this.add())
    stretches.forEach(({ points }, i) => this.beams[i].follow(points, fade))
    this.long = Math.max(...stretches.map(({ start }, i) => start + this.beams[i].long))
  }

  private add(): Beam {
    const beam = new Beam(this.look)
    this.group.add(beam.mesh)
    return beam
  }

  set reach(distance: number) {
    this.stretches.forEach(({ start }, i) => (this.beams[i].reach = distance - start))
  }

  set power(level: number) {
    this.beams.forEach((beam, i) => (beam.power = i < this.stretches.length ? level : 0))
  }
}

/** A beam of light along a path with corners: a flat glowing band, seen from above. */
export class Beam {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>
  /** How long the whole path is. */
  long = 0
  private readonly wide: number

  constructor({ color, wide, bright, dashed = false }: Look) {
    this.wide = wide
    this.mesh = new Mesh(new BufferGeometry(), beamMaterial(color, bright, dashed))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
    this.mesh.raycast = () => undefined
  }

  /** How far along its path the light has come. */
  set reach(distance: number) {
    this.mesh.material.uniforms.reach.value = distance
  }

  /** 0 is off, 1 is normal. */
  set power(level: number) {
    this.mesh.material.uniforms.power.value = level
    this.mesh.visible = level > 0.01
  }

  /** `fade` is how much of the end gets softer. */
  follow(points: Vector3[], fade = 0.4): void {
    const at: number[] = []
    const band: number[] = []
    this.long = 0
    const [along, across] = [new Vector3(), new Vector3()]
    const add = (from: Vector3, step: number, side: number, y: number) => {
      const p = from.clone().addScaledVector(along, step).addScaledVector(across, (side * this.wide) / 2)
      at.push(p.x, p.y, p.z)
      band.push(side, this.long + step, y)
    }
    for (let i = 1; i < points.length; i++) {
      const length = along.subVectors(points[i], points[i - 1]).length()
      if (!length) continue
      along.divideScalar(length)
      across.set(-along.z, 0, along.x)
      if (across.lengthSq() < 0.01) across.set(1, 0, 0)
      across.normalize()
      for (const [step, side] of [[0, -1], [0, 1], [length, -1], [length, -1], [0, 1], [length, 1]]) add(points[i - 1], step, side, 0)
      this.long += length
    }
    const shape = new BufferGeometry()
    shape.setAttribute('position', new Float32BufferAttribute(at, 3))
    shape.setAttribute('band', new Float32BufferAttribute(band, 3))
    this.mesh.geometry.dispose()
    this.mesh.geometry = shape
    this.mesh.material.uniforms.whole.value = this.long
    this.mesh.material.uniforms.fade.value = fade
  }
}

function beamMaterial(color: string, bright: number, dashed: boolean): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: 2,
    blending: AdditiveBlending,
    uniforms: {
      time: clock,
      color: { value: new Color(color) },
      bright: { value: bright },
      power: { value: 1 },
      reach: { value: 1000 },
      whole: { value: 1 },
      fade: { value: 0.4 },
      dashed: { value: dashed ? 1 : 0 },
    },
    vertexShader: `attribute vec3 band; varying vec2 vBand;
      void main() { vBand = band.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 color; uniform float time, bright, power, reach, whole, fade, dashed; varying vec2 vBand;
      void main() {
        float far = vBand.y;
        if (far > reach) discard;
        float side = 1.0 - abs(vBand.x);
        float glow = side * side * (0.35 + 0.65 * smoothstep(0.35, 0.9, side));
        float end = min(reach, whole);
        float tip = smoothstep(0.0, 1.0, (end - far) / fade);
        float head = exp(-(end - far) * 3.0) * step(reach, whole);
        float dash = mix(1.0, 0.25 + 0.75 * smoothstep(0.35, 0.65, abs(fract(far * 1.6 - time * 0.9) * 2.0 - 1.0)), dashed);
        gl_FragColor = vec4(mix(color, vec3(1.0), smoothstep(0.75, 1.0, side) * (1.0 - dashed)) * glow * tip * dash * (1.0 + head) * bright * power, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}
