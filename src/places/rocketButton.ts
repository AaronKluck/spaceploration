import { MAP_LINES } from '../content/lines'
import { places, type RocketGoal } from '../content/places'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { play } from '../core/sound'
import { say } from '../narration/narrator'
import type { Card } from './card'

/** For flying to a world again. Without this he goes right back to it, and nobody asks. */
export const rocketButton = (onclick: () => void): HTMLButtonElement =>
  el('button', { class: 'round fly-again', label: 'Build a rocket and fly here again', onclick }, icon('rocket'))

/** Asks first, because building takes a while. In the asteroid belt, he also picks which world. */
export function askToFly(card: Card, goals: RocketGoal[]): void {
  play('tap')
  const yes = (id: RocketGoal) => el('button', { class: 'big go', onclick: () => go({ name: 'hangar', target: id }) }, goals.length > 1 ? places[id].name : 'Yes!')
  card.open('Build a rocket?', ...goals.map(yes), el('button', { onclick: () => card.close() }, 'Stay here'))
  say(MAP_LINES.flyAgain)
}
