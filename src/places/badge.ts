import { TRUTH, type TruthLevel } from '../content/truth'
import { el } from '../core/dom'

/** Says how sure we are: known, only thought, or made up. */
export function badge(level: TruthLevel): HTMLElement {
  const { icon, label } = TRUTH[level]
  return el('p', { class: 'badge', 'data-level': level }, el('span', { class: 'icon' }, icon), label)
}
