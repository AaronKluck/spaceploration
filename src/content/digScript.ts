import type { Line } from '../narration/narrator'
import { ship } from './galaxyLines'
import type { Sight } from './place'
import type { Stop } from './stops'

/** What is said at the start and at the end of a dig that has no prize. */
export interface DigScript {
  intro: Line
  steps: Line[]
}

export const digLines = ({ id, dig }: Sight): DigScript | undefined => dig && { intro: { id: `dig-side-${id}`, text: dig.intro }, steps: stepsOf(id, dig.steps) }

/** The warp ship starts, because the place is made up. Heart tells what is real about it. */
export const starDigLines = ({ id, imagined: { dig } }: Stop): DigScript | undefined => dig && { intro: ship(`dig-side-${id}`, dig.intro), steps: stepsOf(id, dig.steps) }

const stepsOf = (id: string, steps: string[]): Line[] => steps.map((text, i) => ({ id: `dig-side-${id}-${i + 1}`, text }))
