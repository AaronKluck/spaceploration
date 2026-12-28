/** Only the planet drums, to try them before there is a world around them. */
import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import '../../src/style.css'
import './start.css'
import { DRUM_LINES } from '../../src/content/galaxyLines'
import { SONGS } from '../../src/content/trappist1'
import { el, icon } from '../../src/core/dom'
import { run, show, step } from '../../src/core/engine'
import { play, wakeSound } from '../../src/core/sound'
import { drumScreen } from '../../src/minigames/drums'
import { hush } from '../../src/narration/narrator'
import { save } from '../../src/save/save'
import { yellowButtons } from './yellow'

const sound = document.querySelector<HTMLButtonElement>('#sound')!
const draw = (): void => sound.replaceChildren(icon(save.sound ? 'sound' : 'mute'))
sound.addEventListener('click', () => {
  save.sound = !save.sound
  if (!save.sound) hush()
  draw()
})
save.sound = true
draw()

const start = (): void =>
  show(() =>
    drumScreen({
      songs: SONGS[0],
      stars: 1,
      done: 0,
      intro: DRUM_LINES.intro,
      // Back to the choice of sounds.
      leave: () => location.reload(),
      keep: () => undefined,
      won(ui) {
        play('fanfare')
        ui.append(el('section', { class: 'panel reward' }, el('h2', {}, 'The band is complete!'), el('p', {}, 'That was one star: three songs.'), el('button', { class: 'big go', onclick: start }, 'Play again')))
      },
    }),
  )

const menu = el(
  'div',
  { class: 'ways' },
  el('section', { class: 'panel' }, el('h2', {}, 'Planet drums'), el('p', {}, 'Pick a sound for the yellow planet. A tap plays it, and the game uses the last one you tapped. The arrow in the game brings you back here.'), yellowButtons(), el('button', { class: 'go', onclick: () => (wakeSound(), menu.remove(), start()) }, el('b', {}, 'Start'))),
)
document.body.append(menu)
document.querySelector('#veil')!.classList.remove('on')
run()
if (import.meta.env.DEV) Object.assign(window, { game: { step, save } })
