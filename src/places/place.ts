import { COLD_CAMERA } from '../content/place'
import { clusterOf, hasGround, membersOf, places, type Fact, type PlaceId, type Sight } from '../content/places'
import { HUNT_LINES, MAP_LINES, PUZZLE_STAR_LINES } from '../content/lines'
import { puzzleWords } from '../content/puzzleWords'
import { clueLine, factLine, placeLines } from '../content/script'
import { TRUTH } from '../content/truth'
import { el, icon } from '../core/dom'
import { later, type Screen } from '../core/engine'
import { go, type Route } from '../core/router'
import { play } from '../core/sound'
import { mostStarsAt } from '../minigames/puzzleStars'
import { starPicker, starRow } from '../minigames/starPicker'
import { hush, quiet, say, speak } from '../narration/narrator'
import { remember, save } from '../save/save'
import { finished, mapAfter } from '../travel/goals'
import { latLon, onSurface } from '../world/worlds'
import { Card } from './card'
import { Globe } from './globe'
import { Hunt, type HuntFact } from './hunt'
import { HuntUi, missMark } from './huntUi'
import { loadPhotos } from './print'

/** Unfinished photo missions, so leaving a world and coming back does not refill the film. */
const unfinished = new Map<PlaceId, Hunt>()
/** He only needs to hear once what radar does, and the super-cold camera. */
let toldRadar = false
/** The same for the photos being real. That line takes this many milliseconds. */
let toldReal = false
const TELL_REAL_TIME = 2100
/** And for the first drawing of something made up. */
let toldDrawn = false
const TELL_DRAWN_TIME = 4600
let toldArrow = false
/** How long the super-cold camera points the way after a wrong picture. */
const ARROW_SECONDS = 5

