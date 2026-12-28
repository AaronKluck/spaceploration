import { AdditiveBlending, CatmullRomCurve3, Group, Mesh, PlaneGeometry, RingGeometry, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry, type IUniform } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { grain } from '../world/paint'
import { NOISE } from '../world/shading'

/** Seconds, for everything that flows here. It stands nearly still for anyone who wants less motion. */
const flow = { value: 0 }

/** All of this is much brighter than white, so that it also glows with full detail. */
export const BRIGHT = '2.2'

export const GLOW_VERTEX = `varying vec2 vAt; varying vec3 vPart, vSide, vEye; varying float vFar;
  void main() {
    vAt = uv; vPart = position; vSide = normalize(normalMatrix * normal);
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    vEye = normalize(-p.xyz); vFar = length(p.xyz);
    gl_Position = projectionMatrix * p;
  }`

/** Only light, on top of what is behind it. `code` sets `gl_FragColor`, by `vAt` (the uv), `vPart` (the place), `vSide` and `vEye`. */
export function glowing(code: string, uniforms: Record<string, IUniform> = {}, head = ''): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { flow, ...uniforms },
    vertexShader: GLOW_VERTEX,
    fragmentShader: `uniform float flow; varying vec2 vAt; varying vec3 vPart, vSide, vEye; ${head}
      void main() { ${code}
        gl_FragColor.rgb *= ${BRIGHT};
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

/** Lines like the ones that iron dust draws around a magnet. The poles are on the x axis. */
function fieldLines(): BufferGeometry {
  const loops: BufferGeometry[] = []
  for (const [far, count, shift] of [[1.75, 6, 0], [2.7, 8, 0.4], [3.5, 5, 0.1]]) {
    const start = Math.asin(Math.sqrt(0.97 / far))
    for (let n = 0; n < count; n++) {
      const turn = ((n + shift) / count) * Math.PI * 2
      const points = Array.from({ length: 25 }, (_, i) => {
        const angle = start + (i / 24) * (Math.PI - start * 2)
        const r = far * Math.sin(angle) ** 2
        const side = r * Math.sin(angle)
        return new Vector3(r * Math.cos(angle), side * Math.cos(turn), side * Math.sin(turn))
      })
      loops.push(new TubeGeometry(new CatmullRomCurve3(points), 40, 0.021, 5))
    }
  }
  return mergeGeometries(loops)
}

/** A star as small as a city, with a magnet stronger than anything near us. Its own radius is 1, and its poles are on the x axis. */
export class Pulsar {
  readonly group = new Group()
  /** This part turns, with the magnet and its lines. */
  readonly spinner = new Group()
  private readonly halo: Mesh

  constructor() {
    const ball = new Mesh(
      once('pulsar-ball', () => new SphereGeometry(1, 40, 28)),
      once('pulsar-skin', () => new ShaderMaterial({
        uniforms: { flow },
        vertexShader: GLOW_VERTEX,
        fragmentShader: `uniform float flow; varying vec3 vPart, vSide, vEye; ${NOISE}
          void main() {
            vec3 at = normalize(vPart);
            float web = abs(noise(at * 5.0 + vec3(0.0, flow * 0.12, 0.0)) - 0.5) * 2.0;
            float cracks = smoothstep(0.16, 0.0, web);
            float pole = smoothstep(0.72, 0.97, abs(at.x));
            float rim = pow(1.0 - clamp(dot(vSide, vEye), 0.0, 1.0), 2.0);
            vec3 color = mix(vec3(0.33, 0.56, 1.0), vec3(0.78, 0.9, 1.0), cracks * 0.8);
            color = mix(color, vec3(1.25, 1.2, 1.35), max(pole, rim * 0.8));
            gl_FragColor = vec4(color * color * ${BRIGHT} * 0.75, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      })),
    )
    const lines = new Mesh(
      once('pulsar-lines', fieldLines),
      once('pulsar-lines-skin', () => glowing(`
        float pulse = 0.5 + 0.5 * sin(vAt.x * 18.85 - flow * 1.6);
        float ends = 1.0 - smoothstep(0.0, 0.5, abs(vAt.x - 0.5)) * 0.35;
        gl_FragColor = vec4(mix(vec3(0.3, 0.35, 1.0), vec3(0.5, 0.95, 1.0), pulse) * (0.28 + pulse * 0.5) * ends, 1.0);`)),
    )
    lines.renderOrder = 5
    // Always turned to us, so that it works from every side.
    this.halo = new Mesh(
      once('pulsar-halo', () => new PlaneGeometry(9, 9)),
      once('pulsar-halo-skin', () => glowing(`
        vec2 at = vAt * 2.0 - 1.0;
        float r = length(at), turn = atan(at.y, at.x);
        float rays = 0.75 + 0.25 * sin(turn * 7.0 + flow * 0.15) * sin(turn * 11.0 - flow * 0.1);
        float glow = pow(max(0.0, 1.0 - r), 3.0) * rays * 0.75 + exp(-r * 13.0) * 1.1;
        gl_FragColor = vec4(mix(vec3(0.3, 0.42, 1.0), vec3(0.8, 0.92, 1.0), glow) * glow, 1.0);`)),
    )
    this.halo.renderOrder = 4
    this.halo.onBeforeRender = (_r, _s, camera) => {
      this.halo.quaternion.copy(camera.quaternion)
      this.halo.updateMatrixWorld()
    }
    for (const mesh of [lines, this.halo]) mesh.raycast = () => undefined
    this.spinner.add(ball, lines)
    this.group.add(this.spinner, this.halo)
  }

  update(dt: number): void {
    flow.value += calm.matches ? dt * 0.1 : dt
  }
}

/** Glowing wisps that roll away from the pulsar, as they really do in the middle of the Crab. Flat, and `far` wide. */
export function wisps(near: number, far: number): Mesh {
  const mesh = new Mesh(
    new RingGeometry(near, far, 96, 1).rotateX(-Math.PI / 2),
    glowing(`
      float r = length(vPart.xz), turn = atan(vPart.z, vPart.x);
      float t = clamp((r - near) / (far - near), 0.0, 1.0);
      float bend = textureLod(rough, vec2(turn * 0.4775, r * 0.03 - flow * 0.004), 1.0).r;
      float fine = textureLod(rough, vec2(turn * 1.432, r * 0.09 - flow * 0.02), 1.0).r;
      float wave = r * 1.05 - flow * 0.55 + bend * 7.0;
      float crest = pow(0.5 + 0.5 * sin(wave), 5.0) * (0.35 + fine * 0.9);
      float side = 0.7 + 0.3 * sin(turn + 0.7);
      vec3 color = mix(vec3(0.55, 0.8, 1.0), vec3(0.5, 0.3, 1.0), smoothstep(0.0, 0.7, t));
      gl_FragColor = vec4(color * (crest * 0.3 + 0.045) * side * smoothstep(0.0, 0.08, t) * pow(1.0 - t, 1.5), 1.0);`,
      { near: { value: near }, far: { value: far }, rough: { value: grain() } },
      'uniform float near, far; uniform sampler2D rough;'),
  )
  mesh.raycast = () => undefined
  return mesh
}

export { flow as pulsarFlow }
