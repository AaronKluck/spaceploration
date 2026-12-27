import { expect, it } from 'vitest'
import { everyLine } from './script'
import { stops, type StarFact, type Stop } from './stops'

const factsAt = ({ things, imagined }: Stop): StarFact[] => [...things.flatMap((thing) => thing.facts), ...imagined.planets.flatMap(({ wonders }) => wonders.map(({ idea }) => idea)), ...imagined.things.map((thing) => thing.real)]
const facts = Object.values(stops).flatMap(factsAt)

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
  for (const stop of Object.values(stops)) for (const { id } of factsAt(stop)) expect(id.startsWith(`${stop.id}-`)).toBe(true)
})

it('lets the ship tell only silly and made-up things, and Heart never', () => {
  for (const { id, by, level } of everyLine()) {
    expect(id.startsWith('ship-')).toBe(by === 'ship')
    if (by === 'ship') expect(level).toBeUndefined()
  }
  const invented = /shell walker|puffletop/i
  // She may ask about them, and say that they are made up.
  expect(everyLine().filter(({ by, text }) => !by && invented.test(text) && !/^Do shell walkers|made up/.test(text)).map(({ id }) => id)).toEqual([])
})

it('paints every planet that nobody has seen, and leaves the stars alone', () => {
  for (const { things, imagined } of Object.values(stops)) {
    const unseen = things.filter(({ look }) => look.kind !== 'star').map(({ id }) => id)
    expect(imagined.planets.map(({ id }) => id).sort()).toEqual(unseen.sort())
    expect(imagined.planets.map(({ id }) => id)).toContain(imagined.on)
  }
})

it('tells about them as if it were so, and only from something that scientists think', () => {
  const wonders = Object.values(stops).flatMap(({ imagined }) => imagined.planets.flatMap((planet) => planet.wonders))
  expect(wonders.filter(({ text, idea }) => /what if|maybe|could|might/i.test(text) || idea.level !== 'think').map(({ id }) => id)).toEqual([])
})

it('asks about real and made-up things at the end', () => {
  for (const { imagined } of Object.values(stops)) {
    expect(imagined.cards).toHaveLength(3)
    expect(new Set(imagined.cards.map((card) => card.isReal)).size).toBe(2)
    for (const { answer, isReal } of imagined.cards) expect(/made up/.test(answer)).toBe(!isReal)
  }
})
