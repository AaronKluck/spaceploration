import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { once } from '../core/once'
import { renderer } from '../core/engine'
import { bakeBall } from './bake'
import { SUN } from './paint'

const color = (c: string) => ({ value: new Color(c) })

/** Blue sky with heaped clouds, and hazy ground below the horizon. */
const day = (): Texture =>
  once('sky-day', () =>
    bakeBall(
      `
      float h = max(d.y, 0.0);
      vec3 c = mix(horizon, middle, smoothstep(0.0, 0.2, h));
      c = mix(c, top, smoothstep(0.12, 0.85, h));
      float s = max(dot(d, sun), 0.0);
      c += sunlight * (pow(s, 6.0) * 0.1 + pow(s, 60.0) * 0.3);
      vec2 q = vec2(atan(d.x, -d.z), d.y);
      float n = heap(q);
      float cloud = smoothstep(0.54, 0.7, n + 0.1) * smoothstep(0.015, 0.07, d.y);
      float lit = clamp(0.5 + (n - heap(q + vec2(-0.05, 0.045))) * 3.6, 0.0, 1.0);
      vec3 shade = mix(middle, vec3(0.82, 0.86, 0.95), 0.62);
      result.rgb = mix(c, mix(shade, vec3(1.0, 0.98, 0.94), lit), cloud * 0.95);`,
      {
        uniforms: {
        top: color('#1a5fc0'),
        middle: color('#5aa6ea'),
        horizon: color('#d6eaf6'),
        sunlight: color('#fff1dc'),
        sun: { value: SUN.clone().normalize() },
        },
        head: `uniform vec3 top, middle, horizon, sunlight, sun;
          float heap(vec2 q) {
            // Blends across the back, where the picture's two edges meet.
            float back = smoothstep(2.4, 3.14159, abs(q.x));
            float n = mix(fbm(vec3(q * vec2(4.2, 7.6), 0.0)), fbm(vec3(abs(q.x) * 4.2, q.y * 7.6, 9.0)), back);
            return n + (noise(vec3(abs(q.x) * 1.1, 0.0, 4.0)) - 0.5) * 0.34 - abs(q.y - 0.17) * 0.95;
          }`,
      },
    ),
  )

/** Deep space with faint colorful gas. */
export const space = (): Texture =>
  once('sky-space', () =>
    bakeBall(
      `
      vec3 q = d * 2.6 + (fbm(d * 3.0) - 0.5) * 1.6;
      result.rgb = base + violet * pow(smoothstep(0.34, 0.8, fbm(q)), 1.4) * 0.8 + blue * pow(smoothstep(0.36, 0.8, fbm(q + 7.0)), 1.5) * 0.75;`,
      {
        uniforms: { base: color('#0d0e30'), violet: color('#4a3fa8'), blue: color('#1f6fb0') },
        head: 'uniform vec3 base, violet, blue;',
      },
    ),
  )

/** Dusty daylight. Fine dust in the thin air makes the Mars sky butterscotch, and bluer near the Sun. */
const mars = (): Texture =>
  once('sky-mars', () =>
    bakeBall(
      `
      float h = max(d.y, 0.0);
      vec3 c = mix(horizon, top, smoothstep(0.0, 0.75, h));
      c *= 1.0 + (fbm(vec3(d.xz * 2.0, d.y * 9.0)) - 0.5) * 0.16;
      float s = max(dot(d, sun), 0.0);
      result.rgb = mix(c, vec3(0.78, 0.86, 0.95), pow(s, 14.0) * 0.6 + pow(s, 200.0) * 0.4);`,
      {
        uniforms: { horizon: color('#ecc09a'), top: color('#a8683f'), sun: { value: SUN.clone().normalize() } },
        head: 'uniform vec3 horizon, top, sun;',
      },
    ),
  )

/** Clouds from edge to edge, with only a bright patch where the Sun should be. The air lets little blue light through. */
const venus = (): Texture =>
  once('sky-venus', () =>
    bakeBall(
      `
      float h = max(d.y, 0.0);
      vec3 c = mix(horizon, top, smoothstep(0.0, 0.6, h));
      vec3 q = vec3(d.xz * 2.2, d.y * 7.0) + (fbm(d * 3.0) - 0.5) * 1.6;
      c = mix(c, c * vec3(0.72, 0.6, 0.5), smoothstep(0.42, 0.66, fbm(q)) * smoothstep(0.02, 0.25, h));
      float s = max(dot(d, sun), 0.0);
      result.rgb = c + horizon * (pow(s, 4.0) * 0.18 + pow(s, 24.0) * 0.2);`,
      {
        uniforms: { horizon: color('#e08a2e'), top: color('#a8480f'), sun: { value: SUN.clone().normalize() } },
        head: 'uniform vec3 horizon, top, sun;',
      },
    ),
  )

/** Orange haze from edge to edge, darker higher up. Hardly any sunlight comes through. */
const titan = (): Texture =>
  once('sky-titan', () =>
    bakeBall(
      `
      float h = max(d.y, 0.0);
      vec3 c = mix(horizon, top, smoothstep(0.0, 0.7, h));
      c *= 1.0 + (fbm(vec3(d.xz * 1.4, d.y * 8.0)) - 0.5) * 0.14;
      float s = max(dot(d, sun), 0.0);
      result.rgb = c + horizon * pow(s, 5.0) * 0.22;`,
      {
        uniforms: { horizon: color('#e29a3c'), top: color('#8a4a12'), sun: { value: SUN.clone().normalize() } },
        head: 'uniform vec3 horizon, top, sun;',
      },
    ),
  )

