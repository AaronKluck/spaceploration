import { GALAXY_LINES, imaginedLines, seenAllLine, SHIP_LINES, welcomeLine } from '../content/galaxyLines'
import { factsAt, stops, type PaintedPlanet, type StarFact, type Stop, type StopId, type Thing } from '../content/stops'
import { el, icon } from '../core/dom'
import { later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { starsAt } from '../minigames/puzzleStars'
import { hush, quiet, say, speak, speakingTime, type Line } from '../narration/narrator'
import { badge } from '../places/badge'
import { Card } from '../places/card'
import { loadPhotos } from '../places/print'
import { remember, save } from '../save/save'
import './galaxy.css'
import { StarSystem } from './starSystem'

/** Half of the time the curtain takes. It is closed then, so that he doesn't see anything change. */
const CLOSED = 650

/**
 * Another star, in two ways. First what is really there, told by Heart. Then the same planets, painted by the warp ship:
 * behind a curtain, with a pink edge. `isPainted` starts with the second one, and `isBack` without a greeting.
 */
export function stopScreen(id: StopId, isPainted = false, isBack = false): Screen {
  const stop: Stop = stops[id]
  const { imagined } = stop
  const lines = imaginedLines(stop)
  const system = new StarSystem(stop, look)
  const facts = stop.things.flatMap((thing) => thing.facts)
  loadPhotos(factsAt(stop))
  save.shipAt = id
  remember(save.stops, id)

  // ---------- What he has seen ----------

  const hasSeen = (fact: StarFact): boolean => save.found.includes(fact.id)
  const hasHeard = (line: Line): boolean => save.told.includes(line.id)
  const sawAllReal = (): boolean => facts.every(hasSeen)
  const painted = lines.planets.flat()
  const sawAllPainted = (): boolean => painted.every(hasHeard)
  const planetOf = (thing: Thing): PaintedPlanet | undefined => imagined.planets.find((planet) => planet.id === thing.id)
  const linesOf = ({ id: planet }: { id: string }): Line[] => lines.planets[imagined.planets.findIndex((one) => one.id === planet)] ?? []
  let toldReal = sawAllReal()
  let toldPainted = sawAllPainted()

  // ---------- The page ----------

  let at: Thing | undefined
  const card = new Card(() => {
    at = undefined
    mark()
    quiet()
    hush()
    if (isPainted) praisePainted()
    else praiseReal()
  })
  const visit = (): void => go({ name: 'imagined', id })
  const label = el('div')
  const title = el('h1')
  const count = el('p', { class: 'progress' })
  const size = el('p', { class: 'not-real-size' }, 'Not the real sizes')
  const next = el('button', { class: 'big', onclick: () => go({ name: 'stars' }) }, 'Where next?')
  const again = !!stop.finale && starsAt(id) > 0 && el('button', { class: 'big finale', onclick: () => go({ name: 'finale', id }) }, stop.finale.again)
  const visitButton = el('button', { class: 'big', onclick: visit }, imagined.visit)
  /** One button for both ways, always in the corner, so that he can flip back and forth without looking for it. */
  const flipper = el('button', { class: 'big flipper', onclick: flip })
  const edge = el('div', { class: 'pretend' })
  const ui = el(
    'div',
    { class: 'screen stop' },
    system.pins.root,
    edge,
    el('button', { class: 'round top-left', label: 'Back to the stars', onclick: () => go({ name: 'stars' }) }, icon('back')),
    el('div', { class: 'heading' }, label, title, count, size),
    el('div', { class: 'corner' }, again, next, visitButton, flipper),
    card.root,
  )

  function mark(): void {
    const isFound = (thing: Thing): boolean => (isPainted ? linesOf(thing).every(hasHeard) : thing.facts.every(hasSeen))
    system.mark(isFound, at)
    count.textContent = isPainted ? `${painted.filter(hasHeard).length} of ${painted.length} things` : `${facts.filter(hasSeen).length} of ${facts.length} real things`
    // First what is real, and then what could be.
    flipper.hidden = !isPainted && !sawAllReal()
    visitButton.classList.toggle('go', sawAllPainted())
    ui.classList.toggle('reading', !!at)
  }

  /** Shows the real planets or the painted ones. */
  function show(): void {
    system.paint(isPainted)
    ui.classList.toggle('imagined', isPainted)
    flipper.textContent = isPainted ? 'What we know' : 'Let’s imagine!'
    edge.hidden = visitButton.hidden = !isPainted
    next.hidden = size.hidden = isPainted
    if (again) again.hidden = isPainted
    title.textContent = isPainted ? imagined.painted : stop.name
    label.replaceChildren(...(isPainted ? [badge('madeUp')] : []))
    mark()
  }

  let flipping = false
  function flip(): void {
    if (flipping) return
    flipping = true
    const curtain = el('div', { class: isPainted ? 'curtain real' : 'curtain' }, el('i'), el('i'))
    ui.append(curtain)
    quiet()
    play('sparkle')
    later(CLOSED, () => {
      isPainted = !isPainted
      show()
    })
    later(CLOSED * 2, () => {
      curtain.remove()
      flipping = false
      if (at) return
      if (isPainted) shipSays(lines.paint)
      else say(GALAXY_LINES.real)
    })
  }

  // ---------- What he hears ----------

  function look(thing: Thing): void {
    if (flipping) return
    const planet = planetOf(thing)
    if (isPainted && !planet) return
    at = thing
    if (isPainted) imagineAt(thing, planet!, 0)
    else tell(thing, 0)
  }

  /** One fact at a time. After the last one, he closes the card or taps something else. */
  function tell(thing: Thing, i: number): void {
    const fact = thing.facts[i]
    remember(save.found, fact.id)
    play('ping')
    card.openFact(fact, i + 1 < thing.facts.length && more(() => tell(thing, i + 1)))
    // The words are on the card already.
    quiet()
    speak(fact)
    if (fact.flare) {
      play('boom')
      system.flareUp(thing)
    }
    mark()
  }

  /** The same for a planet that the ship painted. He can ask if it could be true. The planet with the made-up world has a way down to it. */
  function imagineAt(thing: Thing, planet: PaintedPlanet, i: number): void {
    const line = linesOf(planet)[i]
    const { title: name, text, idea, show: happens } = planet.wonders[i]
    remember(save.told, line.id)
    play('pop')
    const down = planet.id === imagined.on && el('button', { class: 'go', onclick: visit }, imagined.visit)
    card.open(name, el('p', {}, text), el('div', { class: 'choices' }, askIdea(idea), i + 1 < planet.wonders.length ? more(() => imagineAt(thing, planet, i + 1)) : down))
    quiet()
    speak(line)
    system.ship.talk(speakingTime(line.text) / 1000 - 1)
    if (happens === 'zap') {
      play('zap')
      system.zapFrom(thing)
    }
    if (happens) later(happens === 'zap' ? 1100 : 0, () => at === thing && flareAt(thing))
    mark()
  }

  function flareAt(thing: Thing): void {
    play('boom')
    system.flareAt(thing)
  }

  /** What scientists really think about it. Heart tells him, because this part is not made up. */
  function askIdea(idea: StarFact): HTMLElement {
    const ask = el('button', { class: 'ask', onclick: answer }, 'Could it be?')
    function answer(): void {
      const choices = ask.closest('.choices')!
      choices.before(el('div', { class: 'idea' }, badge(idea.level), el('p', {}, idea.text)))
      ask.remove()
      card.showPhoto(idea)
      choices.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      play('ping')
      quiet()
      speak(idea)
    }
    return ask
  }

  function praiseReal(): void {
    if (toldReal || !sawAllReal()) return
    toldReal = true
    play('sparkle')
    say(seenAllLine(stop))
  }

  function praisePainted(): void {
    if (toldPainted || !sawAllPainted()) return
    toldPainted = true
    play('sparkle')
    shipSays(lines.seenPlanets)
  }

  function shipSays(line: Line): void {
    say(line)
    system.ship.talk(speakingTime(line.text) / 1000 - 1)
  }

  show()
  if (!isPainted && !isBack)
    later(500, () => {
      if (at || flipping) return
      say(SHIP_LINES.there)
      later(speakingTime(SHIP_LINES.there.text), () => at || flipping || isPainted || say(welcomeLine(stop)))
    })

  return {
    scene: system.scene,
    camera: system.camera,
    ui,
    tap(ray) {
      const thing = system.thingAt(ray)
      if (thing) look(thing)
    },
    update(dt) {
      system.hasPhoto = card.hasPhoto
      system.update(dt)
    },
    dispose: quiet,
  }
}

const more = (onclick: () => void): HTMLElement => el('button', { class: 'go', onclick }, 'Tell me more!')
