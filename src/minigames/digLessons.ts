import { DIG_LINES } from '../content/lines'
import { FAR_DIG_LINES } from '../content/farDigLines'
import type { DigTwist } from '../content/place'
import { later } from '../core/engine'
import { say, speakingTime, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { lights, touching, type Cell, type Kind } from './digBoard'
import type { Deal } from './digDeal'
import type { DigSite } from './digSite'
import type { DigStage } from './digStage'
import { TOOLS, type ToolKind } from './digToolRules'
import type { DigTools } from './digTools'

/** What the lessons need to know about the dig. */
interface Dig {
  site: DigSite
  stage: DigStage
  tools: DigTools
  /** The kinds of block he has already tapped. */
  met: Set<Kind>
  round: () => Deal
  isDigging: () => boolean
}

interface Lesson {
  line: Line
  /** He already found out by himself. */
  isKnown?: () => boolean
  /** Points at the thing on the screen. */
  show?: () => void
}

/** The welcome, and then a lesson for everything that is new. */
export function introduce(dig: Dig): void {
  const { intro } = dig.site
  say(intro)
  let wait = speakingTime(intro.text)
  for (const lesson of lessons(dig)) {
    later(wait, () => dig.isDigging() && teach(lesson))
    wait += speakingTime(lesson.line.text)
  }
}

function teach({ line, isKnown, show }: Lesson): void {
  if (isKnown?.()) return
  say(line)
  show?.()
}

/** How this dig works, unless he won it before. Each tool is explained only once ever. */
function lessons(dig: Dig): Lesson[] {
  const { site, tools } = dig
  const newTools = tools.kinds.filter((kind) => !save.told.includes(TOOLS[kind].lesson.id)).map((kind) => toolLesson(dig, kind))
  return site.isWon ? newTools : [...digLessons(dig), ...newTools]
}

/** Tough rock is not here: he hears about it when he first hits it. */
const TWIST_LINES: Partial<Record<DigTwist, Line>> = {
  boom: DIG_LINES.boomBoxes,
  gas: DIG_LINES.gas,
  sand: DIG_LINES.sand,
  ooze: DIG_LINES.ooze,
  dark: DIG_LINES.dark,
  gates: DIG_LINES.gates,
  burrow: FAR_DIG_LINES.burrow,
  slide: FAR_DIG_LINES.slide,
  lava: FAR_DIG_LINES.lava,
}

/** The blocks that a twist is about. The others are about the whole board. */
const BLOCKS: Partial<Record<DigTwist, (c: Cell) => boolean>> = {
  boom: (c) => c.kind === 'boom',
  gas: (c) => c.kind === 'gas',
  sand: (c) => c.kind === 'sand',
  ooze: (c) => c.kind === 'ooze',
  gates: (c) => c.kind === 'gate',
  burrow: (c) => c.kind === 'burrow',
}

function digLessons(dig: Dig): Lesson[] {
  const { twists = [] } = dig.site.ground
  return [
    { line: DIG_LINES.lights, show: () => showLights(dig) },
    ...twists.flatMap((twist) => {
      const line = TWIST_LINES[twist]
      return line ? [twistLesson(dig, twist, line)] : []
    }),
    ...(dig.site.level.boards > 1 ? [{ line: DIG_LINES.parts }] : []),
  ]
}

function twistLesson({ met, stage, round }: Dig, twist: DigTwist, line: Line): Lesson {
  const isIt = BLOCKS[twist] ?? (() => false)
  const blocks = () => round().dig.board.flat().filter(isIt)
  return { line, isKnown: () => blocks().some((c) => met.has(c.kind)), show: () => stage.wiggle(blocks(), 0.8) }
}

const toolLesson = ({ tools }: Dig, kind: ToolKind): Lesson => ({
  line: TOOLS[kind].lesson,
  isKnown: () => !tools.has(kind),
  show: () => {
    tools.nudge(kind)
    remember(save.told, TOOLS[kind].lesson.id)
  },
})

/** Shakes a block that has a light, then the blocks that touch it. */
function showLights({ stage, round }: Dig): void {
  const { board } = round().dig
  const example = board.flat().find((c) => c.scanned && !c.open && !c.dim && lights(board, c) === 1)
  if (!example) return
  stage.wiggle([example], 0.8)
  later(2000, () => stage.wiggle(touching(board, example), 0.8))
}
