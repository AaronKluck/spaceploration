import { expect, it } from 'vitest'
import { places } from '../content/places'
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

const facts = Object.values(places).flatMap((p) => p.facts)

it('says nothing made up about the solar system, and has a source for everything', () => {
  expect(facts.filter((f) => f.level === 'madeUp' || !f.source)).toEqual([])
})

it('hedges out loud when scientists are not sure', () => {
  const unsure = /\b(may|might|could|maybe|perhaps)\b/i
  expect(facts.filter((f) => f.level === 'think' && !unsure.test(f.text))).toEqual([])
})
