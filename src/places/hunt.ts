/** The rules of the photo mission. Nothing here is drawn, so pretend players can test it. */
import { MathUtils, type Vector3 } from 'three'
import type { Clue, Fact } from '../content/places'
import { latLon } from '../world/worlds'

export type HuntFact = Fact & { clue: Clue }
export type Guess = 'found' | 'hot' | 'warm' | 'cold'

/** Wrong pictures he can take before the film runs out. Each lost round adds one more. */
export const FILM = 4
/** Degrees past the edge of the thing he is looking for. */
const HOT = 22
const WARM = 60

export class Hunt {
  /** Found this round, in order. They are only kept once the round is won. */
  readonly found: HuntFact[] = []
  /** How many pictures a full roll has, and how many are left. */
  roll = FILM
  film = FILM

  constructor(private readonly facts: HuntFact[]) {}

  /** What he is looking for now. */
  get target(): HuntFact | undefined {
    return this.facts[this.found.length]
  }

  get won(): boolean {
    return !this.target
  }

  get lost(): boolean {
    return this.film === 0
  }

  /** No picture taken yet this round. */
  get fresh(): boolean {
    return !this.found.length && this.film === this.roll
  }

  /** Takes a picture. `middle` is the direction from the world's center to the middle of the picture. */
  snap(middle: Vector3): Guess {
    const { target } = this
    if (!target || this.lost) throw new Error('The round is over')
    const away = degreesAway(middle, target.clue)
    if (away <= 0) {
      this.found.push(target)
      return 'found'
    }
    this.film--
    return away < HOT ? 'hot' : away < WARM ? 'warm' : 'cold'
  }

  /** The closest spot that would make a good picture. */
  closest(middle: Vector3): Vector3 | undefined {
    const spots = this.target?.clue.where.map(({ lat, lon }) => latLon(lat, lon)) ?? []
    return spots.sort((a, b) => middle.angleTo(a) - middle.angleTo(b))[0]
  }

  /** Starts the round over with a bigger roll of film. */
  again(): void {
    this.found.length = 0
    this.film = ++this.roll
  }
}

/** Degrees from the nearest edge of what the clue describes. Zero or less is a good picture. */
function degreesAway(middle: Vector3, { where }: Clue): number {
  return Math.min(...where.map(({ lat, lon, size }) => MathUtils.radToDeg(middle.angleTo(latLon(lat, lon))) - size))
}
