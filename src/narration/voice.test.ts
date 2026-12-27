import { expect, it } from 'vitest'
import { places, type Sight } from '../content/places'
import { everyLine } from '../content/script'
import recorded from './voice/recorded.json'

const texts = new Map(Object.entries(recorded as Record<string, { text: string }>).map(([id, r]) => [id, r.text]))
const files = import.meta.glob('./voice/*.mp3')

it('gives every line its own id', () => {
  const ids = everyLine().map((l) => l.id)
  expect(new Set(ids).size).toBe(ids.length)
})

it('has an up-to-date recording of every line (if not, run: npm run voices)', () => {
  const stale = everyLine().filter((l) => texts.get(l.id) !== l.text || !(`./voice/${l.id}.mp3` in files))
  expect(stale.map((l) => l.id)).toEqual([])
})

const facts = Object.values(places).flatMap((p: Sight) => p.facts)

it('says nothing made up about the solar system, except at the ruins, and has a source for everything else', () => {
  const madeUpPlaces = Object.values(places).filter((p: Sight) => p.madeUp)
  expect(madeUpPlaces.map((p) => p.id)).toEqual(['ruins'])
  expect(facts.filter((f) => f.level === 'madeUp' && !places.ruins.facts.includes(f))).toEqual([])
  expect(facts.filter((f) => f.level !== 'madeUp' && !f.source)).toEqual([])
})

it('says that the ruins are made up as soon as he gets there', () => {
  expect(places.ruins.welcome).toMatch(/made up/)
})

it('says that something near our Sun is made up only twice: with the first strange piece, and at the ruins', () => {
  // At other stars, the warp ship makes things up as part of the story, and sorting real from made up is a game.
  const lines = everyLine().filter((l) => /\bmade (this |it )?up\b/i.test(l.text) && !l.by && !l.id.startsWith('sort-'))
  expect(lines.map((l) => l.id).sort()).toEqual(['piece-first', 'welcome-ruins'])
})

it('hedges out loud when scientists are not sure', () => {
  const unsure = /\b(may|might|could|maybe|perhaps)\b/i
  expect(facts.filter((f) => f.level === 'think' && !unsure.test(f.text))).toEqual([])
})
