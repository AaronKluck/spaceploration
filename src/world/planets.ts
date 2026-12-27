import {
  AdditiveBlending,
  BackSide,
  Color,
  DataTexture,
  DataUtils,
  DoubleSide,
  FrontSide,
  Group,
  HalfFloatType,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  ObjectSpaceNormalMap,
  RedFormat,
  RepeatWrapping,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three'
import { isMade, once } from '../core/once'
import { quality } from '../core/quality'
import { bakeBall, CHART_AT } from './bake'
import { cloudTops } from './clouds'
import { gateOnGlobe } from './kuiper/gate'
import { plumes } from './neptune/plumes'
import { SUN } from './paint'
import { jets } from './saturn/enceladus'
import { rings, ringShadow } from './saturn/rings'
import { edit } from './shading'
import { Veil, VEIL_SIZE } from './veil'
import { RELIEF, worlds, type WorldId } from './worlds'

const AIR: Partial<Record<WorldId, { color: string; strength: number }>> = {
  earth: { color: '#5db4ff', strength: 0.95 },
  mars: { color: '#ffb083', strength: 0.55 },
  venus: { color: '#ffd890', strength: 0.7 },
  // Blue haze high above the orange: https://science.nasa.gov/saturn/moons/titan/
  titan: { color: '#9a86ff', strength: 0.8 },
  neptune: { color: '#7cc4ff', strength: 0.55 },
  // Very thin, but blue: https://www.nasa.gov/missions/new-horizons-finds-blue-skies-and-water-ice-on-pluto/
  pluto: { color: '#6fb1ff', strength: 0.4 },
}

/** How bumpy the ground is, and how ragged the edges of things are, when a world is not as rocky as the rest. */
const SMOOTH: Partial<Record<WorldId, { rough: number; wander: number; grain: number }>> = {
  europa: { rough: 0.05, wander: 0.009, grain: 0.35 },
  io: { rough: 0.45, wander: 0.03, grain: 0.7 },
  titan: { rough: 0.4, wander: 0.012, grain: 0.6 },
  enceladus: { rough: 0.3, wander: 0.01, grain: 0.3 },
  triton: { rough: 0.3, wander: 0.014, grain: 0.45 },
  pluto: { rough: 0.55, wander: 0.022, grain: 0.7 },
  ruins: { rough: 0.35, wander: 0.012, grain: 0.35 },
}

/** How finely a world is drawn. The numbers are how many dots wide its pictures are, and how many triangles go around it. */
interface Detail {
  /** The world's rules are looked up this many times. This is most of the work of making a world. */
  chart: number
  picture: number
  ball: number
}

const FINE: Detail = { chart: 1024, picture: 3072, ball: 256 }
const MEDIUM: Detail = { chart: 512, picture: 1536, ball: 160 }
const COARSE: Detail = { chart: 256, picture: 768, ball: 96 }

/** On a map a world is small, so it can be made much faster. */
const detailFor = (isFar: boolean): Detail => (quality.light ? (isFar ? COARSE : MEDIUM) : isFar ? MEDIUM : FINE)

interface Map2D {
  color: DataTexture
  height: DataTexture
  heights: Float32Array
  detail: Detail
}

/** Writes down the world's rules as two small flat maps: color and height. */
function chart(id: WorldId, detail: Detail): Map2D {
  const W = detail.chart
  const H = W / 2
  const colors = new Uint8Array(W * H * 4)
  const heights = new Float32Array(W * H)
  const halves = new Uint16Array(W * H)
  const dir = new Vector3()
  const c = new Color()
  const rgb = { r: 0, g: 0, b: 0 }
  for (let y = 0; y < H; y++) {
    const theta = (1 - (y + 0.5) / H) * Math.PI
    for (let x = 0; x < W; x++) {
      const phi = ((x + 0.5) / W) * Math.PI * 2
      dir.set(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta))
      const here = worlds[id].surface(dir)
      c.set(here.color).getRGB(rgb, SRGBColorSpace)
      const i = y * W + x
      colors.set([rgb.r * 255, rgb.g * 255, rgb.b * 255, 255], i * 4)
      heights[i] = here.height
      halves[i] = DataUtils.toHalfFloat(here.height)
    }
  }
  const color = new DataTexture(colors, W, H)
  color.colorSpace = SRGBColorSpace
  const height = new DataTexture(halves, W, H, RedFormat, HalfFloatType)
  for (const t of [color, height]) {
    t.wrapS = RepeatWrapping
    t.minFilter = t.magFilter = LinearFilter
    t.needsUpdate = true
  }
  return { color, height, heights, detail }
}

