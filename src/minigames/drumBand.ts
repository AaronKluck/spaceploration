import { Group, MathUtils, type Vector3 } from 'three'
import { calm } from '../core/engine'
import { Boomsack } from '../galaxy/boomsack'
import { Chimeling } from '../galaxy/chimeling'
import { Clapperling } from '../galaxy/clapperling'
import { Drumbler } from '../galaxy/drumbler'
import { DRUMS, type Drum } from './drumBoard'
import { COLOR } from './drumModels'

/** A made-up animal that plays one of the drums. */
export interface Drummer {
  readonly group: Group
  hit(): void
  update(dt: number): void
}

const MAKERS: Record<Drum, (tint: string) => Drummer> = {
  e: (tint) => new Chimeling(tint),
  f: (tint) => new Clapperling(tint),
  g: (tint) => new Drumbler(tint),
  h: (tint) => new Boomsack(tint),
}
export const drummer = (drum: Drum): Drummer => MAKERS[drum](COLOR[drum])

const SIZE = 1.1

/** One drummer for every planet. It hops onto the empty plate as soon as its planet is on the wheel. */
export class DrumBand {
  readonly group = new Group()
  private readonly all = DRUMS.map((drum) => ({ drum, one: drummer(drum), size: 0 }))

  constructor() {
    this.group.add(...this.all.map(({ one }) => one.group))
    // Tipped toward us, so that he sees the tops of them.
    for (const { one } of this.all) one.group.rotation.set(0.32, 0.35, 0)
  }

  hit(drum: Drum): void {
    this.all.find((player) => player.drum === drum)!.one.hit()
  }

  /** `placeOf` says where a drummer stands, or nothing if it has no plate now. */
  update(dt: number, placeOf: (drum: Drum) => Vector3 | undefined): void {
    for (const player of this.all) {
      const { drum, one } = player
      const place = placeOf(drum)
      if (place) one.group.position.copy(place).add({ x: 0, y: -0.78, z: 0.1 })
      player.size = calm.matches ? Number(!!place) : MathUtils.damp(player.size, place ? 1 : 0, 9, dt)
      one.group.visible = player.size > 0.02
      // A bit too big on its way, like a jump.
      one.group.scale.setScalar(SIZE * player.size * (1 + Math.sin(player.size * Math.PI) * 0.35))
      if (one.group.visible) one.update(dt)
    }
  }
}
