import { expect, it } from 'vitest'
import { stopLines } from './galaxyLines'
import { everyLine } from './script'
import { factsAt, stops, type Stop } from './stops'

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
  for (const { id, by } of everyLine()) expect(id.startsWith('ship-')).toBe(by === 'ship')
  const invented = /shell walker|puffletop|glasshopper|dishlea|drumbler|boomsack|clapperling|chimeling|glimmer|pagoda|twistle|later-machine|watching post|flumbrella|beamcap|come-back lamp|golden station/i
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

it('asks about real and made-up things at Alpha Centauri', () => {
  const { cards } = stops.alphaCentauri.imagined
  expect(cards).toHaveLength(3)
  expect(new Set(cards!.map((card) => card.isReal)).size).toBe(2)
  for (const { answer, isReal } of cards!) expect(/made up/.test(answer)).toBe(!isReal)
})

it('does not go on about what is made up after Alpha Centauri', () => {
  for (const stop of Object.values(stops).filter(({ id }) => id !== 'alphaCentauri')) {
    expect((stop as Stop).imagined.cards).toBeUndefined()
    const said = stopLines(stop).filter(({ text }) => /\b(made|make|making)[- ](this |it |them )?up\b|\bimagin|\bpretend/i.test(text))
    expect(said.map(({ id }) => id)).toEqual([])
  }
})
