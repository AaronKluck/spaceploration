import { CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, PlaneGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { grain, solid } from '../world/paint'
import { edit, NOISE } from '../world/shading'
import type { Picture } from './shadowBoard'

/** The widest wall. */
const MOST = 4
/** How much of the wall is left above the highest picture. */
export const ABOVE = 0.55

/** A wall of ice with a picture on it. It draws the shadow itself, so that it covers exactly the squares it should. */
export class ShadowWall {
  readonly mesh: Mesh
  private readonly ice = new Group()
  private readonly goal = { value: Array<number>(MOST).fill(0) }
  private readonly now = { value: Array<number>(MOST).fill(0) }
  private readonly size = { value: 3 }
  /** How strong the sun shines on it, from 0 to 1. Without sun there is no shadow. */
  readonly shine = { value: 0 }

  constructor(name: string, light: string) {
    const material = edit(new MeshPhysicalMaterial({ color: light, roughness: 0.6, bumpMap: grain(), bumpScale: 1.2 }), 'shadow-wall', {
      uniforms: { goal: this.goal, now: this.now, size: this.size, shine: this.shine },
      vertex: ['varying vec2 vAt;', 'vAt = position.xy;'],
      head: `varying vec2 vAt; uniform float goal[${MOST}], now[${MOST}], size, shine; ${NOISE}
        float highAt(float list[${MOST}], float x) { return x < 0.0 || x >= size ? 0.0 : list[int(x)]; }`,
      color: `
        vec2 at = vec2(vAt.x + size / 2.0, vAt.y);
        float crack = smoothstep(0.03, 0.0, abs(noise(vec3(at * 1.1, 3.0)) - 0.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.6, 0.8), crack * 0.35);
        float dark = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 near = at + (vec2(mod(float(i), 2.0), floor(float(i) / 2.0)) - 0.5) * 0.03;
          dark += smoothstep(0.015, -0.015, near.y - highAt(now, near.x)) * 0.25;
        }
        dark *= shine;
        float wanted = step(at.y, highAt(goal, at.x));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.72, 0.05, 0.08), vec3(0.05, 0.03, 0.12), wanted), dark * mix(0.8, 0.9, wanted));
        vec2 edge = abs(fract(at) - 0.5);
        float line = smoothstep(0.42, 0.45, max(edge.x, edge.y)) * wanted;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.14, 0.75), line * (1.0 - dark * 0.6));
        totalEmissiveRadiance += vec3(0.1, 0.75, 0.7) * line * dark * 0.6;`,
    })
    this.mesh = new Mesh(new PlaneGeometry(1, 1), material)
    this.mesh.name = name
    this.mesh.add(this.ice)
  }

  /** `goal` goes from left to right, the way we see it. */
  lay(goal: Picture, tall: number): void {
    this.size.value = goal.length
    goal.forEach((high, i) => (this.goal.value[i] = high))
    this.now.value.fill(0)
    this.mesh.geometry.dispose()
    this.mesh.geometry = new PlaneGeometry(goal.length + 0.5, tall + ABOVE).translate(0, (tall + ABOVE) / 2, 0)
    this.ice.clear().add(block(goal.length + 0.5, tall + ABOVE))
  }

  /** The shadow grows and shrinks to this. */
  update(now: Picture, k: number): void {
    now.forEach((high, i) => (this.now.value[i] += (high - this.now.value[i]) * k))
  }
}

/** The ice behind a picture, this wide and high, with crystals that grow around it. */
function block(wide: number, high: number): Mesh {
  const slab = new RoundedBoxGeometry(wide + 0.24, high + 0.12, 0.42, 3, 0.07).translate(0, high / 2, -0.22)
  const crystals = Array.from({ length: 13 }, (_, i) => {
    const across = i / 6 - 1
    const isLow = i % 3 === 1
    const long = (isLow ? 0.5 : 0.75) + ((i * 7) % 5) * 0.12
    const lean = -across * 0.45 + (((i * 3) % 4) - 1.5) * 0.12
    return crystal(long, 0.13 + ((i * 5) % 4) * 0.025).rotateZ(lean).translate(across * (wide / 2), high - 0.12, -0.24 - (i % 2) * 0.14)
  })
  const feet = [-1, 1].flatMap((side) => [0.9, 0.6].map((long, i) => crystal(long, 0.17).rotateZ(-side * (0.35 + i * 0.4)).translate(side * (wide / 2 + 0.05), 0, -0.2 + i * 0.14)))
  const shapes = [slab, ...crystals, ...feet].map((shape) => (shape.index ? shape.toNonIndexed() : shape))
  const mesh = solid(mergeGeometries(shapes), once('shadow-ice', () => new MeshPhysicalMaterial({ color: '#c9d6f5', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12, flatShading: true, emissive: '#5b6fc0', emissiveIntensity: 0.22 })))
  mesh.raycast = () => undefined
  return mesh
}

/** Six sides and a tip, standing on 0. */
const crystal = (long: number, wide: number): BufferGeometry =>
  mergeGeometries([new CylinderGeometry(wide, wide * 0.85, long, 6, 1, true).translate(0, long / 2, 0), new CylinderGeometry(0, wide, wide * 1.8, 6, 1, true).translate(0, long + wide * 0.9, 0)])
