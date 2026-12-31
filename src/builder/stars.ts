import type { STAR_LINES } from '../content/lines'
import type { PlaceId } from '../content/places'
import type { Build } from '../save/progress'
import { save, store } from '../save/save'
import { isFuel, totalMass, type Design } from './rules'

export const MOST_STARS = 3
const EMPTY: Design = { stack: [], left: false, right: false, fins: false }

/** How much heavier than the neatest rocket still gets two stars: just enough for a pair of boosters it didn't need. */
const NEARLY = 4.1

/** How many stars this rocket is worth. Lighter is better, so every piece counts, and heavy ones count more. */
export function neatness(d: Design, neatest: Design): number {
  const extra = totalMass(d) - totalMass(neatest)
  if (extra < 0.01) return MOST_STARS
  return extra < NEARLY ? 2 : 1
}

/** What to say when he gets there: which pieces were too heavy, or well done. */
export function praise(d: Design, neatest: Design, won: number): keyof typeof STAR_LINES {
  if (neatness(d, neatest) === MOST_STARS) return won === MOST_STARS ? 'all' : 'again'
  if (d.left && !neatest.left) return 'boosters'
  return tanksIn(d) > tanksIn(neatest) ? 'tanks' : 'pieces'
}

const tanksIn = ({ stack }: Design): number => stack.filter((part) => isFuel(part) || part === 'oxygen').length

/** His rocket for this place, and the stars still lit. Each place keeps its own. */
export function buildFor(id: PlaceId): Build {
  return (save.builds[id] ??= { design: EMPTY, lit: MOST_STARS, best: 0 })
}

/** A crash or a big hint blows out a star. The last one always stays lit, so getting there is worth something. */
export function loseStar(build: Build): void {
  build.lit = Math.max(1, build.lit - 1)
  store()
}

/** He made it, in a rocket this neat: keeps his best, and lights all the stars again for next time. */
export function winStars(build: Build, neat: number): number {
  const won = Math.min(build.lit, neat)
  build.best = Math.max(build.best, won)
  build.lit = MOST_STARS
  store()
  return won
}
