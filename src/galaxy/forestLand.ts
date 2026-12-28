import { BackSide, Color, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, Vector3, type Texture } from 'three'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { bakeBall } from '../world/bake'
import { grain } from '../world/paint'
import { clock, edit, NOISE } from '../world/shading'
import { heightAt, terrain, type Terrain } from '../world/terrain'
import type { Plant } from './dishleaf'

/** Two streams of melted ice, from behind us toward the star: the middle of each one at `z`, and half its width. */
const STREAMS: { middle: (z: number) => number; wide: number }[] = [
  { middle: (z) => 2.7 + Math.sin(z * 0.42 + 0.9) * 1.1 - 0.24 * Math.max(0, z) ** 2, wide: 0.42 },
  { middle: (z) => -7 + Math.sin(z * 0.3) * 1.9 - z * 0.05, wide: 0.6 },
]
const bank = (x: number, z: number): number => Math.min(...STREAMS.map(({ middle, wide }) => Math.abs(x - middle(z)) / wide))

const LAND: Terrain = {
  soil: '#c4634e',
  rock: '#7c2f3a',
  craters: [],
  hills: (x, z) => Math.min(2.2, Math.max(0, Math.abs(x) - 7) * 0.13) - 0.22 * Math.max(0, 1 - bank(x, z) * 0.6),
  flat: 0.6,
  width: 170,
}
export const landAt = (x: number, z: number): number => heightAt(LAND, x, z)

/** Red ground with bright blue streams. Same colors as the planet in trappistRocks.ts. */
export function ground(): Mesh {
  const mesh = terrain({ ...LAND, detail: quality.light ? 100 : 190 })
  mesh.material = edit(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.8, bumpMap: grain(), bumpScale: 4 }), 'dark-forest-ground', {
    uniforms: { clock },
    vertex: ['varying vec3 vPlace;', 'vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;'],
    head: `varying vec3 vPlace; uniform float clock; ${NOISE}
      float water(vec2 p) {
        float a = abs(p.x - (2.7 + sin(p.y * 0.42 + 0.9) * 1.1 - 0.24 * max(0.0, p.y) * max(0.0, p.y))) / 0.42, b = abs(p.x - (-7.0 + sin(p.y * 0.3) * 1.9 - p.y * 0.05)) / 0.6;
        return min(a, b) + (noise(vec3(p * 2.6, 1.0)) - 0.5) * 0.45;
      }`,
    color: `
      float edge = water(vPlace.xz), wet = smoothstep(1.02, 0.94, edge);
      float run = noise(vec3(vPlace.x * 5.0, vPlace.z * 1.6 + clock * 1.5, clock * 0.4));
      vec3 blue = mix(vec3(0.02, 0.42, 0.52), vec3(0.12, 0.85, 0.82), smoothstep(0.15, 0.9, edge));
      blue = mix(blue, vec3(0.95, 1.0, 1.0), smoothstep(0.7, 0.8, run) * 0.7);
      diffuseColor.rgb *= 0.72 + noise(vPlace * 1.3) * 0.5;
      diffuseColor.rgb = mix(diffuseColor.rgb * mix(0.55, 1.0, smoothstep(1.0, 1.5, edge)), blue, wet);
      totalEmissiveRadiance += blue * wet * 0.16;`,
    rough: 'roughnessFactor = mix(roughnessFactor, 0.12, wet);',
  })
  return mesh
}

/** One that he can tap, some beside the band, and a whole forest behind it. */
export function plants(): Plant[] {
  const all: Plant[] = [[-1.75, -1.5, 1.35], [2.35, -2.2, 1.05]].map(([x, z, size]) => ({ at: new Vector3(x, landAt(x, z), z), size }))
  const count = quality.light ? 52 : 95
  for (let i = 0; all.length < count && i < 3000; i++) {
    const n = (k: number): number => Math.abs(Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1
    const z = -3.2 - n(1) ** 1.6 * 30
    const x = (n(2) - 0.5) * (12 + -z * 1.5)
    const isFree = bank(x, z) > 2 && all.every(({ at }) => Math.hypot(at.x - x, at.z - z) > 1.5)
    if (isFree) all.push({ at: new Vector3(x, landAt(x, z), z), size: 0.75 + n(3) * 0.6 })
  }
  return all
}

/** Pink and gold around the star, and dark blue overhead, where the real stars show through. */
export function sky(star: Vector3): Mesh<SphereGeometry, MeshBasicMaterial> {
  const dome = new Mesh(new SphereGeometry(88, 32, 24), once('forest-sky', () => new MeshBasicMaterial({ map: evening(star), side: BackSide, transparent: true, depthWrite: false })))
  dome.renderOrder = -7
  return dome
}

const evening = (star: Vector3): Texture =>
  bakeBall(
    `
    float up = max(d.y, 0.0), near = max(dot(d, star), 0.0);
    float wisp = fbm(vec3(d.xz * 2.0, d.y * 12.0));
    vec3 c = mix(low, middle, smoothstep(0.0, 0.17, up + (wisp - 0.5) * 0.12));
    c = mix(c, high, smoothstep(0.12, 0.46, up));
    c += vec3(0.9, 0.22, 0.1) * pow(near, 26.0) * 0.55;
    float cloud = smoothstep(0.52, 0.7, fbm(vec3(d.xz * 2.6 + 3.0, d.y * 22.0) + fbm(d * 4.0) * 0.8)) * smoothstep(0.02, 0.08, up) * smoothstep(0.42, 0.2, up);
    c = mix(c, vec3(1.0, 0.5, 0.42), cloud * 0.45);
    result = vec4(c, max(cloud * 0.8, mix(1.0, 0.35, smoothstep(0.14, 0.5, up))));`,
    { width: 1024, head: 'uniform vec3 low, middle, high, star;', uniforms: { low: { value: new Color('#ff8f6b') }, middle: { value: new Color('#8a3f86') }, high: { value: new Color('#101a4e') }, star: { value: star.clone().normalize() } } },
  )
