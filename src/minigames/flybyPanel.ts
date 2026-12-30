import './flyby.css'
import type { Sight } from '../content/place'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import type { Wish } from './flybyBoard'
import { ROBOTS } from './flybyRules'
import { flybyPhotos, NAMES, type Subject } from './flybyPhotos'
import type { Plan, Shot } from './flybyPlan'

const ROBOT = '<path d="M3 15h15l-7.500-6z"/><path d="M5 8c0-4 11-4 11 0z"/>'
const FILM = '<rect x="3" y="5" width="18" height="14" rx="2.500"/><circle cx="12" cy="12" r="3.600"/>'

interface Actions {
  /** He tapped a stop on the film, with or without a photo. */
  pick(stop: number): void
  /** He tapped something on the list. */
  ask(wish: Wish): void
  go(): void
}

/** What the film shows. */
export interface FilmView {
  plan: Plan
  now: number
  /** Everything in each planned picture. */
  got: Wish[][]
  bad: ReadonlySet<number>
  /** A stop whose picture is planned for him. */
  gift?: number
  /** The one to tap next, while he is still learning. */
  hint?: number
}

/** The film, the list of pictures he needs, the robots he has left, and Go. */
export class FlybyPanel {
  readonly ui: HTMLElement
  /** The moons have to fit in here. */
  readonly room = el('div', { class: 'flyby-room' })
  private readonly flights = el('div', { class: 'found-count', role: 'img' })
  private readonly robots = el('div', { class: 'robots', role: 'img' })
  private readonly rolls = el('div', { class: 'rolls', role: 'img' })
  private readonly wishes = el('div', { class: 'wishes', role: 'group', label: 'Pictures to take' })
  private readonly film = el('div', { class: 'film', role: 'group', label: 'Your plan' })
  private readonly send: HTMLButtonElement
  private readonly remote: HTMLElement
  private readonly photos = flybyPhotos()

  constructor(
    place: Sight,
    labels: HTMLElement,
    private readonly actions: Actions,
  ) {
    this.send = el('button', { class: 'go send', onclick: () => actions.go() }, 'Go!')
    this.remote = el(
      'section',
      { class: 'panel remote', label: 'Plan the flight' },
      el('div', { class: 'meters' }, this.flights, this.robots),
      this.wishes,
      this.film,
      el('div', { class: 'last-row' }, this.rolls, this.send),
    )
    const back = el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: () => go({ name: 'place', id: place.id }) }, icon('back'))
    this.ui = el('div', { class: 'screen flyby' }, labels, back, this.room, this.remote)
  }

  /** One mark for each flight past Pluto. */
  showFlights(done: number, total: number): void {
    this.flights.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.flights.setAttribute('aria-label', `Flight ${Math.min(done + 1, total)} of ${total}`)
  }

  showRobots(left: number): void {
    this.robots.replaceChildren(...drawings(ROBOT, left, ROBOTS))
    this.robots.setAttribute('aria-label', `Robots left: ${left} of ${ROBOTS}`)
  }

  /** Under each one is a dot for every stop: bright if the robot can see it from there. */
  showWishes(wishes: readonly Wish[], got: ReadonlySet<Wish>, sightsOf: (wish: Wish) => boolean[]): void {
    this.wishes.replaceChildren(
      ...wishes.map((wish) => {
        const parts = [this.photo(wish), el('span', {}, NAMES[wish]), dots(sightsOf(wish)), got.has(wish) && icon('check')]
        return el('button', { class: got.has(wish) ? 'wish got' : 'wish', label: NAMES[wish], onclick: () => this.actions.ask(wish) }, ...parts)
      }),
    )
  }

  /** Only when there is less film than there are stops. */
  showRolls(left: number, total: number, stops: number): void {
    this.rolls.hidden = total >= stops
    this.rolls.replaceChildren(...drawings(FILM, left, total))
    this.rolls.setAttribute('aria-label', `Film left: ${left} of ${total}`)
  }

  refuseFilm(): void {
    this.rolls.classList.remove('no')
    void this.rolls.offsetWidth
    this.rolls.classList.add('no')
  }

  showFilm(view: FilmView): void {
    this.film.style.setProperty('--stops', `${view.plan.length}`)
    this.film.replaceChildren(...view.plan.map((_, stop) => this.stopButton(stop, view)))
  }

  /** Go wakes up once there is something to send, and glows when the plan has it all. */
  readyToGo(some: boolean, all: boolean): void {
    this.send.classList.toggle('wait', !some)
    this.send.classList.toggle('glow', all)
  }

  // ---------- In flight ----------

  /** An empty film, before the first picture. */
  startFlight(plan: Plan): void {
    this.lock(true)
    this.showFilm({ plan: plan.map(() => undefined), now: -1, got: [], bad: new Set() })
  }

  passStop(stop: number): void {
    this.film.querySelectorAll('.stop').forEach((frame, i) => frame.classList.toggle('now', i === stop))
  }

  /** The picture comes out of the camera, good or bad. */
  develop({ stop, aimed, got, trouble }: Shot, inFront: Subject): void {
    const frame = this.film.querySelectorAll('.stop')[stop]
    const shown: Subject[] = trouble === 'hidden' ? [inFront] : trouble === 'turned' ? ['back'] : trouble ? [aimed] : got
    frame.replaceChildren(...this.pictures(shown))
    frame.classList.add('planned', 'snapped', ...(trouble ? ['bad', trouble] : ['good']))
  }

  lock(on: boolean): void {
    this.remote.classList.toggle('driving', on)
    this.remote.querySelectorAll('button').forEach((button) => (button.disabled = on))
  }

  offerRetry(retry: () => void): void {
    const button = el('button', { class: 'big go again' }, 'Try again!')
    button.addEventListener('click', () => {
      button.remove()
      retry()
    })
    this.ui.append(button)
  }

  hideTools(): void {
    this.remote.hidden = true
  }

  /** One square of the film: its number, or a photo that he can take out. */
  private stopButton(stop: number, { plan, now, got, bad, gift, hint }: FilmView): HTMLElement {
    const wish = plan[stop]
    const classes = ['stop', stop === now && 'now', wish && 'planned', bad.has(stop) && 'bad', wish && stop === gift && 'gift', stop === hint && 'hint']
    const button = el('button', { class: classes.filter(Boolean).join(' '), onclick: () => this.actions.pick(stop) })
    button.ariaLabel = `Stop ${stop + 1}${wish ? `: take out ${NAMES[wish]}` : ''}`
    if (wish) button.append(...this.pictures(got[stop].length ? got[stop] : [wish]), el('span', { class: 'take-out' }, icon('close')))
    else button.append(el('b', {}, `${stop + 1}`))
    return button
  }

  private pictures(subjects: readonly Subject[]): HTMLElement[] {
    return [el('span', { class: `photo of-${Math.min(4, subjects.length)}` }, ...subjects.map((subject) => this.photo(subject)))]
  }

  private photo(subject: Subject): HTMLImageElement {
    const img = el('img')
    img.src = this.photos.get(subject)!
    img.alt = ''
    img.draggable = false
    return img
  }
}

const dots = (bright: boolean[]): HTMLElement => el('span', { class: 'dots' }, ...bright.map((on) => el('i', { class: on ? 'on' : '' })))

/** A row of little drawings, the first ones bright. */
function drawings(drawing: string, bright: number, total: number): Element[] {
  return Array.from({ length: total }, (_, i) => {
    const holder = document.createElement('template')
    holder.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i < bright ? '' : 'used'}">${drawing}</svg>`
    return holder.content.firstElementChild!
  })
}
