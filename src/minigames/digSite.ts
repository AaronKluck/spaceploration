import { digLines, starDigLines } from '../content/digScript'
import type { DigLevel, DigRules, Ground, Place, SideDig, World } from '../content/place'
import { jumpsFromEarth, places, type PlaceId, type Sight } from '../content/places'
import { puzzleLines } from '../content/script'
import { stops, type Stop, type StopId } from '../content/stops'
import { go, type Route } from '../core/router'
import type { Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { levelAt } from './digDeal'
import { showFinds } from './digEnd'
import { givePrize } from './prize'
import { isStop, type PuzzleId } from './puzzleStars'

/** Somewhere to dig: for a prize, or just for fun. */
export interface DigSite {
  id: PuzzleId
  name: string
  world: World
  ground: Ground
  level: DigLevel
  intro: Line
  /** He knows how it works, because he has won here before. */
  isWon: boolean
  /** Made up, with a pink edge and local animals. */
  isImagined: boolean
  /** Where he goes when he leaves. */
  back: Route
  /** He found everything. */
  finish(ui: HTMLElement): void
}

/** The dig that earns the prize of a place. */
export const prizeDig = (place: Place, rules: DigRules): DigSite => ({
  id: place.id,
  name: place.name,
  world: place.world,
  ground: rules,
  level: rules.level ?? levelAt(jumpsFromEarth(place.id)),
  intro: puzzleLines(place)!.intro,
  isWon: save.earned.includes(rules.reward),
  isImagined: false,
  back: { name: 'place', id: place.id },
  finish: (ui) => givePrize(ui, place, rules, `You found all the ${rules.treasure.name}!`),
})

/** The dig at a place or a star that has another puzzle. */
export function sideDig(id: PuzzleId): DigSite {
  return isStop(id) ? starDig(id) : placeDig(id)
}

function placeDig(id: PlaceId): DigSite {
  const place: Sight & { world?: World } = places[id]
  const { dig, name } = place
  const world = dig?.world ?? place.world
  if (!dig || !world) throw new Error(`There is nothing to dig for at ${name}`)
  return forFun(id, name, world, dig, digLines(place)!, { name: 'place', id })
}

function starDig(id: StopId): DigSite {
  const stop: Stop = stops[id]
  const { dig, name } = stop.imagined
  if (!dig) throw new Error(`There is no ground to dig in at ${name}`)
  return forFun(id, name, dig.world, dig, starDigLines(stop)!, { name: 'imagined', id })
}

function forFun(id: PuzzleId, name: string, world: World, dig: SideDig, { intro, steps }: { intro: Line; steps: Line[] }, back: Route): DigSite {
  return {
    id,
    name,
    world,
    ground: dig,
    level: dig.level ?? levelAt(jumpsFromEarth(id as PlaceId)),
    intro,
    isWon: save.dug.includes(id),
    isImagined: isStop(id),
    back,
    finish(ui) {
      remember(save.dug, id)
      showFinds(ui, `You found all the ${dig.treasure.name}!`, dig.treasure, steps, { again: () => go({ name: 'dig', id }), leave: () => go(back) })
    },
  }
}