/** Shared by both pictures below: rough, natural edges instead of the chart's smooth ones. */
const HEAD = `
  uniform sampler2D chart, heights;
  vec3 wander(vec3 d) {
    vec3 pull = vec3(fbm(d * 7.0), fbm(d * 7.0 + 11.0), fbm(d * 7.0 + 23.0)) - 0.5;
    pull += (vec3(fbm(d * 40.0), fbm(d * 40.0 + 5.0), fbm(d * 40.0 + 9.0)) - 0.5) * 0.35;
    return normalize(d + pull * WANDER);
  }
  ${CHART_AT}
  float wetness(vec3 c) { return WET * smoothstep(0.12, 0.3, c.b - c.r) * smoothstep(0.0, 0.2, c.b - c.g); }
  float ground(vec3 d) {
    vec3 w = wander(d);
    float h = 0.0;
    for (int i = 0; i < 9; i++) h += textureLod(heights, spotOf(near(w, i, 0.007)), 0.0).r;
    float rough = fbm(d * 7.0) * 0.5 + fbm(d * 24.0) * 0.16 + fbm(d * 70.0) * 0.05;
    return h / 9.0 * 0.5 + rough * ROUGH * (1.0 - wetness(textureLod(chart, spotOf(w), 0.0).rgb));
  }`

const headFor = (id: WorldId): string =>
  HEAD.replace('WANDER', String(SMOOTH[id]?.wander ?? (id === 'earth' || id === 'mars' ? 0.06 : 0.03)))
    .replace('ROUGH', String(0.085 * (SMOOTH[id]?.rough ?? 1)))
    .replace('WET', id === 'earth' ? '1.0' : '0.0')

/** Color, with how wet it is in the fourth number. */
function skin(id: WorldId, map: Map2D): Texture {
  return bakeBall(
    `
    vec3 w = wander(d);
    vec3 c = chartAt(w, 0.009);
    float wet = wetness(c);
    float grain = fbm(d * 16.0) - 0.5 + (fbm(d * 60.0) - 0.5) * 0.5;
    c *= 1.0 + grain * mix(${SMOOTH[id]?.grain ?? (id === 'earth' ? 0.75 : 0.95)}, 0.2, wet);
    ${id === 'earth' ? 'c = mix(c, c * vec3(0.4, 0.6, 0.84), wet * (0.65 + grain));' : ''}
    ${id === 'mars' ? 'c = mix(c, c * vec3(1.05, 0.82, 0.68), smoothstep(0.42, 0.62, fbm(d * 3.0)));' : ''}
    result = vec4(c, 1.0 - wet);`,
    { uniforms: { chart: { value: map.color }, heights: { value: map.height } }, head: headFor(id), width: map.detail.picture },
  )
}

/** Which way each dot of the surface leans, so light shows every bump. */
function lean(id: WorldId, map: Map2D): Texture {
  return bakeBall(
    `
    vec3 side = normalize(cross(d, abs(d.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 other = cross(d, side);
    float e = 0.0025, here = ground(d);
    vec3 n = d - side * (ground(normalize(d + side * e)) - here) / e - other * (ground(normalize(d + other * e)) - here) / e;
    result = vec4(normalize(n) * 0.5 + 0.5, 1.0);`,
    { uniforms: { chart: { value: map.color }, heights: { value: map.height } }, head: headFor(id), width: map.detail.picture, data: true },
  )
}

