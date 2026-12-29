import { DirectionalLight, Group, HemisphereLight, MathUtils, Vector3, type Color, type Object3D } from 'three'
import { calm } from '../core/engine'
import { play } from '../core/sound'
import { drummer } from '../minigames/drumBand'
import { drumsAt, type Drum, type State } from '../minigames/drumBoard'
import { Beats, hit } from '../minigames/drumMusic'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { Dishleaves } from './dishleaf'
import { ground, landAt, plants, sky } from './forestLand'
import { NeighborWorlds, STAR } from './neighborWorlds'
import type { World } from './world'

/** Where each one stands: x, z and size. */
const BAND: Record<Drum, [x: number, z: number, size: number]> = { e: [0.75, -0.7, 1], f: [-1.35, 0.7, 0.95], g: [0.1, 1.5, 0.72], h: [1.75, 0.7, 0.85] }
/** What they play here. */
const SONG: State = { e: 1, f: 0, g: 2, h: 0 }
const [LAMP, BACK, AIR] = [2.7, 2.6, 0.85]

/** The dark forest on TRAPPIST-1 e, right between day and night, with six other worlds in its sky. */
export function darkForestWorld(): World {
  return new DarkForest()
}

class DarkForest implements World {
  readonly scene = sceneIn('space', 95).scene
  readonly things: World['things']
  private readonly worlds = new NeighborWorlds()
  private readonly dome = sky(STAR.at)
  private readonly leaves = new Dishleaves(plants(), STAR.at)
  private readonly lamp = light(this.scene, 9, new Vector3(-5, 7, 9))
  private readonly back = new DirectionalLight('#ff5a34', BACK)
  private readonly air = new HemisphereLight('#b58cff', '#c4503c', AIR)
  private readonly band = (Object.keys(BAND) as Drum[]).map((drum) => ({ drum, one: drummer(drum) }))
  private readonly beats = new Beats((beat, at) => this.order(beat, at), () => undefined)
  /** Seconds that they still play. */
  private playing = 0
  private folding = 0

  constructor() {
    this.lamp.color.set('#ffd8cc')
    this.back.position.copy(STAR.at).setLength(12)
    const crowd = new Group().add(...this.band.map(({ one }) => one.group))
    for (const { drum, one } of this.band) one.group.scale.setScalar(BAND[drum][2])
    this.scene.add(this.back, this.air, this.dome, this.worlds.group, ground(), this.leaves.mesh, crowd)
    this.things = { sky: { at: anchor(this.scene, new Vector3(0.6, 3.75, -2)), size: 0.1 }, dish: { at: anchor(this.scene, new Vector3(-1.75, 1.75, -1.4)), size: 0.5 }, band: { at: anchor(crowd, new Vector3(0.2, 1.15, 1.2)), size: 0.3 } }
  }

  poke(id: string): void {
    if (id === 'sky') this.worlds.pass()
    if (id === 'dish') this.fold()
    if (id === 'band') this.start(9)
  }

  private fold(): void {
    this.folding = 2.6
    play('puff')
  }

  private start(seconds: number): void {
    if (this.playing <= 0) this.beats.restart(0.2)
    this.playing = seconds
  }

  private order(beat: number, at: number): void {
    for (const drum of drumsAt(SONG, beat % 12)) {
      hit(drum, at, 0.45)
      this.band.find((player) => player.drum === drum)!.one.hit()
    }
  }

  update(dt: number): void {
    this.worlds.update(dt)
    const { dark } = this.worlds
    if (dark > 0.5) this.start(Math.max(this.playing, 1.5))
    this.dim(dark)
    this.folding = Math.max(0, this.folding - dt)
    this.leaves.isDark = dark > 0.35 || this.folding > 0
    this.leaves.update(dt)
    this.playing -= dt
    if (this.playing > 0) this.beats.update(dt)
    this.spread()
    for (const { one } of this.band) one.update(calm.matches ? dt : dt * (this.playing > 0 ? 1.4 : 1))
  }

  /** A wide screen has more room between them. */
  private spread(): void {
    const wide = innerWidth > innerHeight ? 1.45 : 1
    for (const { drum, one } of this.band) {
      const [x, z] = [BAND[drum][0] * wide, BAND[drum][1]]
      one.group.position.set(x, landAt(x, z), z)
    }
  }

  /** A shadow falls on everything. */
  private dim(dark: number): void {
    const lit = MathUtils.lerp(1, 0.3, dark)
    this.lamp.intensity = LAMP * MathUtils.lerp(1, 0.42, dark)
    this.back.intensity = BACK * lit
    this.air.intensity = AIR * lit
    ;(this.dome.material.color as Color).setScalar(lit)
  }
}

function anchor(on: Object3D, at: Vector3): Object3D {
  const spot = new Group()
  spot.position.copy(at)
  on.add(spot)
  return spot
}
