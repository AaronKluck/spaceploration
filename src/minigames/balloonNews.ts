import { BALLOON_LINES } from '../content/lines'
import type { BalloonPart } from '../content/place'
import type { Line } from '../narration/narrator'

type Thing = 'robot' | 'drafts' | 'storms' | 'ship'

const { robot, dots, planned, drafts, sinking, updrafts, storms, clouds, ship, last } = BALLOON_LINES

/** What to say about each thing: all of it the first time, and only a few words when a harder ride brings it back. */
const NEWS: Record<Thing, { first: Line[]; again: Line[] }> = {
  robot: { first: [robot, dots, planned], again: [] },
  drafts: { first: [drafts, sinking], again: [updrafts] },
  storms: { first: [storms], again: [clouds] },
  ship: { first: [ship], again: [last] },
}

/** What to say at the start of a part. Whatever was in this ride before needs no words. */
export function news(levels: BalloonPart[][], stars: number, part: number): Line[] {
  const parts = levels[stars - 1]
  const has = (many: BalloonPart[], thing: Thing) => many.some((p) => p[thing])
  const isNew = (thing: Thing) => has([parts[part]], thing) && !has(parts.slice(0, part), thing)
  const isKnown = (thing: Thing) => has(levels.slice(0, stars - 1).flat(), thing)
  return (Object.keys(NEWS) as Thing[]).filter(isNew).flatMap((thing) => (isKnown(thing) ? NEWS[thing].again : NEWS[thing].first))
}
