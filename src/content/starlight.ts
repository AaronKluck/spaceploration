import type { PartKind } from '../builder/rules'
import type { Prize } from './place'
import type { StopId } from './stops'

/**
 * The prize for the puzzle at every star: a jar with a bit of its light. It is only a stand-in, so everything about it
 * is in this file. What the ship says when it gives him one is `gift` in the stop's own file.
 */
export const starlight = (id: StopId): Pick<Prize, 'reward' | 'rewardName'> => ({ reward: jarOf(id), rewardName: 'A jar of starlight' })

const jarOf = (id: StopId): PartKind => `starlight-${id}` as string as PartKind

/** The color of the light in each jar. */
const GLOW: Record<StopId, [string, string]> = {
  alphaCentauri: ['#ff8a4a', '#ffe1a8'],
  trappist1: ['#e0301a', '#ffc2a0'],
  cancri: ['#ffc21f', '#fff6c8'],
  kepler16: ['#e0486a', '#ffd06a'],
  betelgeuse: ['#d8260c', '#ff9a4a'],
  crab: ['#3f7fff', '#e6f4ff'],
  sagittariusA: ['#f0761a', '#fff0a8'],
}

/** A picture of the jar, for an `img`. */
export function jarPicture(id: StopId): string {
  const [edge, middle] = GLOW[id]
  const star = 'M50 44l5.500 12.500 13.500 1.500-10 9.200 2.800 13.300L50 73.800l-11.800 6.700L41 67.200 31 58l13.500-1.500z'
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110"><defs><radialGradient id="g" cy="0.55"><stop offset="0" stop-color="${middle}"/><stop offset="0.65" stop-color="${edge}"/><stop offset="1" stop-color="${edge}" stop-opacity="0.25"/></radialGradient></defs>
    <path d="M24 34c-9 6-12 12-12 22v32c0 9 6 15 15 15h46c9 0 15-6 15-15V56c0-10-3-16-12-22z" fill="url(#g)" stroke="#8a7fc4" stroke-width="4"/>
    <path d="${star}" fill="#fffbe8" stroke="${edge}" stroke-width="2.500" stroke-linejoin="round"/>
    <path d="M22 52c-2 10-2 22 0 34" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.7"/>
    <rect x="22" y="12" width="56" height="22" rx="7" fill="#7a4fd0" stroke="#4d2f94" stroke-width="4"/><path d="M34 17v12M46 17v12M58 17v12M69 17v12" stroke="#a683ec" stroke-width="3"/></svg>`,
  )}`
}
