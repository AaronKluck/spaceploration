import { MathUtils, PointLight, Vector3, type Object3D, type Scene } from 'three'
import type { World } from '../content/place'
import { quality } from '../core/quality'
import { Puffs } from '../world/effects'
import type { Spot } from './mirrorBoard'
import { MAST_Z, placeOf } from './mirrorPlaces'
import { groundAt } from './mirrorScenery'

const FROST = ['#ffffff', '#9fe8ff', '#ffe9a8']
const UP = new Vector3(0, 0.3, 0)
/** How brightly the crater lights up when he wins. */
const GLEAM = 20

export type Mood = 'calm' | 'happy' | 'fainted'

/** Everything that sparkles, puffs and jumps around the mirrors. */
export class MirrorEffects {
  private readonly puffs = new Puffs(200)
  /** Light that comes back up from the ice and fills the crater when he wins. */
  private readonly gleams = [new PointLight('#35c4ff', 0, 0, 1.4), new PointLight('#b48bff', 0, 0, 1.4)]
  private readonly home = new Vector3()
  private clock = 0
  /** 0 is standing, 1 is flat on the ground. */
  private lying = 0
  mood: Mood = 'calm'

  constructor(
    scene: Scene,
    private readonly buddy: Object3D,
    private readonly world: World,
  ) {
    this.gleams.forEach((gleam, i) => gleam.position.set(i ? 3.4 : -3.4, 1.9, 0.5))
    scene.add(this.puffs.mesh, buddy, ...this.gleams)
  }

  /** The astronaut waits beside the Sun catcher, on the side with more room. */
  standBeside(x: number): void {
    const [aside, z] = [x + (x < 0 ? 1.35 : -1.35), MAST_Z - 0.35]
    this.home.set(aside, groundAt(this.world, aside, z), z)
    this.buddy.rotation.y = aside < x ? 0.3 : -0.3
  }

  dust(spot: Spot): void {
    this.puffs.burst(placeOf(spot, 0.1), 5, 1, 0.3, [this.world.ground], 0.6)
  }

  glint(spot: Spot): void {
    this.puffs.burst(placeOf(spot, 0.4), 6, 1.6, 0.16, ['#ffffff', '#ffe08a'], 0.5)
  }

  sparkle(spot: Spot): void {
    this.puffs.burst(placeOf(spot, 0.4), quality.light ? 8 : 14, 2, 0.2, FROST, 1)
  }

  hitRock(spot: Spot): void {
    this.puffs.burst(placeOf(spot, 0.4), 8, 1.3, 0.35, [this.world.rock, this.world.ground], 0.8)
  }

  steam(spot: Spot): void {
    this.puffs.burst(placeOf(spot, 0.4), 9, 1.4, 0.5, ['#ffffff', '#dff4ff'], 1.6)
  }

  /** True while the astronaut moves. */
  get moving(): boolean {
    return this.mood === 'happy' || this.lying > 0.01
  }

  update(dt: number, ice: Iterable<Spot>): void {
    this.clock += dt
    const isHappy = this.mood === 'happy'
    for (const gleam of this.gleams) gleam.intensity = MathUtils.damp(gleam.intensity, isHappy ? GLEAM : 0, 2.5, dt)
    if (isHappy) this.glitter(dt, ice)
    this.lying = MathUtils.damp(this.lying, this.mood === 'fainted' ? 1 : 0, 6, dt)
    const jump = isHappy ? Math.abs(Math.sin(this.clock * 5)) * 0.5 : 0
    this.buddy.position.copy(this.home).setY(this.home.y + jump + this.lying * 0.2)
    this.buddy.rotation.x = -1.4 * this.lying
    this.puffs.update(dt)
  }

  /** Tiny crystals glint all over the crater, and most of all where the light hits the ice. */
  private glitter(dt: number, ice: Iterable<Spot>): void {
    for (const spot of ice) if (Math.random() < dt * 7) this.puffs.burst(placeOf(spot, 0.6), 2, 1.8, 0.16, FROST, 1.4)
    if (Math.random() > dt * (quality.light ? 30 : 60)) return
    const at = new Vector3(Math.random() * 9 - 4.5, 0.15, Math.random() * 7 - 3.4)
    this.puffs.add(at, UP, 0.07 + Math.random() * 0.08, 0.7, FROST[Math.floor(Math.random() * FROST.length)])
  }
}
