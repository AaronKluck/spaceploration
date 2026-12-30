/** One run of the detective game: a few looks through the telescope for each star map. No 3D in here. */
import type { StarMap } from '../content/place'
import { dealSky } from './tugDeal'
import { between, far, lineOf, right, tug, tugsTonight, type Ice, type Line, type Point, type Sky } from './tugSky'

export const LOOKS = 3
/** How far from the middle of the telescope's ring he can still see something. */
const RING = 0.8
const RING_HELP = 0.14
const BIGGEST_RING = 1.25
/** Triton's super-cold camera sees more in one look. */
const COLD_RING = 0.15
/** Nearly right, so he sees a glint at the edge. */
const GLINT = 0.9
/** His pencil slides over to the real direction if it is this close. */
const SNAP = 0.15
/** More stars than this, and the map helps him less with his lines. */
const HELPS_UNTIL = 1
const SNAP_HELP = 0.35
/** A line to the big planet stops under its edge. */
const UNDER_PLANET = 0.5
/** Closer to a ball of ice or its ring than this, he draws a line. Anywhere else, he moves the telescope. */
const GRAB = 0.75

export type Seen = 'found' | 'close' | 'nothing'

export class TugRound {
  sky: Sky
  looks: number
  probes: number
  /** Lost tries at this map. Each one brings more help. */
  misses = 0

  constructor(
    readonly maps: StarMap[],
    /** Maps he has finished. */
    public done = 0,
    private readonly random: () => number = Math.random,
    private readonly hasColdCamera = false,
  ) {
    this.sky = dealSky(this.map, random)
    this.looks = this.allLooks
    this.probes = this.map.probes ?? 0
  }

  get map(): StarMap {
    return this.maps[this.done]
  }

  /** How many looks this map gives him. */
  get allLooks(): number {
    return this.map.looks ?? LOOKS
  }

  get ring(): number {
    return Math.min(BIGGEST_RING, RING + this.misses * RING_HELP) + (this.hasColdCamera ? COLD_RING : 0)
  }

  /** Points the telescope somewhere. That uses up a look, even if there is nothing. */
  look(at: Point): Seen {
    this.looks--
    const away = far(at, this.sky.hidden)
    return away <= this.ring ? 'found' : away <= this.ring + GLINT ? 'close' : 'nothing'
  }

  /** Drops one of his probes there. The closest world tugs on it, just like on the ice. */
  drop(at: Point): Ice {
    if (!this.probes) throw new Error('No probes left')
    this.probes--
    const probe = { ...tug(at, tugsTonight(this.sky), this.sky.planet), probe: true }
    this.sky.ice.push(probe)
    return probe
  }

  get lost(): boolean {
    return this.looks === 0
  }

  /** The next star map. Returns false if that was the last one. */
  next(): boolean {
    this.done++
    this.misses = 0
    if (this.done === this.maps.length) return false
    this.deal()
    return true
  }

  /** A new map of the same kind, so what he remembers from the last one is no use. */
  again(): void {
    this.misses++
    this.deal()
  }

  private deal(): void {
    this.looks = this.allLooks
    this.probes = this.map.probes ?? 0
    this.sky = dealSky(this.map, this.random)
  }

  /** Balls of ice that get a pencil line for free: half of them after two lost tries, and all after three. */
  get helped(): Ice[] {
    const good = right(this.sky.ice)
    return this.misses < 2 ? [] : this.misses === 2 ? good.slice(0, Math.ceil(good.length / 2)) : good
  }
}

/** The ball of ice or probe under his finger. Some maps have none until he drops a probe. */
export function iceUnder(at: Point, ice: Ice[]): Ice | undefined {
  const near = ({ home, now }: Ice) => Math.min(far(at, home), far(at, now))
  return ice.filter((ball) => near(ball) < GRAB).sort((a, b) => near(a) - near(b))[0]
}

/** With one star, arrows show the tugs from the start, crooked lines are fine, and lines to the big planet stop there. */
export const helpsWithLines = (stars: number): boolean => stars <= HELPS_UNTIL

/** The line he gets when he draws from this ball by hand. */
export function pencilLine(ice: Ice, drawn: number, planet: Point | undefined, helps: boolean): Line {
  const line = straighten(ice, drawn, helps ? SNAP_HELP : SNAP)
  const goesToPlanet = ice.by === 'planet' && isAligned(ice, line)
  if (!helps || !planet || !goesToPlanet) return line
  // Past the planet it would cross other lines, and those places mean nothing.
  return { ...line, long: far(ice.home, planet) - UNDER_PLANET }
}

/** His line goes exactly the way the ice was tugged. It does once it has snapped there. */
export const isAligned = (ice: Ice, { angle }: Line): boolean => angle === lineOf(ice).angle

/** Straightens a line that he drew by hand, if it is nearly right. */
export function straighten(ice: Ice, drawn: number, snap = SNAP): Line {
  const line = lineOf(ice)
  return between(line.angle, drawn) < snap ? line : { from: ice.home, angle: drawn }
}
