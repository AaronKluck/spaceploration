/** A round deck with a pulsar in the middle, and a beam that sweeps over it. The rules only, without any pictures. */

/** The deck is cut like a cake. The beam lights one slice, and turns one slice on with each of his moves. */
export const SLICES = 12

export interface Deck {
  rings: number
  /** Beams, always the same distance apart. */
  beams: number
  /** A spot is `ring * SLICES + slice`, and ring 0 is next to the pulsar. */
  start: number
  door: number
  /** The slice where the first beam starts. */
  beam: number
  /** Rocks that stay where they are, and gaps that he can't cross but light can. */
  walls: number[]
  gaps: number[]
  /** Rocks that he can push, where they are at the start. */
  carts: number[]
}

export interface State {
  at: number
  /** The slice with the first beam in it. */
  beam: number
  carts: number[]
}

export type Way = 'in' | 'out' | 'back' | 'on' | 'wait'
/** `on` goes the way the beam turns, and `back` against it. Waiting comes first, so that the way we show him has no pointless hops. */
const WAYS: Way[] = ['wait', 'in', 'out', 'back', 'on']

export interface Step {
  way: Way
  to: number
  /** Where the rock in front of him goes. */
  push?: { from: number; to: number }
}

export const ringOf = (spot: number): number => Math.floor(spot / SLICES)
export const sliceOf = (spot: number): number => spot % SLICES
const turned = (slice: number, by: number): number => (slice + by + SLICES) % SLICES

export const startOf = ({ start, beam, carts }: Deck): State => ({ at: start, beam, carts })

/** The spot next to this one, or none past the edge. */
function next({ rings }: Deck, spot: number, way: Way): number | undefined {
  const [ring, slice] = [ringOf(spot), sliceOf(spot)]
  if (way === 'wait') return spot
  if (way === 'back' || way === 'on') return ring * SLICES + turned(slice, way === 'on' ? 1 : -1)
  const to = ring + (way === 'in' ? -1 : 1)
  return to < 0 || to >= rings ? undefined : to * SLICES + slice
}

const isWall = (deck: Deck, state: State, spot: number): boolean => deck.walls.includes(spot) || state.carts.includes(spot)

/** The first ring in this slice that the light does not get past, or the number of rings. */
export function reach(deck: Deck, state: State, slice: number): number {
  for (let ring = 0; ring < deck.rings; ring++) if (isWall(deck, state, ring * SLICES + slice)) return ring
  return deck.rings
}

/** It is always dark behind a rock, wherever the beam is. */
export const isShady = (deck: Deck, state: State, spot: number): boolean => ringOf(spot) > reach(deck, state, sliceOf(spot))

export const beamsAt = ({ beams }: Deck, beam: number): number[] => Array.from({ length: beams }, (_, i) => turned(beam, (i * SLICES) / beams))

export const isLit = (deck: Deck, state: State, spot: number, beam = state.beam): boolean => beamsAt(deck, beam).includes(sliceOf(spot)) && !isShady(deck, state, spot)

/** Everywhere he can go, also into the light. */
export function stepsFrom(deck: Deck, state: State): Step[] {
  return WAYS.flatMap((way): Step[] => {
    const to = next(deck, state.at, way)
    if (to === undefined || deck.walls.includes(to) || deck.gaps.includes(to)) return []
    if (!state.carts.includes(to)) return [{ way, to }]
    const on = next(deck, to, way)
    if (on === undefined || isWall(deck, state, on) || deck.gaps.includes(on) || on === deck.door) return []
    return [{ way, to, push: { from: to, to: on } }]
  })
}

/** He moves first, and then the beam turns. */
export function moved(state: State, { to, push }: Step): State {
  return { ...state, at: to, carts: push ? state.carts.map((spot) => (spot === push.from ? push.to : spot)).sort((a, b) => a - b) : state.carts }
}

export const turnedOn = (state: State): State => ({ ...state, beam: turned(state.beam, 1) })

export const after = (state: State, step: Step): State => turnedOn(moved(state, step))

export const isWon = ({ door }: Deck, { at }: State): boolean => at === door

/** The beam gets him, either because he walks into it or because it turns onto him. He is safe as soon as he is through the door. */
export function isCaught(deck: Deck, state: State, step: Step): boolean {
  const there = moved(state, step)
  return isLit(deck, there, there.at) || (!isWon(deck, there) && isLit(deck, turnedOn(there), there.at))
}
