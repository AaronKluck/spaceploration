import { BoxGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Object3D, PlaneGeometry, SphereGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { grain, paint, solid } from '../world/paint'
import { edit, NOISE } from '../world/shading'
import type { Picture, Piece } from './shadowBoard'

/** Easy to tell apart, and none of them looks like a glimmer. */
const PAINTS = ['#f2b01e', '#1f6fe0', '#2aa35a', '#e8582a', '#12a3a8']
/** The widest wall. */
const MOST = 4
/** How much of the wall is left above the highest picture. */
export const ABOVE = 0.55

/** One piece, made of blocks. The middle of the box around it is at 0. */
export function pieceModel(piece: Piece, number: number): Group {
  const [wide, deep] = [Math.max(...piece.map(({ x }) => x)) + 1, Math.max(...piece.map(({ y }) => y)) + 1]
  const highAt = (x: number, y: number): number => piece.find((part) => part.x === x && part.y === y)?.high ?? 0
  const shapes = piece.flatMap(({ x, y, high }) => {
    const place = (shape: BufferGeometry, dx: number, dy: number, up: number) => shape.translate(x + dx - (wide - 1) / 2, up, y + dy - (deep - 1) / 2)
    const blocks: BufferGeometry[] = Array.from({ length: high }, (_, i) => place(new RoundedBoxGeometry(0.94, 0.97, 0.94, 3, 0.07), 0, 0, i + 0.5))
    // Joined to its neighbors, so that it looks like one piece.
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const both = Math.min(high, highAt(x + dx, y + dy))
      if (both) blocks.push(place(new BoxGeometry(dx ? 0.3 : 0.78, both - 0.16, dy ? 0.3 : 0.78), dx / 2, dy / 2, both / 2))
    }
    return blocks
  })
  return new Group().add(solid(mergeGeometries(shapes.map((shape) => (shape.index ? shape.toNonIndexed() : shape))), paint(PAINTS[number % PAINTS.length])))
}

/** A wall of ice with a picture on it. It draws the shadow itself, so that it covers exactly the squares it should. */
export class ShadowWall {
  readonly mesh: Mesh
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
  }

  /** `goal` goes from left to right, the way we see it. */
  lay(goal: Picture, tall: number): void {
    this.size.value = goal.length
    goal.forEach((high, i) => (this.goal.value[i] = high))
    this.now.value.fill(0)
    this.mesh.geometry.dispose()
    this.mesh.geometry = new PlaneGeometry(goal.length + 0.5, tall + ABOVE).translate(0, (tall + ABOVE) / 2, 0)
  }

  /** The shadow grows and shrinks to this. */
  update(now: Picture, k: number): void {
    now.forEach((high, i) => (this.now.value[i] += (high - this.now.value[i]) * k))
  }
}

/** The squares of the floor, some of them green under the piece he holds. */
export function tile(isEven: boolean): Mesh {
  const mesh = new Mesh(once('shadow-tile', () => new PlaneGeometry(0.93, 0.93).rotateX(-Math.PI / 2)), paint(isEven ? '#f6e6d6' : '#ead3c8', 'cloth'))
  mesh.receiveShadow = true
  return mesh
}

/** Goes from the squares to a wall: this long, and in the color of its sun. */
export function lane(long: number, sun: 'gold' | 'red'): Mesh {
  const mesh = new Mesh(once('shadow-lane', () => new PlaneGeometry(0.6, 1).rotateX(-Math.PI / 2)), paint(sun === 'gold' ? '#c79a45' : '#b4524f', 'cloth'))
  mesh.scale.z = long * 0.86
  mesh.rotation.y = sun === 'gold' ? 0 : Math.PI / 2
  return mesh
}

export const ghostTile = (): Mesh => new Mesh(once('shadow-tile', () => new PlaneGeometry(0.93, 0.93).rotateX(-Math.PI / 2)), once('shadow-ghost', () => new MeshBasicMaterial({ color: '#37d67a', transparent: true, opacity: 0.75, depthWrite: false })))

/** Nothing can stand here, and it throws no shadow. */
export const puddle = (): Mesh => new Mesh(once('shadow-puddle', () => new CircleGeometry(0.4, 26).rotateX(-Math.PI / 2)), once('shadow-water', () => new MeshPhysicalMaterial({ color: '#1f6f9c', roughness: 0.08, clearcoat: 1 })))

/** Soft balls that hide a sun. */
export function cloud(): Object3D {
  const puffs = [[0, 0, 0.8], [-0.75, -0.15, 0.6], [0.8, -0.1, 0.65], [0.35, 0.4, 0.6], [-0.35, 0.35, 0.62], [1.35, -0.3, 0.4], [-1.3, -0.3, 0.42]].map(([x, y, size]) => new SphereGeometry(size, 18, 12).translate(x, y, 0))
  return new Mesh(once('shadow-cloud', () => mergeGeometries(puffs)), once('shadow-cloud-skin', () => new MeshPhysicalMaterial({ color: '#efe2ee', roughness: 1, emissive: '#6d5470', emissiveIntensity: 0.55 })))
}
