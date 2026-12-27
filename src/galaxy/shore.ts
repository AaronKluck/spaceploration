import { BackSide, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3, type Object3D, type Scene, type Texture } from 'three'
import { later } from '../core/engine'
import { once } from '../core/once'
import { play } from '../core/sound'
import { bakeBall } from '../world/bake'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { halo } from '../world/planets'
import { sceneIn } from '../world/sky'
import { IceShore, iceAt } from './iceShore'
import { Puffletop } from './puffletop'
import { ShellWalker } from './shellWalker'
import { star } from './star'
import type { World } from './world'

type Spot = [x: number, z: number]

/** Where everything stands. */
export interface ShorePlan {
  walkers: Spot[]
  /** x, z and size. */
  puffletops: [x: number, z: number, size: number][]
  /** From left to right, and up. It is 60 away, straight ahead of us. */
  star: [x: number, y: number]
}

const FAR = -60
const STAR_SIZE = 9
const CALM_LIGHT = 3.4

/** The made-up shore on Proxima b, where the ocean ends and the ice begins. The puzzle uses it, too. */
export class Shore {
  readonly scene: Scene
  readonly walkers: ShellWalker[]
  readonly puffletops: Puffletop[]
  readonly puffs = new Puffs(130)
  readonly star: Group
  private readonly blaze: Mesh
  private readonly land = new IceShore()
  private readonly glow = new DirectionalLight('#ff6433', CALM_LIGHT)
  /** 0 is a quiet star, and 1 is a flare. */
  flare = 0
  private shown = 0

  constructor(plan: ShorePlan) {
    this.scene = sceneIn('space', 95).scene
    // From the front, so that nothing here is only a shadow in front of the star.
    const lamp = light(this.scene, 9, new Vector3(-5, 7, 9))
    lamp.color.set('#ffdcd0')
    lamp.intensity = 2.6
    this.glow.position.set(plan.star[0] / 10, 2.4, -10)
    const dome = new Mesh(new SphereGeometry(88, 32, 24), once('shore-sky', () => new MeshBasicMaterial({ map: sunset(), side: BackSide, transparent: true, depthWrite: false })))
    dome.renderOrder = -7
    this.star = star(['#a5200c', '#ee5420', '#ffab63'])
    this.star.position.set(plan.star[0], plan.star[1], FAR)
    this.star.scale.setScalar(STAR_SIZE)
    this.blaze = halo('#ffb27a', 0, 3.2, false)
    // The sky has its own glow.
    this.star.children[1].visible = false
    this.star.add(this.blaze)
    this.scene.add(this.glow, dome, this.star, this.land.group, this.puffs.mesh)

    this.walkers = plan.walkers.map(([x, z]) => {
      const one = new ShellWalker()
      one.place(x, z)
      this.scene.add(one.group)
      return one
    })
    this.puffletops = plan.puffletops.map(([x, z, size]) => {
      const one = new Puffletop()
      one.group.position.set(x, iceAt(x, z), z)
      one.group.scale.setScalar(size)
      one.group.rotation.y = x * 2
      this.scene.add(one.group)
      return one
    })
  }

  /** Fluff flies everywhere. */
  tickle(plant: Puffletop): void {
    plant.tickle()
    play('puff')
    this.puffs.burst(plant.top(new Vector3()), 22, 1.5, 0.3 * plant.group.scale.x, ['#ff8fb0', '#ffd0dc', '#e0315f'], 1.5)
  }

  update(dt: number): void {
    // It comes in a flash, and fades slowly.
    this.shown += (this.flare - this.shown) * (1 - Math.exp(-dt * (this.flare > this.shown ? 9 : 2.5)))
    this.star.rotation.y += dt * 0.03
    this.star.scale.setScalar(STAR_SIZE * (1 + this.shown * 0.22))
    this.blaze.visible = this.shown > 0.02
    ;(this.blaze.material as unknown as { uniforms: { strength: { value: number } } }).uniforms.strength.value = this.shown * 2.6
    this.land.glow.value = this.shown
    this.glow.intensity = CALM_LIGHT + this.shown * 5
    for (const one of [...this.walkers, ...this.puffletops]) one.update(dt)
    this.puffs.update(dt)
  }
}

/** The shore as he visits it. The ids of the things are the ones in src/content/alphaCentauri.ts. */
export function shoreWorld(): World {
  const shore = new Shore({
    star: [-8.5, 6],
    walkers: [[0.2, 1.7], [-1.45, 0.6], [1.75, 0.3]],
    puffletops: [[2.35, -0.9, 1.35], [-2.5, -0.6, 1.1], [3.7, -2.4, 1.5], [-4.6, -2.6, 1.5], [5.6, -0.8, 1.2], [-6.2, -0.4, 1], [-7.6, -3.2, 1.6], [7.6, -3.4, 1.7]],
  })
  const { scene, star, walkers, puffletops } = shore
  for (const one of walkers) one.group.scale.setScalar(1.35)
  const pokes: Record<string, () => void> = {
    sunset() {
      shore.flare = 0.45
      walkers.forEach((one) => one.hide())
      later(900, () => (shore.flare = 0))
      later(1900, () => walkers.forEach((one) => one.comeOut()))
    },
    puffletop: () => puffletops.slice(0, 3).forEach((one, i) => later(i * 200, () => shore.tickle(one))),
    walker: () => walkers.forEach((one, i) => later(i * 160, () => one.cheer(2.4))),
  }
  return {
    scene,
    things: { sunset: { at: star, size: STAR_SIZE }, puffletop: { at: anchor(puffletops[0].group, 1.4), size: 0.5 }, walker: { at: anchor(walkers[0].group, 1), size: 0.35 } },
    update: (dt) => shore.update(dt),
    poke: (id) => pokes[id](),
  }
}

function anchor(on: Object3D, up: number): Object3D {
  const at = new Group()
  at.position.y = up
  on.add(at)
  return at
}

/** Red around the star, with green lights on both sides, and dark over our heads, where the real sky with its stars shows through. */
const sunset = (): Texture =>
  bakeBall(
    `
    float up = max(d.y, 0.0);
    float streak = fbm(vec3(d.xz * 2.2, d.y * 16.0));
    vec3 c = mix(low, middle, smoothstep(0.0, 0.2, up + (streak - 0.5) * 0.12));
    c = mix(c, high, smoothstep(0.14, 0.55, up));
    c += low * pow(max(dot(d, vec3(0.0, 0.0, -1.0)), 0.0), 9.0) * 0.55;
    float ray = 0.4 + 0.6 * noise(vec3(d.xz * 26.0, 0.0));
    float wave = up - 0.24 - (fbm(vec3(d.xz * 2.0, 4.0)) - 0.5) * 0.25;
    float lights = smoothstep(-0.02, 0.02, wave) * smoothstep(0.26, 0.02, wave) * ray * smoothstep(0.1, 0.4, length(d.xz - vec2(-0.14, -1.0)));
    c = mix(c, vec3(0.04, 0.75, 0.34), lights * 0.8);
    result = vec4(c, max(lights, mix(1.0, 0.35, smoothstep(0.12, 0.6, up))));`,
    { width: 1024, head: 'uniform vec3 low, middle, high;', uniforms: { low: { value: new Color('#ff8a50') }, middle: { value: new Color('#7d5a9a') }, high: { value: new Color('#12265c') } } },
  )
