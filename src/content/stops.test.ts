import { expect, it } from 'vitest'
import { SHIP_LINES } from './galaxyLines'
import { everyLine } from './script'
import { stops } from './stops'

const facts = Object.values(stops).flatMap((stop) => stop.things.flatMap((thing) => thing.facts))

it('has a source and a date for everything it says about other stars', () => {
  expect(facts.filter((f) => !/^https:\/\//.test(f.source) || !/^\d{4}-\d{2}-\d{2}$/.test(f.checked)).map((f) => f.id)).toEqual([])
})

it('hedges out loud when scientists are not sure', () => {
  const unsure = /^Scientists think.*\b(may|might|could|maybe|perhaps)\b/i
  expect(facts.filter((f) => f.level === 'think' && !unsure.test(f.text)).map((f) => f.id)).toEqual([])
})

it('never calls a planet real if nobody is sure of it', () => {
  const maybes = Object.values(stops).flatMap((stop) => stop.things.filter((thing) => thing.look.kind === 'maybe'))
  expect(maybes.flatMap((thing) => thing.facts).filter((f) => f.level !== 'think')).toEqual([])
})

it('gives every fact its own name, and starts it with the name of its stop', () => {
  expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length)
  for (const stop of Object.values(stops)) for (const thing of stop.things) for (const { id } of thing.facts) expect(id.startsWith(`${stop.id}-`)).toBe(true)
})

it('lets only the ship talk with the voice of the ship', () => {
  expect(everyLine().filter((l) => l.by === 'ship').map((l) => l.id).sort()).toEqual(Object.values(SHIP_LINES).map((l) => l.id).sort())
})
