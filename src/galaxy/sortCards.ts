import { imaginedLines, SORT_LINES } from '../content/galaxyLines'
import type { Stop } from '../content/stops'
import { TRUTH } from '../content/truth'
import { el } from '../core/dom'
import { later } from '../core/engine'
import { play } from '../core/sound'
import { say, speak, speakingTime } from '../narration/narrator'

/** Is it real, or is it made up? He sorts one card after the other, and can't lose anything. */
export function sortCards(stop: Stop, done: () => void): HTMLElement {
  const { cards } = stop.imagined
  const lines = imaginedLines(stop).cards
  const question = el('p', { class: 'question' })
  const pile = (isReal: boolean): HTMLButtonElement => {
    const { icon, label } = isReal ? { ...TRUTH.known, label: 'Real' } : TRUTH.madeUp
    return el('button', { class: `pile ${isReal ? 'real' : 'fake'}`, onclick: () => sort(isReal) }, el('span', { class: 'badge', 'data-level': isReal ? 'known' : 'madeUp' }, el('span', { class: 'icon' }, icon), label))
  }
  const piles = [pile(true), pile(false)]
  const next = el('button', { class: 'big go', onclick: () => (i + 1 < cards.length ? ask(i + 1) : finish()) }, 'Next!')
  const marks = cards.map(() => el('i'))
  const root = el('section', { class: 'panel sorting' }, el('h2', {}, 'Real or made up?'), el('div', { class: 'marks' }, ...marks), question, el('div', { class: 'piles' }, ...piles), next)
  let i = 0

  function ask(which: number): void {
    i = which
    question.textContent = cards[i].question
    question.className = 'question'
    next.hidden = true
    piles.forEach((button) => {
      button.disabled = false
      button.classList.remove('right')
    })
    marks.forEach((mark, n) => mark.classList.toggle('now', n === i))
    // The words are on the card already.
    speak(lines[i].question)
  }

  /** The card goes to the right pile either way, and Heart says why. */
  function sort(saysReal: boolean): void {
    const { isReal, answer } = cards[i]
    play(saysReal === isReal ? 'sparkle' : 'boing')
    piles.forEach((button) => (button.disabled = true))
    piles[isReal ? 0 : 1].classList.add('right')
    question.textContent = answer
    question.classList.add(isReal ? 'is-real' : 'is-fake')
    marks[i].classList.add(isReal ? 'real' : 'fake')
    next.hidden = false
    speak(lines[i].answer)
  }

  function finish(): void {
    play('fanfare')
    root.remove()
    say(SORT_LINES.done)
    done()
  }

  next.hidden = true
  question.textContent = SORT_LINES.intro.text
  piles.forEach((button) => (button.disabled = true))
  speak(SORT_LINES.intro)
  later(speakingTime(SORT_LINES.intro.text), () => ask(0))
  return root
}