const fire = (width: number): Texture =>
  bakeBall(
    `
    vec3 swirl = d * 5.0 + (fbm(d * 4.0) - 0.5) * 2.4;
    float cells = fbm(swirl * 3.4) * 0.55 + fbm(d * 46.0) * 0.45;
    float hot = smoothstep(0.32, 0.62, cells);
    result.rgb = mix(vec3(0.85, 0.2, 0.01), vec3(1.0, 0.5, 0.06), hot);
    result.rgb = mix(result.rgb, vec3(1.0, 0.85, 0.42), smoothstep(0.54, 0.74, cells));`,
    { width },
  )

const cloudCover = (): Texture =>
  bakeBall(
    `
    vec3 swirl = d * vec3(2.4, 4.2, 2.4) + (fbm(d * 3.0) - 0.5) * 2.2;
    float n = fbm(swirl) + (fbm(d * 22.0) - 0.5) * 0.35;
    result = vec4(vec3(smoothstep(0.52, 0.76, n)), 1.0);`,
    { data: true },
  )

/** A ball of radius 1, pushed in and out by the world's heights. */
function reliefBall({ heights, detail }: Map2D): BufferGeometry {
  const W = detail.chart
  const H = W / 2
  // The bumps are as smooth on a small map as on a big one.
  const reach = Math.round(W / 512)
  const spots = (reach * 2 + 1) ** 2
  const g = new SphereGeometry(1, detail.ball, detail.ball / 2)
  const p = g.getAttribute('position')
  const uv = g.getAttribute('uv')
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    const x = Math.floor(uv.getX(i) * W)
    const y = Math.min(H - 1 - reach, Math.max(reach, Math.floor(uv.getY(i) * H)))
    let h = 0
    for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) h += heights[(y + b) * W + ((x + a + W) % W)]
    v.fromBufferAttribute(p, i).multiplyScalar(1 + (h / spots) * RELIEF)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}

const near = (id: WorldId): string => `planet-${id}`
const far = (id: WorldId): string => `far-planet-${id}`

export const isPrepared = (id: WorldId): boolean => isMade(near(id)) || isMade(far(id))

/** Makes a planet's shape and pictures ahead of time, so opening a screen does not stutter. */
export const preparePlanet = (id: WorldId, isFar: boolean): Looks =>
  // Once he has been there, the map can use the better one too.
  once(isFar && !isMade(near(id)) ? far(id) : near(id), () => makeLooks(id, detailFor(isFar)))

interface Looks {
  geometry: BufferGeometry
  material: Material
}

function makeLooks(id: WorldId, detail: Detail): Looks {
  if (id === 'sun') {
    const material = new MeshBasicMaterial({ map: fire(detail.picture), color: new Color(1.3, 1.2, 1.1) })
    return { geometry: sphere(1), material }
  }
  const map = chart(id, detail)
  const { storms, haze, wideRings } = worlds[id]
  const material = storms ? new MeshPhysicalMaterial({ map: cloudTops(map.color, storms, haze, detail.picture), roughness: 0.95 }) : groundMaterial(id, map)
  if (wideRings) ringShadow(material as MeshPhysicalMaterial)
  const geometry = reliefBall(map)
  map.color.dispose()
  map.height.dispose()
  return { geometry, material }
}

const groundMaterial = (id: WorldId, map: Map2D): Material =>
  edit(
    new MeshPhysicalMaterial({ map: skin(id, map), normalMap: lean(id, map), normalMapType: ObjectSpaceNormalMap, roughness: 0.88 }),
    'planet',
    // Water is smoother than land.
    { rough: 'roughnessFactor = mix(0.45, roughnessFactor, sampledDiffuseColor.a);' },
  )

const sphere = (size: number): BufferGeometry => once(`sphere-${size}`, () => new SphereGeometry(size, 96, 64))

