import { MathUtils } from 'three'
import { el } from '../core/dom'
import { calm } from '../core/engine'

/** All in the distance from Earth to the Sun. */
const NEPTUNE = 30
/** One light-day in November 2026: https://science.nasa.gov/mission/voyager/voyager-1/voyager-1-what-is-a-light-day/ */
const VOYAGER = 173
/** 4.37 light-years, the two big stars: https://exoplanetarchive.ipac.caltech.edu/overview/Proxima%20Cen has Proxima, which is a bit closer. */
const ALPHA = 276_000

/** How much fits on the screen: our planets, or everything from here to the next star. */
const WIDE = { near: 290, far: ALPHA / 0.64 }
/** Where the Sun is, from 0 to 1 along the screen. */
const SUN_AT = 0.18
const SECONDS = 5

/**
 * How far apart things really are, on one line. It needs no 3D: they are all too small to see, so each is a dot with a name.
 * The first step is the map he knows, and the second one shows how far the next star is.
 */
export class RealStars {
  private readonly orbit = el('i', { class: 'planets-ring' })
  private readonly sun = dot('sun', 'Our Sun')
  private readonly voyager = dot('robot', 'Voyager 1')
  private readonly alpha = dot('next', 'Alpha Centauri', '4 light-years')
  private readonly line = el('i', { class: 'star-line' })
  readonly ui = el('div', { class: 'real-stars' }, this.line, this.orbit, this.voyager, this.alpha, this.sun)
  /** 0 is near, and 1 is far. */
  private zoom = 0
  private to = 0

  show(view: 'easy' | 'near' | 'far'): void {
    this.to = view === 'far' ? 1 : 0
    if (view === 'easy') this.zoom = 0
  }

  update(dt: number): void {
    const step = calm.matches ? 1 : dt / SECONDS
    this.zoom = MathUtils.clamp(this.zoom + (this.to > this.zoom ? step : -step), Math.min(this.to, this.zoom), Math.max(this.to, this.zoom))
    const t = MathUtils.smootherstep(this.zoom, 0, 1)
    // Evenly in powers, so that it feels like one long flight backward.
    const width = Math.exp(MathUtils.lerp(Math.log(WIDE.near), Math.log(WIDE.far), t))
    const isTall = innerHeight > innerWidth
    const long = isTall ? innerHeight * 0.62 : innerWidth
    const at = (far: number): number => (SUN_AT + far / width) * long
    const put = (node: HTMLElement, far: number): void => {
      const along = at(far)
      node.style.transform = isTall ? `translate(${innerWidth / 2}px, ${innerHeight * 0.84 - along}px)` : `translate(${along}px, ${innerHeight / 2}px)`
      node.hidden = along > long * 1.1
    }
    put(this.sun, 0)
    put(this.voyager, VOYAGER)
    put(this.alpha, ALPHA)
    const ring = (NEPTUNE / width) * long
    put(this.orbit, 0)
    this.orbit.style.setProperty('--r', `${ring}px`)
    this.orbit.classList.toggle('named', ring > 40)
    // Too close to the Sun to tell them apart.
    if (at(VOYAGER) - at(0) < 70) this.voyager.hidden = true
    this.sun.classList.toggle('all', ring < 6)
    put(this.line, 0)
    this.line.style.setProperty('--long', `${Math.min(at(ALPHA), long * 1.2) - at(0)}px`)
  }
}

const dot = (kind: string, name: string, more?: string): HTMLElement => el('div', { class: `far-dot ${kind}` }, el('i', {}), el('span', {}, name, more ? el('small', {}, more) : undefined))
