import { BackSide, Color, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import { quality } from '../core/quality'
import { sceneIn } from '../world/sky'
import { star } from './star'

/** One of the two suns: where it is in the sky, where its light comes from, and how much it lights up. */
export interface SunPlan {
  at: [x: number, y: number, z: number]
  size: number
  light: [x: number, y: number, z: number]
}

export const GOLD_SUN: [string, string, string] = ['#e08a1e', '#ffc65a', '#fff0c0']
export const RED_SUN: [string, string, string] = ['#a5200c', '#ee5420', '#ffab63']
/** How far away the sky is. */
const DOME = 88
/** The red one is much dimmer, but he still has to see its shadow. `fill` comes from everywhere, and makes shadows weaker. */
const BRIGHT = { gold: 3.2, red: 2.2, fill: 1.7 }

/**
 * The sky of the moon with two suns. Both can go up and down. When they are both down, it is dark, and the stars come out.
 * `down` is how far a sun sinks until it is gone.
 */
export class TwoSuns {
  readonly scene: Scene = sceneIn('space', 95).scene
  readonly gold: Group
  readonly red: Group
  readonly lights: { gold: DirectionalLight; red: DirectionalLight }
  private readonly fill = new HemisphereLight('#ffe3d6', '#8a6a8e', 1.5)
  private readonly sky = skyMaterial()
  private readonly dome = new Mesh(new SphereGeometry(DOME, 32, 24), this.sky)
  /** How high each sun should be: 1 is up, and 0 is gone. */
  readonly up = { gold: 1, red: 1 }
  private readonly now = { gold: 1, red: 1 }

  constructor(
    private readonly plan: { gold: SunPlan; red: SunPlan; down: number },
    private readonly bright = BRIGHT,
    /** How much of the scene gets shadows. Without it there are none. */
    reach = 0,
  ) {
    this.gold = star(GOLD_SUN)
    this.red = star(RED_SUN)
    this.lights = { gold: lamp('#ffd48a', reach), red: lamp('#ff6a3c', reach) }
    this.dome.renderOrder = -7
    this.dome.raycast = () => undefined
    this.gold.scale.setScalar(plan.gold.size)
    this.red.scale.setScalar(plan.red.size)
    this.scene.add(this.dome, this.gold, this.red, this.fill, ...Object.values(this.lights).flatMap((light) => [light, light.target]))
    this.update(0)
  }

  /** From 0, bright, to 1, when both suns are down. */
  get night(): number {
    return 1 - MathUtils.clamp(this.now.gold * 0.8 + this.now.red * 0.35, 0, 1)
  }

  /** For a camera that is not in the middle, and that sees only a small part of the sky: all the colors fit into that part. */
  seenFrom(eye: Vector3, far: number, zoom: number): void {
    this.dome.position.copy(eye)
    this.dome.scale.setScalar(far / DOME)
    this.sky.uniforms.zoom.value = zoom
  }

  update(dt: number): void {
    for (const sun of ['gold', 'red'] as const) {
      this.now[sun] = MathUtils.damp(this.now[sun], this.up[sun], 1.5, dt)
      const [up, { at, light }] = [this.now[sun], this.plan[sun]]
      this[sun].position.set(at[0], at[1] - (1 - up) * this.plan.down, at[2])
      this[sun].rotation.y += dt * 0.03
      // The lower it is, the longer the shadows.
      this.lights[sun].position.set(light[0], light[1] * MathUtils.lerp(0.2, 1, up), light[2])
      this.lights[sun].intensity = this.bright[sun] * MathUtils.smoothstep(up, 0.08, 0.6)
      this.sky.uniforms[sun].value.copy(this[sun].position).sub(this.dome.position).normalize()
      this.sky.uniforms[`${sun}Up`].value = MathUtils.smoothstep(up, -0.2, 0.8)
    }
    this.fill.intensity = 0.55 + (this.bright.fill - 0.55) * (1 - this.night)
    this.sky.uniforms.night.value = this.night
  }
}

function lamp(color: string, reach: number): DirectionalLight {
  const light = new DirectionalLight(color)
  if (!reach) return light
  light.castShadow = true
  light.shadow.mapSize.setScalar(quality.light ? 1024 : 2048)
  Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 5 })
  light.shadow.bias = -0.0006
  light.shadow.normalBias = 0.04
  light.shadow.radius = 2
  return light
}

const color = (c: string) => ({ value: new Color(c) })

/** Warm around the suns, teal above, and mist far below. At night, the real sky with its stars shows through. */
const skyMaterial = (): ShaderMaterial =>
  new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: { gold: { value: new Vector3() }, red: { value: new Vector3() }, goldUp: { value: 1 }, redUp: { value: 1 }, night: { value: 0 }, zoom: { value: 1 }, low: color('#ffc9a3'), middle: color('#c98bb0'), high: color('#2f5f86'), mist: color('#7d5a9a') },
    vertexShader: 'varying vec3 vWay; void main() { vWay = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vWay; uniform vec3 gold, red, low, middle, high, mist; uniform float goldUp, redUp, night, zoom;
      void main() {
        vec3 d = normalize(vWay);
        float up = d.y * zoom, narrow = zoom * zoom, soft = inversesqrt(zoom);
        vec3 c = mix(mix(low, middle, smoothstep(-0.05, 0.2, up)), high, smoothstep(0.15, 0.6, up));
        c = mix(c, mist, smoothstep(-0.1, -0.5, up));
        c = mix(c, vec3(0.03, 0.025, 0.09), night * 0.93);
        c += vec3(1.0, 0.62, 0.2) * pow(max(dot(d, gold), 0.0), 26.0 * narrow) * 0.55 * soft * goldUp;
        c += vec3(1.0, 0.22, 0.1) * pow(max(dot(d, red), 0.0), 40.0 * narrow) * 0.6 * soft * redUp;
        gl_FragColor = vec4(c, mix(1.0, 0.45, night * smoothstep(0.0, 0.3, up)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