/** Close to a world: spin it, find its secrets, then land, or go on to its moons if there is no ground. */
export function placeScreen(id: PlaceId): Screen {
  const place: Sight = places[id]
  const globe = new Globe(id, place.face)
  loadPhotos(place.facts)
  const isFound = (fact: Fact) => save.found.includes(fact.id)
  const hunt = unfinished.get(id) ?? new Hunt(place.facts.filter((f): f is HuntFact => !!f.clue && !isFound(f)))
  let hunting = !hunt.won
  if (hunting) unfinished.set(id, hunt)
  const isKnown = (fact: Fact) => isFound(fact) || hunt.found.some((f) => f === fact)

  const pinRoot = el('div', { class: 'pins' })
  const spots = new Map<Fact, HTMLElement>()
  const misses: HTMLElement[] = []
  const progress = el('p', { class: 'progress' })

  // ---------- Spots ----------

  function stick(node: HTMLElement, at = globe.middle): void {
    pinRoot.append(node)
    globe.pin(node, at)
  }

  const spotOf = ({ lat, lon, out }: Fact) => (out ? latLon(lat, lon).multiplyScalar(out) : onSurface(id, lat, lon))

  function addSpot(fact: Fact): void {
    const spot = el('button', { class: 'spot', label: fact.title, onclick: () => visit(fact) }, el('span', { class: 'plus' }))
    spot.classList.toggle('found', isKnown(fact))
    spots.set(fact, spot)
    stick(spot, spotOf(fact))
  }

  /** Things to hunt for stay hidden until he finds them. The rest wait until the hunt is over. */
  function showSpots(): void {
    spots.forEach((spot) => globe.unpin(spot))
    spots.clear()
    place.facts.filter((f) => !hunting || isKnown(f)).forEach(addSpot)
    const found = place.facts.filter(isKnown).length
    progress.textContent = found === place.facts.length ? 'You found them all!' : `${found} of ${place.facts.length} found`
  }

  /** A spot he can see and tap. Tapping it again says it again. */
  function visit(fact: Fact): void {
    play(isFound(fact) ? 'tap' : 'sparkle')
    if (!hunting) remember(save.found, fact.id)
    showSpots()
    tell(fact)
  }

  function tell(fact: Fact): void {
    // The rings look best from above.
    globe.turnTo(fact.out ? latLon(38, fact.lon) : spotOf(fact))
    if (fact.clue) setRadar(true)
    globe.aside = true
    card.openFact(fact, started && hunting && closeButton(hunt.won ? 'All done!' : 'Next clue'))
    camera.show('card')
    spots.get(fact)?.classList.add('open')
    quiet()
    readOut(fact)
  }

  /** Before the first real photo, he hears that it is real. Before the first drawing, he hears why it is not a photo. */
  function readOut(fact: Fact): void {
    const isReal = !!fact.photo?.real.startsWith('photo')
    const isDrawn = fact.level === 'madeUp'
    if (isReal ? toldReal : !isDrawn || toldDrawn) return speak(factLine(fact))
    if (isReal) toldReal = true
    else toldDrawn = true
    speak(isReal ? HUNT_LINES.real : HUNT_LINES.drawn)
    later(isReal ? TELL_REAL_TIME : TELL_DRAWN_TIME, () => card.isShowing(fact) && speak(factLine(fact)))
  }

  const card = new Card(() => {
    globe.aside = false
    spots.forEach((spot) => spot.classList.remove('open'))
    hush()
    if (hunting) resume()
  })
  const closeButton = (words: string) => el('button', { class: 'go', onclick: () => card.close() }, words)

  // ---------- Radar, for worlds hidden by clouds ----------

  const radarButton = el('button', { class: 'radar', onclick: pressRadar }, icon('radar'), 'Radar')
  setRadar(false)

  function setRadar(on: boolean): void {
    globe.radar = on
    radarButton.setAttribute('aria-pressed', String(on))
    if (on) radarButton.classList.remove('hint')
  }

  function pressRadar(): void {
    setRadar(!globe.radar)
    play('beep')
    if (globe.radar && !toldRadar) say(HUNT_LINES.radar)
    toldRadar = true
  }

  // ---------- Photo mission ----------

  const camera = new HuntUi(hunt, { start, snap, repeat: sayClue })
  let started = false
  let arrowTime = 0

  function start(): void {
    play('tap')
    started = true
    resume()
    if (!hunt.fresh) return
    say(HUNT_LINES.intro)
    // Let the instructions finish first, unless he has already begun or is reading a fact.
    later(7500, () => hunt.fresh && !card.isOpen && sayClue())
  }

  /** Goes on with the hunt after a card closes. */
  function resume(): void {
    if (!started) return camera.show('ready')
    if (hunt.lost) hunt.again()
    if (hunt.won) return finish()
    showSpots()
    globe.still = true
    camera.show('look')
    sayClue()
  }

  function sayClue(): void {
    const { target } = hunt
    if (target) say(clueLine(target.id, target.clue))
  }

  function snap(): void {
    const { target } = hunt
    if (!target || card.isOpen) return
    if (globe.isHidden) return missGround()
    camera.flash()
    const guess = hunt.snap(globe.middle)
    arrowTime = 0
    if (guess === 'found') return develop(target)
    play('thunk')
    const mark = missMark(guess)
    misses.push(mark)
    stick(mark)
    camera.show('look')
    if (hunt.lost) return lose()
    if (!save.earned.includes(COLD_CAMERA)) return say(HUNT_LINES[guess])
    arrowTime = ARROW_SECONDS
    say(toldArrow ? HUNT_LINES[guess] : HUNT_LINES.arrow)
    toldArrow = true
  }

  function pointTheWay(dt: number): void {
    arrowTime = started && hunting && !card.isOpen ? arrowTime - dt : 0
    const spot = arrowTime > 0 ? hunt.closest(globe.middle) : undefined
    camera.point(spot && globe.wayTo(spot))
  }

  /** A picture of clouds does not use any film. */
  function missGround(): void {
    play('thunk')
    radarButton.classList.add('hint')
    say(HUNT_LINES.clouds)
  }

  /** A good picture. */
  function develop(fact: HuntFact): void {
    play('sparkle')
    clearMisses()
    if (hunt.won) keep()
    showSpots()
    tell(fact)
  }

  function lose(): void {
    clearMisses()
    play('whoops')
    globe.still = false
    globe.whirl()
    globe.aside = true
    camera.show('card')
    card.open('Out of film!', closeButton('Try again'))
    say(HUNT_LINES.lost)
  }

  /** Pictures are his for good once he has them all. */
  function keep(): void {
    unfinished.delete(id)
    hunt.found.forEach((fact) => remember(save.found, fact.id))
  }

  function finish(): void {
    hunting = globe.still = false
    camera.root.remove()
    showSpots()
    play('fanfare')
    say(HUNT_LINES.won)
  }

  function clearMisses(): void {
    misses.splice(0).forEach((mark) => globe.unpin(mark))
  }

  // ---------- Buttons ----------

  /** He has done everything here, so the map comes first now. He can still stay and play again. */
  const done = !!place.puzzle && finished(id)
  const exploreLine = hasGround(place) ? MAP_LINES.explore : MAP_LINES.exploreMoons
  const button = (words: string, route: Route, big = true) => el('button', { class: big ? 'big go' : '', onclick: () => go(route) }, words)

  /** If there are stars to win, he first picks how tricky it should be. */
  function playAgain(words: string): HTMLButtonElement {
    if (mostStarsAt(id) === 1) return button(words, { name: 'puzzle', id }, false)
    return el('button', { onclick: pickStars }, words, starRow(id))
  }

  function pickStars(): void {
    play('tap')
    globe.aside = true
    card.open('How tricky?', starPicker(id))
    camera.show('card')
    say(PUZZLE_STAR_LINES.pick)
  }

  function nextButtons(): (Node | false | undefined)[] {
    const words = place.puzzle && puzzleWords(place.puzzle)
    if (!hasGround(place)) {
      return [
        words && (done ? playAgain(words.again) : button(words.first, { name: 'puzzle', id })),
        membersOf(id).length > 0 && button('Visit a moon!', { name: 'map', around: id }, done || !words),
      ]
    }
    return [
      done && playAgain(words!.again),
      button(save.landed.includes(id) ? 'Land again' : 'Land!', { name: 'land', id }, !done),
      done && button('Where next?', { name: 'map', around: mapAfter(id) }),
    ]
  }

  const ui = el(
    'div',
    { class: 'screen place' },
    pinRoot,
    hunting && camera.root,
    globe.hasClouds && radarButton,
    el('button', { class: 'round top-left', label: 'Back to the map', onclick: () => go({ name: 'map', around: clusterOf(id) }) }, icon('back')),
    el('div', { class: 'heading' }, place.madeUp && madeUpBadge(), el('h1', {}, place.name), progress),
    card.root,
    // Without ground, there are two buttons from the start.
    el('div', { class: done || !hasGround(place) ? 'corner done' : 'corner' }, ...nextButtons()),
  )
  showSpots()
  later(500, () => !card.isOpen && !started && say(done ? exploreLine : placeLines(id).welcome))

  return {
    scene: globe.scene,
    camera: globe.camera,
    ui,
    tap: (ray) => globe.still && !card.isOpen && globe.turnToTap(ray),
    hold: (down) => globe.hold(down),
    drag: (dx, dy) => globe.drag(dx, dy),
    update(dt) {
      globe.update(dt)
      pointTheWay(dt)
      camera.root.style.setProperty('--globe', `${globe.pixels}px`)
    },
    dispose() {
      quiet()
      hush()
    },
  }
}

/** Stays on the screen the whole time he is at a place that we made up. */
function madeUpBadge(): HTMLElement {
  const { icon: mark, label } = TRUTH.madeUp
  return el('p', { class: 'badge', 'data-level': 'madeUp' }, el('span', { class: 'icon' }, mark), label)
}
