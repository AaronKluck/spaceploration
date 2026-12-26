import { DIG_LINES } from '../content/lines'
import type { DigRules, DigTwist, Place } from '../content/place'
import { jumpsFromEarth } from '../content/places'
import { puzzleLines } from '../content/script'
import { later } from '../core/engine'
import { say, speakingTime, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { lights, touching, type Cell } from './digBoard'
import { levelAt, type Deal } from './digDeal'
import type { DigStage } from './digStage'
import { TOOLS, type ToolKind } from './digToolRules'
import type { DigTools } from './digTools'

/** What the lessons need to know about the dig. */
interface Dig {
  place: Place
  rules: DigRules
  stage: DigStage
  tools: DigTools
  /** The kinds of block he has already tapped. */
  met: Set<Cell['kind']>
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
  const { intro } = puzzleLines(dig.place)!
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
  const { rules, tools } = dig
  const newTools = tools.kinds.filter((kind) => !save.told.includes(TOOLS[kind].lesson.id)).map((kind) => toolLesson(dig, kind))
  return save.earned.includes(rules.reward) ? newTools : [...digLessons(dig), ...newTools]
}

/** Tough rock is not here: he hears about it when he first hits it. */
function digLessons(dig: Dig): Lesson[] {
  const { place, rules } = dig
  const has = (twist: DigTwist) => rules.twists?.includes(twist)
  return [
    { line: DIG_LINES.lights, show: () => showLights(dig) },
    ...(has('boom') ? [twistLesson(dig, 'boom', DIG_LINES.boomBoxes)] : []),
    ...(has('gas') ? [twistLesson(dig, 'gas', DIG_LINES.gas)] : []),
    ...(levelAt(jumpsFromEarth(place.id)).boards > 1 ? [{ line: DIG_LINES.parts }] : []),
  ]
}

const twistLesson = ({ met, stage, round }: Dig, kind: DigTwist, line: Line): Lesson => ({
  line,
  isKnown: () => met.has(kind),
  show: () => stage.wiggle(round().board.flat().filter((c) => c.kind === kind), 0.8),
})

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
  const { board } = round()
  const example = board.flat().find((c) => c.scanned && !c.open && lights(board, c) === 1)
  if (!example) return
  stage.wiggle([example], 0.8)
  later(2000, () => stage.wiggle(touching(board, example), 0.8))
}
