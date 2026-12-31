import { el } from './dom'

/** How long he has to hold it, in milliseconds. A line under the words fills up meanwhile. */
const HOLD_FOR = 3000

/** A button for something big. It only works when it is held down, so quick taps cannot set it off. */
export function holdButton(text: string, whileHeld: string, act: () => void): HTMLButtonElement {
  const words = el('span', {}, text)
  const button = el('button', { class: 'quiet hold' }, words)
  button.style.setProperty('--hold-for', `${HOLD_FOR}ms`)
  let timer = 0
  const show = (isHeld: boolean) => {
    clearTimeout(timer)
    button.classList.toggle('held', isHeld)
    words.textContent = isHeld ? whileHeld : text
  }
  const press = () => {
    show(true)
    timer = window.setTimeout(() => {
      show(false)
      act()
    }, HOLD_FOR)
  }
  const letGo = () => show(false)
  button.addEventListener('pointerdown', press)
  for (const end of ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur']) button.addEventListener(end, letGo)
  button.addEventListener('keydown', (e) => {
    if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) press()
  })
  // A long press would open a menu on a tablet.
  button.addEventListener('contextmenu', (e) => e.preventDefault())
  return button
}
