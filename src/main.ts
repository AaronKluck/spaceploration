import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import './style.css'
import { hangar } from './builder/hangar'
import { launchSite } from './builder/launchSite'
import { thumbnail } from './builder/thumbnails'
import { icon } from './core/dom'
import { run, step } from './core/engine'
import { go, setRoutes } from './core/router'
import { landScreen } from './minigames/land'
import { puzzleScreen } from './minigames/puzzles'
import { hush } from './narration/narrator'
import { placeScreen } from './places/place'
import { title } from './places/title'
import { save, store } from './save/save'
import { map } from './travel/map'
import { starMap } from './travel/starMap'
import { preparePlanet } from './world/planets'
import { sceneIn } from './world/sky'

setRoutes({
  title: () => title(),
  map: (r) => map(r.travelTo, r.around),
  starMap: () => starMap(),
  hangar: (r) => hangar(r.target),
  place: (r) => placeScreen(r.id),
  land: (r) => landScreen(r.id),
  puzzle: (r) => puzzleScreen(r.id, r.stars),
})

setUpSoundButton()
go({ name: 'title' })
run()
prepareInSpareTime([
  () => preparePlanet('sun'),
  () => preparePlanet('moon'),
  () => preparePlanet('mars'),
  () => preparePlanet('vesta'),
  () => preparePlanet('ceres'),
  () => preparePlanet('venus'),
  () => preparePlanet('mercury'),
  () => preparePlanet('jupiter'),
  () => preparePlanet('europa'),
  () => preparePlanet('io'),
  () => preparePlanet('ganymede'),
  () => preparePlanet('callisto'),
  () => preparePlanet('saturn'),
  () => preparePlanet('titan'),
  () => preparePlanet('enceladus'),
  () => preparePlanet('mimas'),
  () => preparePlanet('iapetus'),
  () => preparePlanet('hyperion'),
  () => preparePlanet('uranus'),
  () => preparePlanet('miranda'),
  () => preparePlanet('ariel'),
  () => preparePlanet('umbriel'),
  () => preparePlanet('titania'),
  () => preparePlanet('oberon'),
  () => preparePlanet('neptune'),
  () => preparePlanet('triton'),
  () => preparePlanet('pluto'),
  () => preparePlanet('charon'),
  launchSite,
  () => thumbnail('engine'),
  () => sceneIn('day', 1),
])

function setUpSoundButton(): void {
  const button = document.querySelector<HTMLButtonElement>('#sound')!
  const draw = () => {
    button.replaceChildren(icon(save.sound ? 'sound' : 'mute'))
    button.setAttribute('aria-label', save.sound ? 'Turn sound off' : 'Turn sound on')
  }
  button.addEventListener('click', () => {
    save.sound = !save.sound
    store()
    if (!save.sound) hush()
    draw()
  })
  draw()
}

/** Makes big things one at a time while the title is showing, so the next screens open quickly. */
function prepareInSpareTime([next, ...rest]: (() => unknown)[]): void {
  if (!next) return
  setTimeout(() => {
    next()
    prepareInSpareTime(rest)
  }, 400)
}

// For testing: jump between screens and run the clock by hand.
if (import.meta.env.DEV) Object.assign(window, { game: { go, step, save } })
