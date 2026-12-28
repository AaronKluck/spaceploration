import { MathUtils, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { NOISE } from './shading'

/** How bright it still is in the end. */
const LEFT = 0.55

/** A star that blows up: a flash, and then a colorful shell that grows until it is about 1 to each side. A tiny white star is left. */
export class Supernova {
  readonly mesh = new Mesh(new PlaneGeometry(2.6, 2.6), paint())
  private age = 0
  private speed = 0

  constructor() {
    this.mesh.visible = false
    this.mesh.renderOrder = 6
    this.mesh.raycast = () => undefined
  }

  /** It takes this many seconds to grow. */
  start(seconds: number): void {
    this.age = 0
    this.speed = 1 / seconds
  }

  /** Everything runs backward, until nothing is left of it. */
  rewind(seconds: number): void {
    this.speed = -this.age / seconds
  }

  update(dt: number): void {
    this.age = MathUtils.clamp(this.age + this.speed * dt, 0, 1)
    this.mesh.visible = this.age > 0
    this.mesh.material.uniforms.age.value = this.age
  }
}

const paint = (): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    uniforms: { age: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float age; varying vec2 vAt;
      ${NOISE}
      void main() {
        float r = length(vAt), size = 0.04 + 0.86 * pow(age, 0.55);
        vec2 on = vAt / size;
        // Far from 0, where this noise has seams.
        float curl = noise(vec3(on * 2.1 + 40.0, 30.0));
        vec2 away = vAt / max(r, 0.001);
        float rays = noise(vec3(away * 6.0 + 40.0, length(on) * 2.2 + 30.0 + curl * 1.5));
        float fine = noise(vec3(on * 7.0 + curl * 3.0 + 40.0, 38.0)) * 0.5 + noise(vec3(on * 16.0 + 60.0, 50.0)) * 0.22 + mix(0.5, rays, smoothstep(0.05, 0.6, length(on))) * 0.45;
        float far = length(on) + (curl - 0.5) * 0.3 + (rays - 0.5) * 0.22;
        // Threads, as in real clouds that a star left behind.
        float thread = smoothstep(0.42, 0.85, fine) * 1.5;
        float shell = exp(-pow((far - 0.86) * 5.0, 2.0)), inside = smoothstep(0.95, 0.3, far);
        vec3 c = vec3(1.0, 0.16, 0.12) * shell * (0.4 + thread);
        c += vec3(0.05, 0.6, 0.62) * exp(-pow((far - 0.62) * 5.0, 2.0)) * (0.25 + thread);
        c += vec3(1.0, 0.62, 0.16) * inside * thread * 0.8 + vec3(0.5, 0.12, 0.3) * inside * 0.12;
        c *= mix(1.7, ${LEFT.toFixed(2)}, age) * smoothstep(1.3, 1.05, r);
        c += vec3(1.0, 0.95, 0.85) * exp(-r * r * 5.0) * 4.0 * exp(-age * 15.0) * smoothstep(0.0, 0.015, age);
        c += vec3(0.85, 0.93, 1.0) * exp(-r * r * 6000.0) * 2.0;
        // It hides the sky behind it, or its colors would get lost.
        gl_FragColor = vec4(c, clamp(inside * 0.85 + shell * 0.7, 0.0, 0.92) * smoothstep(1.3, 1.05, r) * smoothstep(0.0, 0.06, age));
      }`,
  })
