import { MathUtils, Vector3, type Scene } from 'three'
import { play } from '../core/sound'
import type { Puffs } from '../world/effects'
import { planet } from '../world/planets'

const FROM = new Vector3(-16, 13, -16)
const TO = new Vector3(-5.6, 5, -6)
const SIZE = 3.4
const COMES_IN = 1.8
const STEAM = ['#ffffff', '#ffe2c4']

/** A rocket with no Sun shield gets too close: the Sun swings in, and steam comes off everywhere. */
export class CloseSun {
  private readonly sun = planet('sun').group
  private time = 0
  private steamClock = 0

  constructor(
    scene: Scene,
    private readonly rocketHeight: number,
    private readonly puffs: Puffs,
  ) {
    this.sun.scale.setScalar(SIZE)
    scene.add(this.sun)
    play('puff')
  }

  /** `rocket` is the bottom of the part that is still flying. */
  update(dt: number, rocket: Vector3): void {
    this.time += dt
    this.sun.position.lerpVectors(FROM, TO, MathUtils.smoothstep(this.time / COMES_IN, 0, 1)).add(rocket)
    this.steamClock += dt
    if (this.steamClock < 0.05 || this.time < COMES_IN / 2) return
    this.steamClock = 0
    const at = new Vector3((Math.random() - 0.5) * 0.7, Math.random() * this.rocketHeight, 0.4).add(rocket)
    this.puffs.add(at, new Vector3(1 + Math.random(), 1.4, 0.4), 0.3 + Math.random() * 0.3, 1.1, STEAM[Math.floor(Math.random() * 2)])
  }

  clear(): void {
    this.sun.removeFromParent()
  }
}
