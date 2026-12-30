import type { Design, PartKind } from '../builder/rules'
import type { PlaceId } from '../content/places'
import type { StopId } from '../content/stops'

/** His rocket for one place, and the stars it is worth. */
export interface Build {
  design: Design
  /** Stars he would win if he got there now, and the most he has won. */
  lit: number
  best: number
}

export interface Progress {
  design: Design
  builds: Partial<Record<PlaceId, Build>>
  /** The most stars he has won in each place's puzzle. Read it with `starsAt`. */
  stars: Partial<Record<PlaceId | StopId, number>>
  /** Levels he has finished in runs he is still in the middle of, by place and stars. Read it with `runAt`. */
  runs: Record<string, number>
  /** Parts earned by exploring, on top of the starting set. */
  earned: PartKind[]
  /** Where he has won a dig that is just for fun. */
  dug: (PlaceId | StopId)[]
  visited: PlaceId[]
  /** Other stars he has been to. */
  stops: StopId[]
  /** The star where his warp ship is. Nothing while it is at home. */
  shipAt?: StopId
  /** Ids of facts he has opened. */
  found: string[]
  /** Ids of the tips he only needs to hear once. */
  told: string[]
  sound: boolean
}

const KEY = 'spaceploration.v1'

export const freshProgress = (): Progress => ({
  design: { stack: [], left: false, right: false, fins: false },
  builds: {},
  stars: {},
  runs: {},
  earned: [],
  dug: [],
  visited: [],
  stops: [],
  found: [],
  told: [],
  sound: true,
})

/** Reads saved progress, filling in anything missing or damaged with defaults. */
export function parseProgress(text: string | null): Progress {
  const fresh = freshProgress()
  if (!text) return fresh
  try {
    const data = JSON.parse(text) as Partial<Progress> | null
    if (typeof data !== 'object' || data === null) return fresh
    const record = <T extends object>(value: T | undefined): T => (typeof value === 'object' && value !== null ? value : ({} as T))
    const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : [])
    return {
      design: Array.isArray(data.design?.stack) ? { ...fresh.design, ...data.design } : fresh.design,
      builds: record(data.builds),
      stars: record(data.stars),
      runs: record(data.runs),
      earned: list(data.earned),
      dug: list(data.dug),
      visited: list(data.visited),
      stops: list(data.stops),
      shipAt: typeof data.shipAt === 'string' ? data.shipAt : undefined,
      found: list(data.found),
      told: list(data.told),
      sound: data.sound !== false,
    }
  } catch {
    return fresh
  }
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export const save: Progress = parseProgress(read())

export function store(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save))
  } catch {
    // Private browsing or full storage: the game still works, it just forgets.
  }
}

export function remember<T>(list: T[], item: T): void {
  if (!list.includes(item)) list.push(item)
  store()
}

export function startOver(): void {
  Object.assign(save, freshProgress(), { sound: save.sound })
  store()
}