/** A planet of radius 1. The inner ball spins; the outer group holds the tilt. */
export function planet(id: WorldId, isFar = false): { group: Group; ball: Mesh; veil?: Veil } {
  const { geometry, material } = preparePlanet(id, isFar)
  const ball = new Mesh(geometry, material)
  const group = new Group()
  group.add(ball)
  if (id === 'earth') ball.add(cloudShell())
  // Added to the ball so that it goes wherever the ball goes. It looks the same from every side.
  if (id === 'sun') ball.add(halo('#ff8a1f', 0.6, 1.6, false))
  const world = worlds[id]
  if (world.wideRings) ball.add(rings())
  if (world.jets) ball.add(jets(world.jets))
  const veil = world.veiled ? new Veil(id === 'titan' ? 'haze' : 'clouds') : undefined
  if (veil) ball.add(veil.mesh)
  if (world.plumes) ball.add(plumes(world.plumes))
  if (world.gate) ball.add(gateOnGlobe(isFar))
  const air = AIR[id]
  const airSize = veil ? VEIL_SIZE + 0.005 : id === 'earth' ? 1.022 : 1.012
  if (air) ball.add(edgeGlow(air.color, air.strength, airSize), halo(air.color, air.strength, 1.2, true))
  if (world.rings) ball.add(thinRings(world.rings))
  group.rotation.set(0, world.lean ?? 0, world.tilt)
  return { group, ball, veil }
}

/** Taps go through these to the planet. */
function thinRings(rings: { far: number; wide: number; color: string }[]): Group {
  const group = new Group()
  for (const { far, wide, color } of rings) {
    const material = new MeshPhysicalMaterial({ color, roughness: 1, side: DoubleSide, transparent: true, opacity: 0.85, emissive: color, emissiveIntensity: 0.12 })
    const ring = new Mesh(new RingGeometry(far - wide, far + wide, quality.light ? 96 : 160).rotateX(Math.PI / 2), material)
    ring.raycast = () => undefined
    group.add(ring)
  }
  return group
}

function cloudShell(): Mesh {
  const clouds = once('clouds', () => new MeshPhysicalMaterial({ alphaMap: cloudCover(), transparent: true, roughness: 1, depthWrite: false }))
  const shell = new Mesh(sphere(1.02), clouds)
  shell.renderOrder = 1
  return shell
}

/** Air seen edge-on, over the day side. */
const edgeGlow = (color: string, strength: number, size: number): Mesh =>
  glow(color, strength, size, FrontSide, 'pow(1.0 - facing, 2.8) * 0.7 * day')

/** A soft light around the outside. Around a planet, only its day side glows. */
export function halo(color: string, strength: number, size: number, sunlit: boolean): Mesh {
  const edge = Math.sqrt(1 - 1 / size ** 2).toFixed(3)
  return glow(color, strength, size, BackSide, `pow(smoothstep(0.0, ${edge}, facing), 3.0) * 0.45${sunlit ? ' * day' : ''}`)
}

function glow(color: string, strength: number, size: number, side: typeof FrontSide | typeof BackSide, amount: string): Mesh {
  const material = new ShaderMaterial({
    side,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { color: { value: new Color(color) }, strength: { value: strength }, sun: { value: SUN.clone().normalize() } },
    vertexShader: `varying vec3 vNormal2, vEye, vWorld;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vNormal2 = normalize(normalMatrix * normal);
        vWorld = normalize(mat3(modelMatrix) * normal);
        vEye = normalize(-p.xyz);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform vec3 color, sun; uniform float strength; varying vec3 vNormal2, vEye, vWorld;
      void main() {
        float facing = abs(dot(normalize(vNormal2), normalize(vEye)));
        float day = 0.12 + smoothstep(-0.35, 0.6, dot(normalize(vWorld), sun));
        gl_FragColor = vec4(color * ${amount} * strength, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(sphere(size), material)
  mesh.renderOrder = 2
  // Taps go through to the planet.
  mesh.raycast = () => undefined
  return mesh
}
