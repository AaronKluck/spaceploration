import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
} from 'three'
import { once } from '../core/once'
import { COLORS, paint, solid } from '../world/paint'

/** Everything in the flyby puzzle that is not a world. It lies flat, and points to the right. */

const RAD = Math.PI / 180
/** Around something the camera can get from here. */
export const LIT = '#fff3b8'
/** Around everything in the picture that he planned here. */
export const CAUGHT = '#12c94e'
export const HEART_SIDE = '#ff8fbd'

/** A flat, gold triangle with a big dish on top and a black generator at one corner, like the real New Horizons. Its camera looks to the right. */
export function newHorizons(): Group {
  const white = once('dish-paint', () => {
    const m = paint(COLORS.white).clone()
    m.side = DoubleSide
    return m
  })
  return new Group().add(
    solid(new CylinderGeometry(0.36, 0.36, 0.13, 3).rotateY(Math.PI / 2), paint('#c4862a', 'foil')),
    solid(new SphereGeometry(0.3, 36, 14, 0, Math.PI * 2, 0, 0.95).scale(1, 0.7, 1).rotateX(Math.PI).translate(0, 0.32, 0), white),
    solid(new CylinderGeometry(0.012, 0.012, 0.26, 8).translate(0, 0.24, 0), paint(COLORS.metal, 'metal')),
    solid(new SphereGeometry(0.04, 14, 10).translate(0, 0.38, 0), COLORS.red),
    solid(new CylinderGeometry(0.06, 0.06, 0.34, 14).rotateZ(Math.PI / 2).translate(-0.42, 0, 0), COLORS.dark),
    solid(new CylinderGeometry(0.07, 0.085, 0.2, 18).rotateZ(-Math.PI / 2).translate(0.3, 0.02, 0), paint(COLORS.steel, 'metal')),
    solid(new BoxGeometry(0.1, 0.1, 0.1).translate(0.04, -0.06, 0.2), COLORS.blue),
  )
}

/** One number for each direction the camera could point: how far it sees that way, or 0 if it cannot get there. */
export const RAYS = 360

/** What the camera can see. Big things throw a shadow in it. */
export class Light {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>
  private readonly points = new Float32Array(RAYS * 9)

  constructor(reach: number) {
    const shape = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(this.points, 3))
    this.mesh = new Mesh(
      shape,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { color: { value: new Color('#ffdf8a') }, reach: { value: reach }, power: { value: 0 } },
        vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 color; uniform float reach, power; varying vec3 vAt;
          void main() {
            float far = length(vAt) / reach;
            float edge = smoothstep(0.97, 1.0, far) * 0.22;
            gl_FragColor = vec4(color * (0.36 - 0.17 * far + edge) * power, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 1
    this.mesh.position.y = -0.05
  }

  set power(power: number) {
    this.mesh.material.uniforms.power.value = power
    this.mesh.visible = power > 0.01
  }

  /** `far` gets a direction in degrees. */
  shape(far: (direction: number) => number): void {
    const ends = Array.from({ length: RAYS }, (_, i) => far((i * 360) / RAYS))
    ends.forEach((end, i) => {
      const next = ends[(i + 1) % RAYS]
      // At the edge of a shadow, the light stops at once. It does not slope.
      const both = end && next
      const [a, b] = [(i * 360) / RAYS, ((i + 1) * 360) / RAYS]
      this.points.set([0, 0, 0, Math.cos(a * RAD) * (both ? end : 0), 0, -Math.sin(a * RAD) * (both ? end : 0), Math.cos(b * RAD) * (both ? next : 0), 0, -Math.sin(b * RAD) * (both ? next : 0)], i * 9)
    })
    const at = this.mesh.geometry.getAttribute('position') as Float32BufferAttribute
    at.copyArray(this.points)
    at.needsUpdate = true
  }
}

export type Beam = Mesh<BufferGeometry, MeshBasicMaterial>

/** Light from one direction to another, in degrees, as far as `far` says for each direction in between. */
export function cone(from: number, to: number, far: (direction: number) => number): Beam {
  const slices = Math.ceil((to - from) * 2)
  const ends = Array.from({ length: slices + 1 }, (_, i) => {
    const direction = from + ((to - from) * i) / slices
    return [Math.cos(direction * RAD) * far(direction), 0, -Math.sin(direction * RAD) * far(direction)]
  })
  const points = ends.slice(1).flatMap((end, i) => [0, 0, 0, ...ends[i], ...end])
  const shape = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3))
  const mesh = new Mesh(shape, new MeshBasicMaterial({ color: '#ffd23e', transparent: true, opacity: 0.8, side: DoubleSide, depthWrite: false }))
  mesh.renderOrder = 2
  return mesh
}

const flat = (color: string, opacity: number) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide })

/** A thin circle that a moon follows. */
export const orbit = (far: number): Mesh => new Mesh(new RingGeometry(far - 0.018, far + 0.018, 160).rotateX(-Math.PI / 2), flat('#a99be0', 0.42))

/** Around a moon that the camera can get right now. */
export const halo = (size: number): Mesh<BufferGeometry, MeshBasicMaterial> => new Mesh(new RingGeometry(size + 0.13, size + 0.2, 48).rotateX(-Math.PI / 2), flat(LIT, 0.95))

/** Around the moon that he should tap next: thick and gold, so that nobody misses it. */
export const hintRing = (): Mesh<BufferGeometry, MeshBasicMaterial> => new Mesh(new RingGeometry(1, 1.45, 48).rotateX(-Math.PI / 2), flat('#ffb000', 1))

/** Shows which side of Pluto has the heart. */
export const heartSide = (reach: number): Mesh<BufferGeometry, MeshBasicMaterial> =>
  new Mesh(new RingGeometry(1.14, 1.32, 64, 1, -reach * RAD, 2 * reach * RAD).rotateX(-Math.PI / 2), flat(HEART_SIDE, 0.9))

/** A place on the way where the camera can take a picture. */
export function stopMark(): Mesh<BufferGeometry, MeshBasicMaterial> {
  return new Mesh(once('flyby-stop', () => new CircleGeometry(0.17, 32).rotateX(-Math.PI / 2)), flat('#d9d2ff', 0.9))
}

/** The straight way past Pluto. */
export function track(length: number): Mesh {
  return new Mesh(new BoxGeometry(length, 0.01, 0.045), flat('#d9d2ff', 0.5))
}
