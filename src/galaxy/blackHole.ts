import { CanvasTexture, DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, NormalBlending, Object3D, PlaneGeometry, RepeatWrapping, RGFormat, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3 } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'

/**
 * A black hole that bends light the way a real one does, close to NASA's simulations:
 * https://science.nasa.gov/universe/black-holes/new-nasa-black-hole-visualization-takes-viewers-beyond-the-brink/
 * Following light around a black hole is slow. But the hole is round, so all light that passes at the same distance takes
 * the same way. Those ways are worked out once, in `paths`, and every dot of the picture only looks its own one up.
 *
 * All distances are in units of the hole's own radius (its event horizon).
 */

/** Light that passes closer than this falls in, so this is how big the dark ball looks. */
const EDGE = Math.sqrt(27) / 2
/** How far out the picture goes, how far away we are, and where the glowing gas begins and ends. */
const REACH = 15
const AWAY = 32
export const GAS = { from: 2.7, solid: 7.5, to: 13.4 }
/** The table: how many ways of the light, and how many spots on each. */
const [WAYS, SPOTS] = [512, 256]
/** Half a turn is straight past the hole. Light can go around farther than that. */
const TURN = Math.PI * 2

/** Finer near the edge of the dark ball, where the light goes around the hole. `s` goes from -1 to 1. */
const missBy = (s: number): number => (s < 0 ? EDGE - EDGE * s * s : EDGE + (REACH * 1.45 - EDGE) * s * s)

/**
 * For every way of the light: how close it is to the hole after each bit of its turn (1 is at the hole, and 0 is far away),
 * and into which direction it leaves in the end.
 */
const paths = (): DataTexture =>
  once('black-hole-paths', () => {
    const data = new Uint16Array(WAYS * SPOTS * 2)
    const fine = 6
    const step = TURN / (SPOTS - 1) / fine
    for (let i = 0; i < WAYS; i++) {
      const miss = Math.max(0.02, missBy(((i + 0.5) / WAYS) * 2 - 1))
      let u = 1 / AWAY
      let v = Math.sqrt(Math.max(0, 1 / miss ** 2 - u * u + u ** 3))
      let out = TURN
      const near: number[] = []
      for (let n = 0; n < SPOTS * fine; n++) {
        if (n % fine === 0) near.push(u)
        if (u <= 0 || u >= 1) continue
        // Einstein's bent light: u'' = 1.5 u² - u.
        const half = v + (1.5 * u * u - u) * (step / 2)
        const next = u + half * step
        v = half + (1.5 * next * next - next) * (step / 2)
        if (next <= 0) out = (n + u / (u - next)) * step
        u = Math.min(1, Math.max(0, next))
      }
      near.forEach((one, n) => {
        data[(n * WAYS + i) * 2] = DataUtils.toHalfFloat(one)
        data[(n * WAYS + i) * 2 + 1] = DataUtils.toHalfFloat(out)
      })
    }
    const table = new DataTexture(data, WAYS, SPOTS, RGFormat, HalfFloatType)
    table.minFilter = table.magFilter = LinearFilter
    table.needsUpdate = true
    return table
  })

