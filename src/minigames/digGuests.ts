import type { Group } from 'three'
import { Drumbler } from '../galaxy/drumbler'
import { Glasshopper } from '../galaxy/glasshopper'
import { Puffletop } from '../galaxy/puffletop'
import type { PuzzleId } from './puzzleStars'

/** Somebody who lives at another star, and watches him dig. */
export interface Guest {
  group: Group
  update(dt: number): void
  /** The ground did something. */
  cheer(): void
}

const GUESTS: Partial<Record<PuzzleId, () => Guest>> = {
  alphaCentauri() {
    const plant = new Puffletop()
    return { group: plant.group, update: (dt) => plant.update(dt), cheer: () => plant.tickle() }
  },
  trappist1() {
    const drummer = new Drumbler()
    return { group: drummer.group, update: (dt) => drummer.update(dt), cheer: () => drummer.hit() }
  },
  cancri() {
    const hopper = new Glasshopper()
    return { group: hopper.group, update: (dt) => hopper.update(dt), cheer: () => undefined }
  },
}

export function guestAt(id: PuzzleId): Guest | undefined {
  const guest = GUESTS[id]?.()
  // Shadows of moving animals would mean drawing all the shadows again in every frame.
  guest?.group.traverse((part) => (part.castShadow = false))
  return guest
}
