import { Color, Group, MathUtils, Mesh, ShaderMaterial, SphereGeometry, type Texture } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { halo } from '../world/planets'
import { clock } from '../world/shading'
import { Supernova } from '../world/supernova'
import { PlanetPaths } from './planetPaths'

/** Betelgeuse up close: a ball of radius 1 with giant bubbles on it. It can show how far our planets are from the Sun, and blow up. */
export class GiantStar {
  readonly group = new Group()
  private readonly ball = new Mesh(once('giant-star', () => new SphereGeometry(1, 72, 48)), skin())
  private readonly body = new Group().add(this.ball, halo('#ff5a1f', 0.95, 1.6, false))
  private readonly nova = new Supernova()
  private readonly paths = new PlanetPaths()
  private fallsIn = false

  constructor() {
    this.nova.mesh.scale.setScalar(1.7)
    this.group.add(this.body, this.paths.group, this.nova.mesh)
  }

  /** One path after another, and then all of them fade. */
  drawPaths(): void {
    this.paths.start()
  }

  /** From 0 to 1, how much he should see of what is around the star. */
  get wide(): number {
    return this.paths.fade
  }

  fallIn(): void {
    this.paths.stop()
    this.fallsIn = true
  }

  explode(): void {
    this.body.visible = false
    this.nova.start(3)
  }

  /** Everything runs backward, and it is all as before. */
  undo(): void {
    this.nova.rewind(1)
  }

  comeBack(): void {
    this.body.visible = true
    this.fallsIn = false
  }

  update(dt: number): void {
    this.body.scale.setScalar(MathUtils.damp(this.body.scale.x, this.fallsIn ? 0.06 : 1, this.fallsIn ? 3.2 : 4, dt))
    if (!calm.matches) this.ball.rotation.y += dt * 0.008
    this.nova.update(dt)
    this.paths.update(dt)
  }
}

/** Two pictures of the same bubbles that fade into each other, darker toward the edge as on real stars. */
const skin = (): ShaderMaterial =>
  once('giant-star-skin', () =>
    new ShaderMaterial({
      uniforms: { clock, bubbles: { value: bubbles() } },
      vertexShader: 'varying vec2 vUv; varying vec3 vOut, vEye; void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vOut = normalize(normalMatrix * normal); vEye = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform float clock; uniform sampler2D bubbles; varying vec2 vUv; varying vec3 vOut, vEye;
        void main() {
          float turn = 0.5 + 0.5 * sin(clock * 0.22);
          vec3 c = mix(texture2D(bubbles, vUv).rgb, texture2D(bubbles, vUv + vec2(0.37, 0.015 * sin(clock * 0.1))).rgb, turn);
          float facing = max(0.0, dot(normalize(vOut), normalize(vEye)));
          c *= mix(vec3(0.5, 0.2, 0.18), vec3(1.0), pow(facing, 0.55));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  )

/** Only a few giant bubbles fit across, and between them it is darker. */
const bubbles = (): Texture =>
  bakeBall(
    `
    vec3 bend = d + (vec3(fbm(d * 2.2), fbm(d * 2.2 + 4.0), fbm(d * 2.2 + 8.0)) - 0.5) * 0.55;
    float big = fbm(bend * 3.4), small = fbm(bend * 11.0 + 5.0);
    float seam = 1.0 - smoothstep(0.0, 0.09, abs(noise(bend * 5.2) - 0.5));
    float hot = big * 0.75 + small * 0.4 - seam * 0.1;
    vec3 c = mix(deep, middle, smoothstep(0.38, 0.56, hot));
    result.rgb = mix(c, bright, smoothstep(0.56, 0.76, hot));`,
    { width: 1024, head: 'uniform vec3 deep, middle, bright;', uniforms: { deep: { value: new Color('#a81f08') }, middle: { value: new Color('#ee5a1c') }, bright: { value: new Color('#ffc070') } } },
  )
