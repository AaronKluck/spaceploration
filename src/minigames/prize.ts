import { thumbnail } from '../builder/thumbnails'
import type { Prize, Sight } from '../content/place'
import { puzzleLines } from '../content/script'
import { el } from '../core/dom'
import { later } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { say, speakingTime } from '../narration/narrator'
import { remember, save } from '../save/save'

/** The end of every puzzle: keeps the prize, shows it, and tells its story line by line. `ui` is the puzzle's own screen. */
export function givePrize(ui: HTMLElement, place: Sight, prize: Prize, wonAgain: string): void {
  const isNew = !save.earned.includes(prize.reward)
  remember(save.earned, prize.reward)
  play('fanfare')
  const lines = prize.steps.map((text) => el('li', {}, text))
  const picture = el('img')
  picture.src = thumbnail(prize.reward)
  picture.alt = ''
  ui.append(
    el(
      'section',
      { class: 'panel reward', 'data-reward': prize.reward },
      el('h2', {}, isNew ? `You earned: ${prize.rewardName}!` : wonAgain),
      picture,
      el('ol', {}, ...lines),
      el('button', { class: 'big go', onclick: () => go({ name: 'place', id: place.id }) }, 'Keep exploring!'),
    ),
  )
  tell(place, lines, 0)
}

/** Each line lights up while it is read out. */
function tell(place: Sight, lines: HTMLElement[], i: number): void {
  if (i >= lines.length) return
  const step = puzzleLines(place)!.steps[i]
  lines[i].classList.add('on')
  say(step)
  later(speakingTime(step.text), () => tell(place, lines, i + 1))
}
