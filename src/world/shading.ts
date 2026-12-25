import type { Material } from 'three'

/** Seconds since the game started, for wind, waves and flames. */
export const clock = { value: 0 }

export const NOISE = /* glsl */ `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}
`

interface Edits {
  uniforms?: Record<string, { value: unknown }>
  /** Added before main(), then after the vertex position is known. */
  vertex?: [string, string]
  /** Added before main() in the fragment shader. */
  head?: string
  /** After the base color, the roughness and the surface direction are known. */
  color?: string
  rough?: string
  normal?: string
}

/** Adds small shader edits to one of three.js's own materials. The name must be different for each set of edits. */
export function edit<M extends Material>(material: M, name: string, e: Edits): M {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, e.uniforms)
    const [head, body] = e.vertex ?? ['', '']
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${head}\nvoid main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${body}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${e.head ?? ''}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${e.color ?? ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${e.rough ?? ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${e.normal ?? ''}`)
  }
  material.customProgramCacheKey = () => name
  return material
}
