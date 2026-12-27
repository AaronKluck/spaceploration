import { el } from '../core/dom'
import { save } from '../save/save'

export interface Line {
  /** Also names its recording: src/narration/voice/<id>.mp3 */
  id: string
  text: string
  /** Who says it, if it is not Heart. The warp ship tells the made-up things at other stars. */
  by?: 'ship'
}

/** Any recording dropped into the voice folder is used instead of the browser's voice. */
const files = import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?url', import: 'default' })
const recordings = new Map(Object.entries(files).map(([path, url]) => [path.slice('./voice/'.length, -'.mp3'.length), url]))

let playing: HTMLAudioElement | null = null

export function hush(): void {
  playing?.pause()
  playing = null
  if ('speechSynthesis' in window) speechSynthesis.cancel()
}

function bestVoice(): SpeechSynthesisVoice | null {
  const english = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'))
  for (const name of ['Samantha', 'Google US English', 'Ava', 'Allison']) {
    const match = english.find((v) => v.name.includes(name))
    if (match) return match
  }
  return english.find((v) => v.lang === 'en-US') ?? null
}

/** Speaks a line. Heart says everything, except what the warp ship tells. */
export function speak(line: Line): void {
  hush()
  if (!save.sound) return
  const file = recordings.get(line.id)
  if (file) {
    playing = new Audio(file)
    void playing.play().catch(() => undefined)
    return
  }
  if (!('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(line.text)
  u.lang = 'en-US'
  u.voice = bestVoice()
  u.rate = 0.95
  u.pitch = line.by ? 1.8 : 1.05
  speechSynthesis.speak(u)
}

const bubble = document.querySelector<HTMLElement>('#bubble')!
let last: Line | null = null
let timer = 0
bubble.addEventListener('click', () => {
  hideBubble()
  // Or the space bar would press it again, instead of playing.
  bubble.blur()
})

/** Speaks a line and shows it in the bubble. Tapping the bubble puts it away, and the voice goes on. */
export function say(line: Line): void {
  last = line
  bubble.replaceChildren(el('span', {}, line.text))
  bubble.classList.toggle('ship', line.by === 'ship')
  bubble.classList.add('on')
  speak(line)
  clearTimeout(timer)
  timer = window.setTimeout(quiet, 3500 + line.text.length * 85)
}

/** True while this line is being said, even if he has put its bubble away. */
export const isSaying = (line: Line): boolean => last === line

/** Puts the bubble away. */
export function quiet(): void {
  clearTimeout(timer)
  last = null
  hideBubble()
}

const hideBubble = (): void => bubble.classList.remove('on')

/** About how many milliseconds it takes to say something. */
export const speakingTime = (text: string): number => 1500 + text.length * 75