/** Streaks of gas around the hole, in red, finer ones in green, and hot clumps in blue. It repeats both ways. */
export const streaks = (): CanvasTexture =>
  once('black-hole-streaks', () => {
    const [wide, tall] = [512, 256]
    const canvas = document.createElement('canvas')
    canvas.width = wide
    canvas.height = tall
    const c = canvas.getContext('2d')!
    const image = c.createImageData(wide, tall)
    const layer = (across: number, up: number, seed: number) => {
      const spot = (x: number, y: number) => Math.abs(Math.sin((x % across) * 127.1 + (y % up) * 311.7 + seed * 74.7) * 43758.5453) % 1
      const ease = (t: number) => t * t * (3 - 2 * t)
      return (x: number, y: number) => {
        const [a, b] = [(x / wide) * across, (y / tall) * up]
        const [i, j, p, q] = [Math.floor(a), Math.floor(b), ease(a % 1), ease(b % 1)]
        return (spot(i, j) * (1 - p) + spot(i + 1, j) * p) * (1 - q) + (spot(i, j + 1) * (1 - p) + spot(i + 1, j + 1) * p) * q
      }
    }
    const [a, b, d, e] = [layer(5, 14, 1), layer(11, 38, 2), layer(24, 84, 3), layer(40, 128, 4)]
    const [f, g] = [layer(12, 5, 5), layer(27, 13, 6)]
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        const big = a(x, y) * 0.5 + b(x, y) * 0.32 + d(x, y) * 0.18
        const small = b(x, y) * 0.3 + d(x, y) * 0.35 + e(x, y) * 0.35
        const clump = f(x, y) * 0.68 + g(x, y) * 0.32
        image.data.set([big * 255, small * 255, clump * 255, 255], (y * wide + x) * 4)
      }
    }
    c.putImageData(image, 0, 0)
    return repeating(new CanvasTexture(canvas))
  })

/** The crowd of stars behind it. In the middle of the galaxy there are very many. */
const crowd = (): CanvasTexture =>
  once('black-hole-crowd', () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const c = canvas.getContext('2d')!
    c.fillStyle = '#0b0a20'
    c.fillRect(0, 0, 1024, 1024)
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
      for (const [dx, dy] of [0, -1024, 1024].flatMap((one) => [0, -1024, 1024].map((two) => [one, two]))) {
        if (Math.abs(x + dx - 512) > 512 + r || Math.abs(y + dy - 512) > 512 + r) continue
        const paint = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
        paint.addColorStop(0, color)
        paint.addColorStop(1, `${color}00`)
        c.globalAlpha = alpha
        c.fillStyle = paint
        c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2)
      }
    }
    for (let i = 0; i < 26; i++) glow(random() * 1024, random() * 1024, 90 + random() * 190, ['#4a3fa8', '#1f6fb0', '#8a3f78'][i % 3], 0.2)
    for (let i = 0; i < 1500; i++) glow(random() * 1024, random() * 1024, 1.3 + random() ** 8 * 6, ['#ffffff', '#ffe0b0', '#bcd6ff', '#ffc890'][i % 4], 0.35 + random() * 0.65)
    c.globalAlpha = 1
    return repeating(new CanvasTexture(canvas))
  })

function repeating(texture: CanvasTexture): CanvasTexture {
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = 4
  return texture
}

export interface HoleLook {
  /** How far we look down on the gas, in degrees. 0 is right from the side. */
  above?: number
  /** How far it leans to one side, in degrees. */
  lean?: number
}

/** The black hole, with its gas and the stars behind it. `radius` is how big the dark ball looks. It always faces the camera. */
export class BlackHole {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly gas = { value: new Vector3() }
  private readonly time = { value: 40 }
  private readonly bright = { value: 1 }

  /** With `isSmall`, the bent stars end close to the hole, so that things farther behind it are not covered. */
  constructor(radius: number, look: HoleLook = {}, isSmall = false) {
    const stars = crowd()
    stars.colorSpace = SRGBColorSpace
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: { paths: { value: paths() }, streaks: { value: streaks() }, crowd: { value: stars }, gas: this.gas, time: this.time, bright: this.bright, sky: { value: isSmall ? new Vector2(4.5, 7) : new Vector2(REACH * 0.55, REACH) }, size: { value: (radius / EDGE) * REACH } },
      vertexShader: `
        uniform float size;
        varying vec2 at;
        void main() {
          at = position.xy * ${REACH.toFixed(1)};
          gl_Position = projectionMatrix * (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0) + vec4(position.xy * size * length(modelMatrix[0].xyz), 0.0, 0.0));
        }`,
      fragmentShader: SHADER,
    })
    this.mesh = new Mesh(new PlaneGeometry(2, 2), material)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -7
    this.look(look)
  }

  look({ above = 10, lean = -14 }: HoleLook): void {
    const [a, b] = [(above * Math.PI) / 180, (lean * Math.PI) / 180]
    this.gas.value.set(-Math.sin(b) * Math.cos(a), Math.cos(b) * Math.cos(a), Math.sin(a))
  }

  /** Brighter for a moment, when gas flares up. 1 is normal. */
  shine(bright: number): void {
    this.bright.value = bright
  }

  update(dt: number): void {
    this.time.value += calm.matches ? dt * 0.15 : dt
  }
}

