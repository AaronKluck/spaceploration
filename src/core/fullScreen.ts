import { icon } from './dom'

/** Where a tap may fill the screen: the button that starts the game, and everything on the map, which he always comes back to. */
const STARTERS = '.title .go, .map button'

/** Opened from a home screen, as an app of its own, it already fills the screen. Only right at the start does this not mean our own button. */
const isApp = matchMedia('(display-mode: fullscreen)').matches

const isFull = (): boolean => document.fullscreenElement !== null

/** The game works just as well when the browser refuses. */
const fill = (): Promise<void> => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined)

/**
 * Hides the bars of the browser, with a button on the title screen and the map that turns this on and off.
 * On a touchscreen, where the bars take up a lot of room, it also happens when he starts to play, unless somebody turned it off.
 * A browser only allows it right after a tap, so it cannot happen sooner.
 */
export function setUpFullScreen(): void {
  const button = document.querySelector<HTMLButtonElement>('#full')!
  button.hidden = isApp || !document.fullscreenEnabled
  if (button.hidden) return
  let wanted = matchMedia('(pointer: coarse)').matches
  const draw = () => {
    button.replaceChildren(icon(isFull() ? 'shrink' : 'grow'))
    button.setAttribute('aria-label', isFull() ? 'Leave full screen' : 'Fill the whole screen')
  }
  button.addEventListener('click', () => {
    wanted = !isFull()
    void (wanted ? fill() : document.exitFullscreen())
    // Or the space bar would press it again later, instead of playing.
    button.blur()
  })
  addEventListener('click', ({ target }) => {
    if (wanted && !isFull() && target instanceof Element && target.closest(STARTERS)) void fill()
  })
  document.addEventListener('fullscreenchange', draw)
  draw()
}
