/** The rules of the planet drums, without any 3D in them. */

/** One time around the wheel. */
export const BEATS = 12

/**
 * The four planets of TRAPPIST-1 whose years fit together best. If one beat is 3.05 days, their years are 2.0, 3.0, 4.05 and
 * 6.2 beats long (6.10, 9.21, 12.35 and 18.77 days), so 2, 3, 4 and 6 is very nearly true.
 */
export const DRUMS = ['e', 'f', 'g', 'h'] as const
export type Drum = (typeof DRUMS)[number]
export const EVERY: Record<Drum, number> = { e: 2, f: 3, g: 4, h: 6 }

/** The first beat of every planet that is on the wheel, counted from the top. */
export type State = Partial<Record<Drum, number>>

export const beatsOf = (drum: Drum, first: number): number[] => Array.from({ length: BEATS / EVERY[drum] }, (_, i) => first + i * EVERY[drum])

export const drumsIn = (state: State): Drum[] => DRUMS.filter((drum) => state[drum] !== undefined)

/** Which planets pass in front of the star on this beat. */
export const drumsAt = (state: State, beat: number): Drum[] => drumsIn(state).filter((drum) => beat % EVERY[drum] === state[drum])

/** How many planets pass on every beat, which is how dark the star gets. */
export const darkness = (state: State): number[] => Array.from({ length: BEATS }, (_, beat) => drumsAt(state, beat).length)

/** The first beat of a planet that passes on this one. */
export const firstFor = (drum: Drum, beat: number): number => (((beat % EVERY[drum]) + EVERY[drum]) % EVERY[drum])

/** A new state with this planet moved, or taken off if there is no `first`. */
export function placed(state: State, drum: Drum, first?: number): State {
  const { [drum]: _, ...rest } = state
  return first === undefined ? rest : { ...rest, [drum]: first }
}

export const wrongBeats = (dark: number[], state: State): number[] => darkness(state).flatMap((n, beat) => (n === dark[beat] ? [] : [beat]))

export const isWon = (dark: number[], state: State): boolean => !wrongBeats(dark, state).length

/** True if the star is dark enough for this planet on every one of its beats, next to the planets that are there already. */
export function fits(dark: number[], state: State, drum: Drum, first: number): boolean {
  const others = darkness(placed(state, drum))
  return beatsOf(drum, first).every((beat) => others[beat] < dark[beat])
}
