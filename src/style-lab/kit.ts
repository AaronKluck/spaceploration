import {
  BackSide,
  CanvasTexture,
  Color,
  Mesh,
  MeshPhysicalMaterial,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Material,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import type { Look } from './looks'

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

/** Shared clock for wind, waves and clouds. */
export const time = { value: 0 }

interface Edits {
  uniforms?: Record<string, { value: unknown }>
  /** Added before main(), then after `begin_vertex`. */
  vertex?: [string, string]
  /** Added before main(). */
  head?: string
  /** After the base color is known. */
  color?: string
  /** After roughness is known. */
  rough?: string
  /** After the surface direction is known. */
  normal?: string
}

/** Adds small shader edits to one of three.js's own materials. */
export function edit<M extends Material>(material: M, key: string, e: Edits): M {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, e.uniforms)
    const [vHead, vBody] = e.vertex ?? ['', '']
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${vHead}\nvoid main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vBody}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${e.head ?? ''}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${e.color ?? ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${e.rough ?? ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${e.normal ?? ''}`)
  }
  material.customProgramCacheKey = () => key
  return material
}

/** A sky with soft color bands, a glow around the sun and heaped clouds. */
export function skyDome(look: Look, forReflections = false): Mesh {
  const { top, middle, horizon, clouds, cloudEdge } = look.sky
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new Color(top) },
      middle: { value: new Color(middle) },
      horizon: { value: new Color(horizon) },
      ground: { value: new Color(look.grass.low).lerp(new Color('#b9bdc6'), 0.45) },
      sunColor: { value: new Color(look.sun.color) },
      sunDir: { value: new Vector3(...look.sun.from).normalize() },
      cover: { value: clouds },
      edge: { value: cloudEdge },
      lower: { value: forReflections ? 1 : 0 },
      time,
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 top, middle, horizon, ground, sunColor, sunDir;
      uniform float cover, edge, lower, time;
      varying vec3 vDir;
      ${NOISE}
      float heap(vec2 q) {
        float n = fbm(vec3(q * vec2(4.2, 7.6), time * 0.008));
        return n + (noise(vec3(q * vec2(1.1, 0.0), 4.0)) - 0.5) * 0.34 - abs(q.y - 0.17) * 0.95;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 c = mix(horizon, middle, smoothstep(0.0, 0.2, h));
        c = mix(c, top, smoothstep(0.12, 0.85, h));
        float s = max(dot(d, sunDir), 0.0);
        c += sunColor * (pow(s, 6.0) * 0.12 + pow(s, 60.0) * 0.3);
        vec2 q = vec2(atan(d.x, -d.z), d.y);
        float n = heap(q);
        float a = smoothstep(cover, cover + edge, n + 0.1) * smoothstep(0.015, 0.07, d.y);
        float lit = clamp(0.5 + (n - heap(q + vec2(-0.05, 0.045))) * 3.6, 0.0, 1.0);
        vec3 shade = mix(middle, vec3(0.82, 0.86, 0.95), 0.62);
        c = mix(c, mix(shade, mix(vec3(1.0), sunColor, 0.35) * 1.08, lit), a * 0.95);
        c += sunColor * lower * smoothstep(0.95, 0.99, s) * 4.0;
        c = mix(c, ground, lower * smoothstep(0.02, -0.08, d.y));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(new SphereGeometry(forReflections ? 50 : 400, 48, 32), material)
  mesh.renderOrder = -2
  mesh.frustumCulled = false
  return mesh
}

/** What shiny things reflect: this look's own sky, not a photo studio. */
export function skyForReflections(look: Look): Scene {
  const scene = new Scene()
  scene.add(skyDome(look, true))
  return scene
}

/** Repeating soft noise, for surfaces that should not look perfectly flat. */
export function noiseTexture(size: number, cells: number, octaves: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  const grid = (n: number, seed: number) => {
    const v = Array.from({ length: n * n }, (_, i) => Math.abs(Math.sin(i * 127.1 + seed * 311.7) * 43758.5453) % 1)
    const s = (t: number) => t * t * (3 - 2 * t)
    return (x: number, y: number) => {
      const [i, j] = [Math.floor(x), Math.floor(y)]
      const [u, w] = [s(x - i), s(y - j)]
      const at = (a: number, b: number) => v[(b % n) * n + (a % n)]
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w
    }
  }
  const layers = Array.from({ length: octaves }, (_, o) => ({ n: cells * 2 ** o, f: grid(cells * 2 ** o, o + 1) }))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sum = 0
      layers.forEach(({ n, f }, o) => (sum += f((x / size) * n, (y / size) * n) * 0.5 ** (o + 1)))
      const i = (y * size + x) * 4
      image.data[i] = image.data[i + 1] = image.data[i + 2] = sum * 255
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

/** Painted metal: thin seams between panels, and rows of rivets. */
export function panelTexture(seams: number, rivets: boolean): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 512
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, 2048, 512)
  const dark = (a: number) => `rgba(40, 44, 60, ${a * seams})`
  for (let i = 0; i < 8; i++) {
    c.fillStyle = dark(0.55)
    c.fillRect(i * 256 + 126, 0, 5, 512)
    if (seams === 1 && i % 2) c.fillRect(i * 256 - 126, 176, 256, 4)
  }
  if (rivets) {
    for (const y of [26, 486]) {
      for (let x = 16; x < 2048; x += 32) {
        c.fillStyle = dark(0.5)
        c.beginPath()
        c.arc(x, y, 6, 0, Math.PI * 2)
        c.fill()
      }
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.anisotropy = 16
  texture.wrapS = RepeatWrapping
  return texture
}

const paints = new Map<string, MeshPhysicalMaterial>()

/** This look's paint, in any color. */
export function paint(look: Look, color: string, more: { metal?: boolean; panels?: boolean } = {}): MeshPhysicalMaterial {
  const key = [look.id, color, more.metal, more.panels].join()
  let m = paints.get(key)
  if (!m) {
    const { roughness, clearcoat, metalness, seams, rivets } = look.paint
    m = new MeshPhysicalMaterial({
      color,
      roughness: more.metal ? 0.32 : roughness,
      metalness: more.metal ? 0.85 : metalness,
      clearcoat: more.metal ? 0 : clearcoat,
      clearcoatRoughness: 0.2,
    })
    if (more.panels && seams) {
      m.map = m.bumpMap = panelTexture(seams, rivets)
      m.bumpScale = 1.5
    }
    paints.set(key, m)
  }
  return m
}
