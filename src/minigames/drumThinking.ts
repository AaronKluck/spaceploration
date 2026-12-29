import { drumsIn, EVERY, fits, placed, type Drum, type State } from './drumBoard'
import type { Song } from './drumDeal'

/** Which planets he may go on with, and where each of them fits. */
type Choices = (song: Song, state: State) => { drum: Drum; firsts: number[] }[]

/** Every beat has room for as many planets as he sees circles, and he can't tell on a hidden one. */
const roomIn = ({ seen }: Song): number[] => seen.map((circles) => circles ?? Infinity)

/** Where each free planet would fit next to the ones on the wheel. */
export const openings: Choices = (song, state) => {
  const room = roomIn(song)
  return song.tray
    .filter((drum) => state[drum] === undefined)
    .map((drum) => ({ drum, firsts: Array.from({ length: EVERY[drum] }, (_, first) => first).filter((first) => fits(room, state, drum, first)) }))
    .filter(({ firsts }) => firsts.length)
}

/** The planets with the fewest places left. Someone who looks one step ahead goes on with one of them. */
export const fewest: Choices = (song, state) => {
  const open = openings(song, state)
  const few = Math.min(...open.map(({ firsts }) => firsts.length))
  return open.filter(({ firsts }) => firsts.length === few)
}

/** How often someone who goes on with any of these gets the song right on one try, from 0 to 1. */
export function luckOf(song: Song, choices: Choices, state: State = {}): number {
  const on = drumsIn(state)
  if (on.length === drumsIn(song.answer).length) return on.every((drum) => state[drum] === song.answer[drum]) ? 1 : 0
  return average(choices(song, state).flatMap(({ drum, firsts }) => firsts.map((first) => luckOf(song, choices, placed(state, drum, first)))))
}

const average = (all: number[]): number => all.reduce((sum, one) => sum + one, 0) / (all.length || 1)
