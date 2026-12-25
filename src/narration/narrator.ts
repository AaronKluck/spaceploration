import { TRUTH, type TruthLevel } from '../content/truth'
import { el } from '../core/dom'
import { save } from '../save/save'

export interface Line {
  /** Names a recording, if there is one: src/narration/voice/<id>.mp3 */
  id: string
  text: string
  level?: TruthLevel
}

/** Any recording dropped into the voice folder is used instead of the browser's voice. */
const recordings = import.meta.glob<string>('./voice/*.{mp3,wav,m4a}', {
  eager: true,
  query: '?url',
  import: 'default',
})
const recordingFor = (id: string): string | undefined =>
  Object.entries(recordings).find(([path]) => path.split('/').pop()!.replace(/\.\w+$/, '') === id)?.[1]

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

/** Speaks a line. Made-up things get a sillier voice. */
export function speak(line: Line): void {
  hush()
  if (!save.sound) return
  const file = recordingFor(line.id)
  if (file) {
    playing = new Audio(file)
    void playing.play().catch(() => undefined)
    return
  }
  if (!('speechSynthesis' in window)) return
  const words = line.level ? `${TRUTH[line.level].spoken} ${line.text}` : line.text
  const u = new SpeechSynthesisUtterance(words)
  u.lang = 'en-US'
  u.voice = bestVoice()
  u.rate = 0.95
  u.pitch = line.level === 'madeUp' ? 1.8 : 1.05
  speechSynthesis.speak(u)
}

const bubble = document.querySelector<HTMLElement>('#bubble')!
let last: Line | null = null
let timer = 0
bubble.addEventListener('click', () => last && say(last))

/** Speaks a line and shows it in the bubble. Tap the bubble to hear it again. */
export function say(line: Line): void {
  last = line
  bubble.replaceChildren(el('span', {}, line.text))
  bubble.classList.add('on')
  speak(line)
  clearTimeout(timer)
  timer = window.setTimeout(quiet, 3500 + line.text.length * 85)
}

/** Hides the bubble and stops talking. */
export function quiet(): void {
  clearTimeout(timer)
  bubble.classList.remove('on')
}
