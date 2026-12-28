import { drumsIn, EVERY, fits, placed, type Drum, type State } from './drumBoard'
import type { Song } from './drumDeal'

/** Every beat has room for as many planets as he sees circles, and he can't tell on a hidden one. */
const roomIn = ({ seen }: Song): number[] => seen.map((circles) => circles ?? Infinity)

/** Where each free planet would fit next to the ones on the wheel. */
export function openings(song: Song, state: State): { drum: Drum; firsts: number[] }[] {
  const room = roomIn(song)
  return song.tray
    .filter((drum) => state[drum] === undefined)
    .map((drum) => ({ drum, firsts: Array.from({ length: EVERY[drum] }, (_, first) => first).filter((first) => fits(room, state, drum, first)) }))
    .filter(({ firsts }) => firsts.length)
}

/** The planets with the fewest places left. Someone who looks one step ahead goes on with one of them. */
export function fewest(song: Song, state: State): { drum: Drum; firsts: number[] }[] {
  const open = openings(song, state)
  const few = Math.min(...open.map(({ firsts }) => firsts.length))
  return open.filter(({ firsts }) => firsts.length === few)
}

/** How often that player gets the song right on one try, from 0 to 1. */
export function luckOf(song: Song, state: State = {}): number {
  const on = drumsIn(state)
  if (on.length === drumsIn(song.answer).length) return on.every((drum) => state[drum] === song.answer[drum]) ? 1 : 0
  return average(fewest(song, state).map(({ drum, firsts }) => average(firsts.map((first) => luckOf(song, placed(state, drum, first))))))
}

const average = (all: number[]): number => all.reduce((sum, one) => sum + one, 0) / (all.length || 1)
