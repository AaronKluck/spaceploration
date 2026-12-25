import type { PlaceId } from '../content/places'
import { save, store, type Build } from '../save/save'
import type { Design } from './rules'

export const MOST_STARS = 3
const EMPTY: Design = { stack: [], left: false, right: false, fins: false }

/** His rocket for this place, and the stars still lit. Each place keeps its own. */
export function buildFor(id: PlaceId): Build {
  return (save.builds[id] ??= { design: EMPTY, lit: MOST_STARS, best: 0 })
}

/** A crash or a big hint blows out a star. The last one always stays lit, so getting there is worth something. */
export function loseStar(build: Build): void {
  build.lit = Math.max(1, build.lit - 1)
  store()
}

/** He made it: keeps his best, and lights all the stars again for next time. */
export function winStars(build: Build): number {
  const won = build.lit
  build.best = Math.max(build.best, won)
  build.lit = MOST_STARS
  store()
  return won
}