/** A black hole of radius 1 for the stop, where other things fly around it. Behind it, they are hidden. */
export function liveHole(): Object3D & { update(dt: number, flare: number): void } {
  const hole = new BlackHole(1, { above: 13, lean: -11 }, true)
  hole.mesh.raycast = () => undefined
  // Nobody sees this ball. It is as big as the light that bends over the top, and it is also what he taps.
  const cover = new Mesh(new SphereGeometry(1.9, 32, 20), new MeshBasicMaterial({ colorWrite: false, transparent: true }))
  cover.renderOrder = -6
  return Object.assign(new Object3D().add(hole.mesh, cover), {
    update(dt: number, flare: number) {
      hole.update(dt)
      hole.shine(1 + flare * 1.3)
    },
  })
}

/** The glowing gas, for every picture of a black hole. It needs `streaks`, `gas` and `time`. */
export const GLOW = /* glsl */ `
  /** Glowing gas where the light goes through its flat ring, r from the hole. How solid it is goes into the last number. */
  vec4 glowAt(float r, float turn, float miss, vec3 side, vec3 toUs, float bright) {
    float there = smoothstep(${GAS.from.toFixed(2)}, ${(GAS.from + 0.3).toFixed(2)}, r);
    // This is 0 at the rim and 1 where the gas is solid.
    float deep = clamp((${GAS.to.toFixed(2)} - r) / ${(GAS.to - GAS.solid).toFixed(2)}, 0.0, 1.0);
    if (there * deep <= 0.0) return vec4(0.0);
    vec3 spot = cos(turn) * toUs + sin(turn) * side;
    vec3 x = normalize(cross(gas, vec3(0.0, 0.0, 1.0))), y = cross(gas, x);
    float around = atan(dot(spot, y), dot(spot, x)) / 6.2831853;
    // The gas near the hole is faster. Two pictures take turns, or it would wind up more and more.
    float speed = 1.25 * pow(r / 3.0, -1.5);
    vec2 clock = fract(time / 6.5 + vec2(0.0, 0.5));
    float high = log(r) * 1.15;
    // Both ends of the picture meet at the back, so the size of a dot is measured without that jump.
    vec2 dx = vec2(0.0, dFdx(high)), dy = vec2(0.0, dFdy(high));
    vec3 one = textureGrad(streaks, vec2(around - (clock.x - 0.5) * speed, high), dx, dy).rgb;
    vec3 two = textureGrad(streaks, vec2(around - (clock.y - 0.5) * speed + 0.37, high + 0.31), dx, dy).rgb;
    vec3 grain = mix(one, two, abs(clock.x * 2.0 - 1.0));
    // Toward the rim the gas comes apart: thin streaks go first, and thick ones reach farther out.
    float wisp = smoothstep(0.3, 0.7, grain.x * 0.55 + grain.z * 0.45);
    there *= smoothstep(0.0, 0.55, deep - (1.0 - wisp) * 0.45) * smoothstep(0.0, 0.8, deep);
    float thick = smoothstep(0.3, 0.7, grain.x) * 0.55 + grain.y * 0.35;
    // Hot clumps and dark gaps, so that he can see it go around.
    float clump = smoothstep(0.5, 0.74, grain.z);
    thick = thick * mix(0.35, 1.15, smoothstep(0.28, 0.56, grain.z)) + clump * 1.5;
    // Gas that comes toward us looks brighter, and gas that flies away looks darker.
    float spin = -miss * dot(cross(toUs, side), gas);
    float shift = sqrt(1.0 - 1.5 / r) / (1.0 - sqrt(0.5 / (r * r * r)) * spin);
    float push = pow(shift, 2.4);
    float heat = pow(3.2 / r, 1.35) * push * (0.22 + thick) * bright;
    // Yellow close to the hole, then orange, then dark red. Clumps change that only a little.
    float near = 1.0 - (r - ${GAS.from.toFixed(2)}) / 8.8;
    near += (min(thick, 1.4) - 0.75) * 0.26 + (push - 1.0) * 0.1;
    vec3 color = mix(vec3(0.42, 0.018, 0.006), vec3(0.95, 0.11, 0.012), smoothstep(0.02, 0.38, near));
    color = mix(color, vec3(1.0, 0.31, 0.03), smoothstep(0.3, 0.66, near));
    color = mix(color, vec3(1.0, 0.56, 0.07), smoothstep(0.64, 1.0, near));
    color = mix(color, vec3(1.0, 0.9, 0.6), smoothstep(1.3, 3.0, heat));
    return vec4(color * (0.08 + heat * 1.6), there);
  }`

