import { TRUTH, type TruthLevel } from '../content/truth'
import { el } from '../core/dom'

/** Says if something is real, a maybe or made up. */
export const badge = (level: TruthLevel): HTMLElement => el('p', { class: 'badge', 'data-level': level }, el('span', { class: 'icon' }, TRUTH[level].icon), TRUTH[level].label)
