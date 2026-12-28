import type { Group } from 'three'

/** Whoever crosses the deck around the pulsar. About 0.7 tall, on y = 0, and it goes toward +z. */
export interface Crosser {
  group: Group
  /** `tuck` is 1 while it hides from the light, and `go` is 1 while it moves. */
  update(dt: number, tuck: number, go: number): void
}
