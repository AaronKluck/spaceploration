import { el } from '../core/dom'
import { go } from '../core/router'
import { keptGames, type Kept } from '../save/kept'
import type { Progress } from '../save/progress'
import { switchTo } from '../save/save'
import { SKIPS } from '../travel/skipAhead'
import type { Card } from './card'

/** For grown-ups: skips ahead, or goes back to a game from before. */
export function openSkipCard(card: Card): void {
  const kept = keptGames()
  card.open(
    'Skip ahead',
    el('p', {}, 'The game you have now is kept, and you can come back to it here.'),
    ...SKIPS.map(({ name, make }) => gameButton(`${name} unlocked`, make, 'go')),
    kept.length > 0 && el('h3', {}, 'Games from before'),
    ...kept.map((old) => gameButton(nameOf(old), () => old.game)),
  )
}

const gameButton = (name: string, make: () => Progress, look = ''): HTMLElement =>
  el('button', { class: look, onclick: () => open(make()) }, name)

function open(game: Progress): void {
  switchTo(game)
  go({ name: 'map' })
}

function nameOf({ at, game }: Kept): string {
  const when = new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  const count = game.visited.length + game.stops.length
  return `${when}: ${count} ${count === 1 ? 'place' : 'places'}`
}
