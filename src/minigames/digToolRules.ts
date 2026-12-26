import type { PartKind } from '../builder/rules'
import { DIG_LINES } from '../content/lines'
import { ICE_RADAR, MELT_PROBE, type DigRules } from '../content/place'
import type { Line } from '../narration/narrator'
import { RADAR_WIDTH } from './digBoard'

/** Prizes that help him dig. Each works once per dig, and needs no battery. */
export type ToolKind = 'radar' | 'robot'

interface Tool {
  prize: PartKind
  name: string
  /** How many columns it goes through. */
  width: number
  /** Rows per second. */
  speed: number
  lesson: Line
}

export const TOOLS: Record<ToolKind, Tool> = {
  radar: { prize: ICE_RADAR, name: 'Ice radar', width: RADAR_WIDTH, speed: 3.2, lesson: DIG_LINES.radar },
  robot: { prize: MELT_PROBE, name: 'Ice-melting robot', width: 1, speed: 2.2, lesson: DIG_LINES.robot },
}

/** The tools he has earned that work here. Radar looks through ice and dry rock, but the robot can only melt ice. */
export const toolsFor = ({ icy }: DigRules, earned: PartKind[]): ToolKind[] =>
  (Object.keys(TOOLS) as ToolKind[]).filter((kind) => earned.includes(TOOLS[kind].prize) && (icy || kind !== 'robot'))
