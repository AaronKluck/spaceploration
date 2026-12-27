import { AdditiveBlending, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { clock, NOISE } from '../world/shading'

/** How long it goes on, in seconds. */
const SECONDS = 1.6
/** How wide the band is that the bolts wiggle in. */
const WIDE = 0.5

/** Bolts of lightning between two places. */
export class Zap {
  readonly mesh = new Mesh(new PlaneGeometry(1, 1), bolts())
  private left = 0

  constructor() {
    this.mesh.visible = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.renderOrder = 6
    this.mesh.raycast = () => undefined
  }

  start(): void {
    this.left = SECONDS
  }

  /** The flat band turns around its long side until it faces us. */
  update(dt: number, from: Vector3, to: Vector3): void {
    this.left = Math.max(0, this.left - dt)
    this.mesh.visible = this.left > 0
    if (!this.left) return
    const along = to.clone().sub(from)
    const across = new Vector3(0, 0, 1).cross(along).setLength(WIDE)
    this.mesh.matrix.copy(new Matrix4().makeBasis(along, across, new Vector3(0, 0, 1))).setPosition(from.clone().addScaledVector(along, 0.5))
    this.mesh.material.uniforms.power.value = Math.min(1, this.left * 3)
  }
}

const bolts = (): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { clock, power: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float clock, power; varying vec2 vAt;
      ${NOISE}
      void main() {
        float light = 0.0, room = sin(vAt.x * 3.14159), beat = floor(clock * 16.0);
        for (int i = 0; i < 3; i++) {
          float bend = (fbm(vec3(vAt.x * 5.0, beat * 1.7, float(i) * 9.0)) - 0.5) * 1.5 * room + (float(i) - 1.0) * 0.16 * room;
          light += 0.012 / (abs(vAt.y - 0.5 - bend) + 0.008) - 0.02;
        }
        float edge = smoothstep(0.0, 0.12, vAt.y) * smoothstep(1.0, 0.88, vAt.y);
        gl_FragColor = vec4(vec3(0.55, 0.7, 1.0) * pow(max(0.0, light ) * 0.55, 1.8) * edge * power, 1.0);
        #include <colorspace_fragment>
      }`,
  })
