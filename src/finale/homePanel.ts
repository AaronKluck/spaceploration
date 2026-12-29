import { jarPicture } from '../content/starlight'
import { stops, type StopId } from '../content/stops'
import { el } from '../core/dom'
import { calm } from '../core/engine'
import { note, soundTime } from '../core/sound'
import { rounded } from '../galaxy/distance'
import { namePin } from '../galaxy/pins'
import { starRow } from '../minigames/starPicker'
import { JARS } from './homeCues'
import './flightHome.css'

/** Each jar has its own note, and together they are a little tune. */
const TUNE = [392, 523, 587, 659, 784, 880, 1047]
/** Where his stars are in the sky over his home, in hundredths of the screen: on a wide screen, and on a tall one. Not their real places. */
const IN_THE_SKY: Record<StopId, [wide: [number, number], tall: [number, number]]> = {
  sagittariusA: [[50, 22], [50, 17]],
  crab: [[12, 26], [24, 27]],
  betelgeuse: [[31, 20], [76, 28]],
  kepler16: [[88, 24], [24, 41]],
  cancri: [[69, 22], [76, 42]],
  trappist1: [[34, 47], [25, 55]],
  alphaCentauri: [[66, 48], [74, 56]],
}

/** Everything flat on the screen on the way home: the jars, how far it still is, and his stars in the sky. */
export class HomePanel {
  private readonly far = el('b')
  private readonly jars = JARS.map(jarOf)
  private readonly stars = JARS.map((id) => this.starAt(id))
  readonly ui: HTMLElement

  constructor(back: HTMLElement, pins: HTMLElement, light: () => void) {
    this.ui = el(
      'div',
      { class: 'screen flight-home' },
      pins,
      el('div', { class: 'home-stars' }, ...this.stars),
      el('p', { class: 'home-far' }, this.far, ' light-years from home'),
      el('button', { class: 'big go home-light-up', onclick: light }, 'Find my stars!'),
      el('div', { class: 'home-jars', role: 'img', label: 'Your jars of starlight' }, ...this.jars),
      el('small', { class: 'home-note' }, 'Not their real places in the sky'),
      back,
    )
  }

  private starAt(id: StopId): HTMLElement {
    const { name, lightYears } = stops[id]
    const pin = namePin(name, () => undefined, name, el('small', {}, `${Math.round(lightYears).toLocaleString('en-US')} light-years`), starRow(id))
    pin.tabIndex = -1
    const star = el('div', { class: 'home-star', 'data-star': id }, el('i'), pin)
    const [wide, tall] = IN_THE_SKY[id]
    for (const [key, value] of Object.entries({ '--wx': wide[0], '--wy': wide[1], '--tx': tall[0], '--ty': tall[1] })) star.style.setProperty(key, `${value}`)
    return star
  }

  show(part: string): void {
    this.ui.dataset.part = part
  }

  distance(lightYears: number): void {
    this.far.textContent = lightYears < 0.05 ? '0' : rounded(lightYears)
  }

  /** The first `many` jars glow. Every new one plays its note. */
  jarsLit(many: number): void {
    this.jars.forEach((jar, i) => {
      if (i >= many || jar.classList.contains('lit')) return
      jar.classList.add('lit')
      this.ring(i)
    })
  }

  private ring(i: number, after = 0): void {
    const now = soundTime()
    if (now === undefined) return
    note(now + after, TUNE[i], TUNE[i], 1.1, 'sine', 0.3)
    note(now + after, TUNE[i] * 2, TUNE[i] * 2, 0.6, 'sine', 0.08)
  }

  /** A light flies out of each jar and up to its star. */
  lightUp(): void {
    this.jars.forEach((jar, i) => {
      const star = this.stars[i]
      const [from, to] = [jar, star].map((one) => one.getBoundingClientRect())
      const spark = el('i', { class: 'home-spark' })
      this.ui.append(spark)
      const place = (x: number, y: number, scale: number): string => `translate(${x}px, ${y}px) scale(${scale})`
      const flight = spark.animate(
        [
          { transform: place(from.x + from.width / 2, from.y + from.height * 0.4, 0.3), opacity: 0 },
          { transform: place(from.x + from.width / 2, from.y - 30, 1.2), opacity: 1, offset: 0.25 },
          { transform: place(to.x, to.y, 0.7), opacity: 1 },
        ],
        { duration: calm.matches ? 1 : 1500, delay: i * 450, easing: 'ease-in-out', fill: 'both' },
      )
      flight.onfinish = () => {
        spark.remove()
        star.classList.add('on')
        this.ring(i)
      }
    })
  }

  /** Points at one star, or at none. */
  point(id?: StopId): void {
    for (const star of this.stars) star.classList.toggle('look', star.dataset.star === id)
  }

  /** Shows the little stars under the names: 2 lights up the second one, and 3 the third one. */
  showWins(stars: 0 | 2 | 3): void {
    this.ui.dataset.wins = `${stars}`
  }

  end(...inside: (Node | string)[]): void {
    this.ui.append(el('section', { class: 'panel home-end' }, ...inside))
  }
}

function jarOf(id: StopId): HTMLImageElement {
  const jar = el('img', { alt: '' })
  jar.src = jarPicture(id)
  return jar
}
