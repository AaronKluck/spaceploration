import { expect, it } from 'vitest'
import { places, type Fact, type Photo, type Sight } from '../content/places'
import { drawnFacts } from './drawings'

const KB = 1024
const fileOf = ({ id }: Fact) => `../photos/${id}.webp`
const files = import.meta.glob<string>('../photos/*.webp', { eager: true, query: '?inline', import: 'default' })

const facts = Object.values(places).flatMap((place: Sight) => place.facts)
const withPhoto = facts.filter((f): f is Fact & { photo: Photo } => !!f.photo)

/** Facts of the photo mission without a good real picture. Say why. */
const MISSING = [
  // No official picture says which row of craters is Tintagil.
  'mimas-chain',
  // Hyperion tumbles, so it has no official map, and no official picture says where these two are.
  'hyperion-helios',
  'hyperion-ridge',
  // It was dark there when Voyager 2 flew by.
  'miranda-dark',
  // On the very edge in every picture: a bright smudge, not a crater.
  'ariel-laica',
  // Voyager 2 was too far away. All three are too blurry to see.
  'umbriel-wokolo',
  'umbriel-pair',
  'oberon-canyon',
  // It was dark there when Voyager 2 flew by.
  'oberon-dark-half',
]

it('has a photo for every fact in the photo mission, or lists it as missing', () => {
  expect(facts.filter((f) => f.level !== 'madeUp' && f.clue && !f.photo).map((f) => f.id)).toEqual(MISSING)
})

it('has a drawing and never a photo for everything made up, and no drawing of anything real', () => {
  const madeUp = facts.filter((f) => f.level === 'madeUp')
  expect(madeUp.filter((f) => f.photo)).toEqual([])
  expect(drawnFacts().sort()).toEqual(madeUp.map((f) => f.id).sort())
})

it('has a file for every photo, and a photo for every file', () => {
  expect(Object.keys(files).sort()).toEqual(withPhoto.map(fileOf).sort())
})

it('says for every photo what is in it, whose it is and where it comes from', () => {
  const official = /^https:\/\/([a-z.]+\.)?(nasa\.gov|esa\.int|usgs\.gov|jaxa\.jp|stsci\.edu)\//
  const incomplete = withPhoto.filter(({ photo: { alt, credit, page } }) => alt.length < 20 || !credit || !official.test(page))
  expect(incomplete.map((f) => f.id)).toEqual([])
})

it('links to the terms of every photo that is not from NASA', () => {
  expect(withPhoto.filter(({ photo }) => !photo.credit.startsWith('NASA') && !photo.terms).map((f) => f.id)).toEqual([])
})

it('keeps the notes short enough to fit under a photo', () => {
  expect(withPhoto.filter(({ photo }) => (photo.note?.length ?? 0) > 30).map((f) => f.id)).toEqual([])
})

it('keeps the files small, and four wide and three high', () => {
  const bytes = Object.entries(files).map(([path, data]) => ({ path, file: atob(data.split(',')[1]) }))
  expect(bytes.filter(({ file }) => file.length > 80 * KB).map(({ path }) => path)).toEqual([])
  expect(bytes.filter(({ file }) => shapeOf(file) !== 4 / 3).map(({ path }) => path)).toEqual([])
})

/** Width divided by height, from the start of a plain WebP file. */
function shapeOf(file: string): number {
  if (file.slice(12, 16) !== 'VP8 ') throw new Error('Not a plain WebP file')
  const size = (at: number) => (file.charCodeAt(at) | (file.charCodeAt(at + 1) << 8)) & 0x3fff
  return size(26) / size(28)
}