type Where = 'day' | 'space' | 'mars' | 'venus' | 'titan'
const PICTURES: Record<Where, () => Texture> = { day, space, mars, venus, titan }

export interface Sky {
  mesh: Group
  /** 1 is solid, 0 is invisible. */
  fade(amount: number): void
}

/** Keep it centered on the camera if the camera travels far. */
function dome(texture: Texture, distance: number, order: number): Mesh<SphereGeometry, MeshBasicMaterial> {
  const mesh = new Mesh(
    new SphereGeometry(distance, 48, 32),
    new MeshBasicMaterial({ map: texture, side: BackSide, depthWrite: false, transparent: true, fog: false }),
  )
  mesh.renderOrder = order
  mesh.frustumCulled = false
  return mesh
}

const HIGH_UP = new Color('#4f8fe8')
const WHITE = new Color('#ffffff')

/** Daylight, where there is air. */
export function daySky(where: Exclude<Where, 'space'>, distance: number): Sky {
  const mesh = new Group()
  const ball = dome(PICTURES[where](), distance, -8)
  mesh.add(ball)
  const fade = (amount: number) => {
    ball.material.opacity = amount
    // The air looks bluer and bluer on the way up.
    ball.material.color.copy(HIGH_UP).lerp(WHITE, amount)
    mesh.visible = amount > 0
  }
  return { mesh, fade }
}

export function spaceSky(distance: number): Sky {
  const mesh = new Group()
  mesh.add(dome(space(), distance, -10), stars(distance * 0.95))
  return { mesh, fade: (amount) => void (mesh.visible = amount > 0) }
}

/** An empty scene with a sky around it. */
export function sceneIn(where: Where, distance: number): { scene: Scene; sky: Sky } {
  const scene = new Scene()
  const sky = where === 'space' ? spaceSky(distance) : daySky(where, distance)
  scene.add(sky.mesh)
  reflect(scene, where)
  return { scene, sky }
}

function stars(distance: number): Points {
  const count = 2400
  const at = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const tint = new Float32Array(count * 3)
  const v = new Vector3()
  const tints = ['#ffffff', '#ffe3b8', '#bcd6ff'].map((c) => new Color(c))
  for (let i = 0; i < count; i++) {
    v.randomDirection().multiplyScalar(distance).toArray(at, i * 3)
    size[i] = 1.5 + Math.random() ** 9 * 7
    tints[i % 3].toArray(tint, i * 3)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(at, 3))
  shape.setAttribute('size', new BufferAttribute(size, 1))
  shape.setAttribute('tint', new BufferAttribute(tint, 3))
  const points = new Points(
    shape,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { grow: { value: 1.3 } },
      vertexShader: `attribute float size; attribute vec3 tint; uniform float grow; varying vec3 vTint;
        void main() { vTint = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * grow; }`,
      fragmentShader: `varying vec3 vTint;
        void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vTint * pow(max(0.0, 1.0 - r), 2.5) * 1.6, 1.0); }`,
    }),
  )
  points.onBeforeRender = (r) => void ((points.material as ShaderMaterial).uniforms.grow.value = 1.3 * (r as WebGLRenderer).getPixelRatio())
  points.renderOrder = -9
  points.frustumCulled = false
  return points
}

// ---------- What shiny things reflect ----------

const SHINE: Record<Where, { strength: number; ground?: string }> = {
  day: { strength: 0.5, ground: '#6f8a72' },
  mars: { strength: 0.5, ground: '#a55a35' },
  venus: { strength: 0.5, ground: '#8a5426' },
  titan: { strength: 0.45, ground: '#8a5426' },
  space: { strength: 0.34 },
}

/** Lets metal and paint in this scene reflect the sky around it. */
function reflect(scene: Scene, where: Where): void {
  scene.environment = once(`reflect-${where}`, () => reflections(renderer, where))
  scene.environmentIntensity = SHINE[where].strength
}

/** Reflections for any renderer. A bright patch stands in for the Sun. */
export function reflections(target: WebGLRenderer, where: Where): Texture {
  const scene = new Scene()
  // Baked skies only work in the game's own renderer.
  if (target === renderer) scene.add(dome(PICTURES[where](), 50, -1))
  else scene.background = new Color('#9cc4e8')
  const glare = new Color('#fff1dc').multiplyScalar(6)
  const sun = new Mesh(new SphereGeometry(8, 24, 16), new MeshBasicMaterial({ color: glare }))
  sun.position.copy(SUN).setLength(45)
  scene.add(sun)
  const { ground } = SHINE[where]
  if (ground) {
    const floor = new Mesh(new CircleGeometry(48, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: ground }))
    floor.position.y = -2
    scene.add(floor)
  }
  const maker = new PMREMGenerator(target)
  const { texture } = maker.fromScene(scene, 0.02)
  maker.dispose()
  return texture
}
