import { BackSide, Color, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry, Vector3, type Object3D, type Texture } from 'three'
import { calm, later } from '../core/engine'
import { once } from '../core/once'
import { play } from '../core/sound'
import { lavaLevel } from '../minigames/lavaModels'
import { bakeBall } from '../world/bake'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { halo } from '../world/planets'
import { sceneIn } from '../world/sky'
import { GlassGrass } from './glassGrass'
import { Glasshopper, LittleOne, squashAt } from './glasshopper'
import { LavaBubbles } from './lavaBubbles'
import { edgeAt, ground, landAt, meadow, rafts, rocks, SEA, VOLCANOES, volcanoes } from './lavaLand'
import { LavaSea } from './lavaSea'
import { star } from './star'
import type { World } from './world'

/** How much higher a wave comes. */
const TIDE = 0.34
/** Its horizon. The star is farther away, so the lava hides its lower half. */
const SEA_END = -52
const SEA_WIDTH = 170
/** It looks more than sixty times as wide as our Sun, which is about half a degree: 16 degrees to each side. */
const STAR = { at: new Vector3(-9, 5.5, -64), size: 18.5 }

const HOP = { seconds: 0.6, high: 0.75 }
const GLOW = ['#fff0b0', '#ffb347', '#ff6a2a']

/** The shore of the lava ocean on 55 Cancri e, right between day and night. Same colors as the planet in cancriPlanets.ts. */
export function lavaShoreWorld(): World {
  return new LavaShore()
}

class LavaShore implements World {
  readonly scene = sceneIn('space', 95).scene
  readonly things: World['things']
  private readonly sea = new LavaSea({}, SEA_WIDTH)
  private readonly puffs = new Puffs(150)
  private readonly bubbles = new LavaBubbles(this.puffs, () => new Vector3(Math.random() * 12 - 6, SEA, -3.6 - Math.random() * 7), 7)
  private readonly sun = star(['#ee7d10', '#ffb52a', '#ffe78c'])
  private readonly grass = new GlassGrass(meadow())
  private readonly rafts = rafts()
  private readonly hopper = new Glasshopper()
  private readonly little = [0, 1, 2].map((i) => new LittleOne(i))
  private time = 0
  /** From 0 to 1: the big wave that the star pulls up. */
  private pull = 0
  private isPulling = false
  /** Hops still to do, and how far it is in this one. */
  private hops = 0
  private hop = 0

  constructor() {
    this.scene.add(...this.lights(), sky(), this.sun, this.sea.mesh, ground(), rocks(), ...volcanoes(), this.grass.mesh, ...this.rafts, this.hopper.group, ...this.little.map(({ group }) => group), this.bubbles.group, this.puffs.mesh)
    this.sun.position.copy(STAR.at)
    this.sun.scale.setScalar(STAR.size)
    // The sky has its own glow.
    this.sun.children[1].visible = false
    this.sun.add(halo('#ff8a2a', 0.75, 1.22, false))
    this.sea.mesh.position.z = SEA_WIDTH / 2 + SEA_END
    this.hopper.group.scale.setScalar(1.35)
    this.hopper.group.position.set(-0.3, landAt(-0.3, 1.3), 1.3)
    this.little.forEach(({ group }, i) => {
      const [x, z] = [[-1.05, 2], [0.85, 1.75], [0.5, 0.5]][i]
      group.position.set(x, landAt(x, z), z)
      group.scale.setScalar(1.3)
    })
    this.things = { sun: { at: anchor(this.scene, new Vector3(-1.15, 3.5, -2)), size: 0.1 }, hair: { at: anchor(this.scene, new Vector3(-1.62, 0.8, 0.3)), size: 0.5 }, hopper: { at: anchor(this.hopper.group, new Vector3(0, 1.05, 0)), size: 0.35 } }
  }

  poke(id: string): void {
    if (id === 'sun') this.pullUp()
    if (id === 'hair') this.blow()
    if (id === 'hopper') this.hops = 4
  }

  private pullUp(): void {
    this.isPulling = true
    play('hum')
    later(2600, () => {
      this.isPulling = false
      play('puff')
      for (let i = 0; i < 9; i++) this.puffs.burst(new Vector3(i * 1.3 - 5.2, SEA + 0.4, edgeAt(i * 1.3 - 5.2)), 6, 2.2, 0.3, GLOW, 1)
    })
  }

  private blow(): void {
    this.grass.gust(3.4)
    play('puff')
    play('chimes')
  }

