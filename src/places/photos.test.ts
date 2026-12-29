import { expect, it } from 'vitest'
import { places, type Photo, type Sight, type Told } from '../content/places'
import { factsAt, stops } from '../content/stops'

const KB = 1024
const fileOf = ({ id }: Told) => `../photos/${id}.webp`
const files = import.meta.glob<string>('../photos/*.webp', { eager: true, query: '?inline', import: 'default' })

const facts = Object.values(places).flatMap((place: Sight) => place.facts)
const told: Told[] = [...facts, ...Object.values(stops).flatMap(factsAt)]
const withPhoto = told.filter((f): f is Told & { photo: Photo } => !!f.photo)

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
  expect(facts.filter((f) => f.clue && !f.photo).map((f) => f.id)).toEqual(MISSING)
})

it('never has a photo of anything made up', () => expect(facts.filter((f) => f.level === 'madeUp' && f.photo)).toEqual([]))

it('never has a photo or a drawing behind the curtain, where planets are imagined', () => {
  const known = Object.values(stops).flatMap(({ things }) => things.flatMap((thing) => thing.facts.map(({ id }) => id)))
  const shown = Object.values(stops).flatMap(factsAt).filter((f) => f.photo || f.drawing)
  expect(shown.map(({ id }) => id).filter((id) => !known.includes(id))).toEqual([])
})

it('has a file for every photo, and a photo for every file', () => {
  expect(Object.keys(files).sort()).toEqual(withPhoto.map(fileOf).sort())
})

it('says for every photo what is in it, whose it is and where it comes from', () => {
  const official = /^https:\/\/([a-z.]+\.)?(nasa\.gov|esa\.int|usgs\.gov|esahubble\.org|esawebb\.org|jaxa\.jp|stsci\.edu)\//
  // From ESO, the user approved only these four.
  const eso = ['potw1726a', 'eso2003c', 'eso2611b', 'eso2208-eht-mwa'].map((id) => `https://www.eso.org/public/images/${id}/`)
  const incomplete = withPhoto.filter(({ photo: { alt, credit, page } }) => alt.length < 20 || !credit || !(official.test(page) || eso.includes(page)))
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
