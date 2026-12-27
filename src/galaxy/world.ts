import type { Object3D, Scene } from 'three'

/** A made-up world behind the curtain. */
export interface World {
  scene: Scene
  /** What he can tap, by the ids in the stop's file. A spot sits above each one. */
  things: Record<string, { at: Object3D; size: number }>
  update(dt: number): void
  /** He heard the made-up part about this thing. */
  poke(id: string): void
}