const SHADER = /* glsl */ `
  uniform sampler2D paths, streaks, crowd;
  uniform vec3 gas;
  uniform float time, bright;
  uniform vec2 sky;
  varying vec2 at;

  const float EDGE = ${EDGE.toFixed(5)};
  const float FAR = ${(REACH * 1.45).toFixed(3)};

  vec2 pathAt(float way, float turn) {
    return texture2D(paths, vec2(way, (turn / ${TURN.toFixed(6)} * ${(SPOTS - 1).toFixed(1)} + 0.5) / ${SPOTS.toFixed(1)})).rg;
  }

${GLOW}
  void main() {
    float miss = length(at);
    if (miss > ${REACH.toFixed(1)}) discard;
    vec2 way2 = at / max(miss, 0.0001);
    vec3 side = vec3(way2, 0.0);
    float way = 0.5 + 0.5 * (miss < EDGE ? -sqrt((EDGE - miss) / EDGE) : sqrt((miss - EDGE) / (FAR - EDGE)));

    // The stars behind it, with their light bent around the hole.
    float out_ = pathAt(way, 0.0).g;
    float dot_ = fwidth(miss);
    float open = smoothstep(EDGE - dot_, EDGE + dot_, miss);
    float turned = out_ - 3.14159265;
    vec2 look = way2 * turned * 0.62;
    vec3 color = textureGrad(crowd, look + vec2(0.31, 0.44), dFdx(at) * 0.03, dFdy(at) * 0.03).rgb * open * 1.25;

    // The light crosses the flat ring of gas once in front of the hole or behind it, and again on its way around.
    float first = atan(gas.z, -dot(side, gas));
    const vec3 toUs = vec3(0.0, 0.0, 1.0);
    vec4 back = glowAt(1.0 / max(pathAt(way, first + 3.14159265).r, 0.001), first + 3.14159265, miss, side, toUs, bright);
    float reach = 1.0 / max(pathAt(way, first).r, 0.001);
    vec4 front = glowAt(reach, first, miss, side, toUs, bright);
    // The lower arc is gone behind all of the front, also where that is thin, or the two would cross.
    float hidden = max(front.a, smoothstep(${GAS.from.toFixed(2)}, ${(GAS.from + 0.3).toFixed(2)}, reach) * smoothstep(${GAS.to.toFixed(2)}, ${(GAS.to * 0.86).toFixed(2)}, reach));
    color = mix(color, back.rgb, back.a * (1.0 - hidden));
    color = mix(color, front.rgb, front.a);
    // Light that went around even more often is one thin line.
    float line = (miss - EDGE - 0.035) / max(0.03, dot_);
    color += vec3(1.0, 0.62, 0.3) * exp(-line * line) * 0.9 * (1.0 - hidden) * bright;

    float edge = max(1.0 - smoothstep(sky.x, sky.y, miss), front.a);
    gl_FragColor = vec4(color, edge);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