  update(dt: number): void {
    this.time += dt * (calm.matches ? 0.3 : 1)
    this.pull = MathUtils.damp(this.pull, this.isPulling ? 1 : 0, 1.8, dt)
    lavaLevel.value = SEA + Math.sin(this.time * 0.55) * 0.05 + this.pull * TIDE
    this.sea.mesh.position.y = lavaLevel.value
    this.sea.update(dt)
    this.sun.rotation.y += dt * 0.02
    this.sun.scale.setScalar(STAR.size * (1 + this.pull * 0.03))
    this.rafts.forEach((raft, i) => (raft.position.y = lavaLevel.value + Math.sin(this.time * 1.3 + i * 2) * 0.03))
    this.grass.update(dt)
    this.bubbles.group.position.y = lavaLevel.value - SEA
    this.bubbles.update(dt)
    this.smoke(dt)
    this.puffs.update(dt)
    this.play(dt)
  }

  /** It hops on the spot, and turns a bit each time. */
  private play(dt: number): void {
    if (this.hops) this.hop += dt / HOP.seconds
    if (this.hop >= 1) {
      this.hop = 0
      this.hops--
    }
    const { position, rotation } = this.hopper.group
    const air = Math.sin(MathUtils.clamp((this.hop - 0.14) / 0.72, 0, 1) * Math.PI)
    if (this.hops && this.hop < dt / HOP.seconds + 0.001) play('boing')
    this.hopper.squash = this.hops ? squashAt(this.hop) : 0
    position.y = landAt(position.x, position.z) + air * HOP.high
    if (air) rotation.y += dt * 2.6
    this.hopper.update(dt)
    for (const one of this.little) one.update(this.hops ? dt * 1.7 : dt)
  }

  /** The volcanoes far away throw up dust. */
  private smoke(dt: number): void {
    if (Math.random() > dt * 5) return
    const [x, y, z, size] = VOLCANOES[Math.floor(Math.random() * VOLCANOES.length)]
    this.puffs.add(new Vector3(x, y + size * 0.62, z), new Vector3(0.5, 1.3 + Math.random(), 0), size * 0.22, 2.6, Math.random() < 0.4 ? '#ffb347' : '#7a4a63')
  }

  private lights(): Object3D[] {
    const lamp = light(this.scene, 8, new Vector3(-5, 7, 9))
    lamp.color.set('#ffd9bd')
    lamp.intensity = 2.4
    const back = new DirectionalLight('#ff9430', 0.8)
    back.position.set(-3, 2.6, -10)
    return [back, new HemisphereLight('#c78bff', '#ff4a10', 0.8)]
  }
}

function sky(): Mesh {
  const dome = new Mesh(new SphereGeometry(88, 32, 24), once('lava-sky', () => new MeshBasicMaterial({ map: evening(), side: BackSide, transparent: true, depthWrite: false })))
  dome.renderOrder = -7
  return dome
}

/** Gold around the star, then violet, and the night with its stars overhead. Bands of clouds made of lava drops hang in it. */
const evening = (): Texture =>
  bakeBall(
    `
    float up = max(d.y, 0.0), near = max(dot(d, normalize(vec3(-9.0, 5.5, -64.0))), 0.0);
    float wisp = fbm(vec3(d.xz * 2.4, d.y * 9.0));
    vec3 c = mix(low, middle, smoothstep(0.02, 0.26, up + (wisp - 0.5) * 0.1));
    c = mix(c, high, smoothstep(0.2, 0.62, up));
    c = mix(c, low, pow(near, 14.0) * 0.7);
    float cloud = fbm(vec3(d.xz * 3.2 + 4.0, d.y * 15.0) + fbm(d * 5.0) * 0.9);
    float thick = smoothstep(0.5, 0.66, cloud) * smoothstep(0.03, 0.12, up) * smoothstep(0.62, 0.3, up);
    c = mix(c, mix(rain, low * 1.25, smoothstep(0.66, 0.5, cloud)), thick * 0.85);
    result = vec4(c, max(thick, mix(1.0, 0.3, smoothstep(0.2, 0.7, up))));`,
    { width: 1024, head: 'uniform vec3 low, middle, high, rain;', uniforms: { low: { value: new Color('#ff9a3c') }, middle: { value: new Color('#a03a6e') }, high: { value: new Color('#1c1046') }, rain: { value: new Color('#5b2148') } } },
  )

function anchor(on: Object3D, at: Vector3): Object3D {
  const spot = new Group()
  spot.position.copy(at)
  on.add(spot)
  return spot
}
