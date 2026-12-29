import { BufferAttribute, BufferGeometry, InstancedMesh, MathUtils, MeshPhysicalMaterial, Object3D, Vector3 } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { clock, edit } from '../world/shading'

const THREADS = 24
const STEPS = 8

/** A meadow of golden glass threads, as thin as hair. They bend in the wind and glint. */
export class GlassGrass {
  readonly mesh: InstancedMesh
  /** How hard the wind blows, from 0 to 1. */
  private readonly wind = { value: 0.25 }
  private gusts = 0

  /** Each tuft has a place and a size. */
  constructor(tufts: { at: Vector3; size: number }[]) {
    this.mesh = new InstancedMesh(once('glass-tuft', tuft), this.skin(), tufts.length)
    this.mesh.castShadow = true
    this.mesh.frustumCulled = false
    const one = new Object3D()
    tufts.forEach(({ at, size }, i) => {
      one.position.copy(at)
      one.scale.setScalar(size)
      one.rotation.y = i * 2.4
      one.updateMatrix()
      this.mesh.setMatrixAt(i, one.matrix)
    })
  }

  /** The hot wind comes, and dies down again. */
  gust(seconds: number): void {
    this.gusts = seconds
  }

  update(dt: number): void {
    this.gusts = Math.max(0, this.gusts - dt)
    this.wind.value = MathUtils.damp(this.wind.value, this.gusts ? 1 : calm.matches ? 0.08 : 0.25, 2.6, dt)
  }

  private skin(): MeshPhysicalMaterial {
    return edit(new MeshPhysicalMaterial({ color: '#ffd27a', roughness: 0.08, clearcoat: 1, vertexColors: true }), 'glass-grass', {
      uniforms: { clock, wind: this.wind },
      vertex: [
        'uniform float clock, wind; varying float vHigh, vGlint;',
        `
        vec4 root = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float wave = sin(clock * (1.4 + wind * 2.4) - root.x * 0.9 - root.z * 0.5 + position.x * 2.0);
        vec3 push = inverse(mat3(instanceMatrix)) * vec3(0.55 * wind + wave * (0.1 + 0.32 * wind), 0.0, wave * 0.1);
        transformed += push * position.y * position.y * 1.1;
        transformed.y -= dot(push, push) * position.y * 0.35;
        vHigh = position.y;
        vGlint = wave;`,
      ],
      head: 'varying float vHigh, vGlint;',
      color: `
        diffuseColor.rgb *= mix(vec3(0.6, 0.12, 0.35), vec3(0.4, 0.95, 1.0), smoothstep(0.1, 0.85, vHigh));
        totalEmissiveRadiance += mix(vec3(0.9, 0.12, 0.22), vec3(0.15, 0.85, 0.8), smoothstep(0.15, 0.7, vHigh)) * (0.42 + smoothstep(0.7, 1.0, vGlint) * smoothstep(0.4, 0.9, vHigh));`,
    })
  }
}

/** Threads that lean out from one spot. Each one is a thin band with three sides, about 1 tall. */
function tuft(): BufferGeometry {
  const [places, colors, index]: number[][] = [[], [], []]
  for (let n = 0; n < THREADS; n++) {
    const [turn, lean, tall] = [n * 2.4, 0.1 + ((n * 7) % 11) * 0.06, 0.55 + ((n * 5) % 9) * 0.065]
    const shade = 0.75 + ((n * 3) % 5) * 0.1
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS
      const out = 0.04 + Math.sqrt(n / THREADS) * 0.16 + lean * t * t
      // A drop of glass hangs at the end, as on the real threads.
      const thick = i === STEPS ? 0.004 : i === STEPS - 1 ? 0.034 : 0.012 * (1 - t * 0.5)
      for (let side = 0; side < 3; side++) {
        const a = turn + (side / 3) * Math.PI * 2
        places.push(Math.cos(turn) * out + Math.cos(a) * thick, tall * Math.sin((i === STEPS ? 1.02 : i === STEPS - 1 ? 0.97 : i / (STEPS - 1.4)) * 1.45), Math.sin(turn) * out + Math.sin(a) * thick)
        colors.push(shade, shade, shade)
        if (i === STEPS) continue
        const [from, next] = [(n * (STEPS + 1) + i) * 3, (side + 1) % 3]
        index.push(from + side, from + 3 + side, from + next, from + next, from + 3 + side, from + 3 + next)
      }
    }
  }
  const shape = new BufferGeometry().setIndex(index)
  shape.setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
  shape.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  shape.computeVertexNormals()
  return shape
}
