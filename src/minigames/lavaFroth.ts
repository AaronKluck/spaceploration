import { Group, Vector3 } from 'three'
import { LavaBubbles } from '../galaxy/lavaBubbles'
import { LavaSea } from '../galaxy/lavaSea'
import { Puffs } from '../world/effects'

export const GOLD = ['#fff0b0', '#ffb347', '#ff6a2a']

const any = (size: number): number => (Math.random() - 0.5) * size

/** The lava around the stones, and everything that bubbles and sprays out of it. */
export class LavaFroth {
  readonly group = new Group()
  private readonly sea = new LavaSea()
  private readonly puffs = new Puffs(110)
  private readonly bubbles = new LavaBubbles(this.puffs, () => this.freeSpot())

  /** `isFree` says if there is no stone at a spot. */
  constructor(private readonly isFree: (spot: Vector3) => boolean) {
    this.group.add(this.sea.mesh, this.bubbles.group, this.puffs.mesh)
  }

  splash(at: Vector3): void {
    this.sea.splash(at)
  }

  burst(at: Vector3, count: number, speed: number, size: number, colors: string[]): void {
    this.puffs.burst(at, count, speed, size, colors, 1)
  }

  update(dt: number, jets: Vector3[]): void {
    this.sea.update(dt)
    this.spray(dt, jets)
    this.bubbles.update(dt)
    this.puffs.update(dt)
  }

  private freeSpot(): Vector3 | undefined {
    const spot = new Vector3(any(13), 0, any(9))
    return this.isFree(spot) ? spot : undefined
  }

  /** Jets never stop, so that he can tell them from stones. */
  private spray(dt: number, jets: Vector3[]): void {
    for (const jet of jets) if (Math.random() < dt * 9) this.puffs.add(jet, new Vector3(any(0.7), 2.7 + any(1), any(0.7)), 0.22 + any(0.12), 0.7, GOLD[Math.floor(Math.random() * 3)])
  }
}
