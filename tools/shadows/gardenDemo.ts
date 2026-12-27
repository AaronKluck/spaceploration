import { el, icon } from '../../src/core/dom'
import { later, show, type Screen } from '../../src/core/engine'
import { play } from '../../src/core/sound'
import { quiet, say, speakingTime } from '../../src/narration/narrator'
import { isWon, type State } from '../../src/minigames/gardenBoard'
import { deal, emptyState, type Garden } from '../../src/minigames/gardenDeal'
import { GardenStage } from '../../src/minigames/gardenStage'

const LEVELS: Record<number, Garden[]> = {
  1: [
    { size: 4, seeds: [3], rocks: 1, glimmers: 1, flowers: 1, ways: 2 },
    { size: 4, seeds: [3, 3], glimmers: 1, flowers: 2, ways: 3 },
    { size: 4, seeds: [3, 3, 3], glimmers: 2, flowers: 2, ways: 2 },
  ],
  3: [
    { size: 5, seeds: [2, 2, 2], glimmers: 2, flowers: 3, ways: 1 },
    { size: 5, seeds: [1, 2, 3], glimmers: 2, flowers: 2, ways: 1 },
    { size: 5, seeds: [1, 2, 3, 3], glimmers: 3, flowers: 2, ways: 1 },
  ],
}
const ship = (id: string, text: string) => ({ id: `demo-${id}`, text, by: 'ship' as const })
const TRIES = 3

export function gardenDemo(stars: number, leave: () => Screen): Screen {
  const levels = LEVELS[stars]
  const stage = new GardenStage()
  let at = 0
  let round = deal(levels[0])
  let state: State = emptyState(round.board)
  let tries = TRIES
  let busy = false
  /** The seed he plants next. */
  let next = 0
  const steps = el('div', { class: 'panel' })
  const drops = el('div', { class: 'panel' })
  const seeds = el('div', { class: 'panel' })
  const grow = el('button', { class: 'go big', onclick: press }, 'Grow!')
  const ui = el('div', { class: 'screen' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back', onclick: () => show(leave) }, icon('back')), el('div', { class: 'demo-tools' }, steps, seeds, drops, grow))

  function begin(isNew: boolean): void {
    if (isNew) round = deal(levels[at])
    state = emptyState(round.board)
    tries = TRIES
    busy = false
    stage.lay(round.board, state, stars === 1 ? 0.6 : 0)
    draw()
  }

  function draw(): void {
    if (state[next] !== undefined || next >= state.length) next = Math.max(0, state.findIndex((s) => s === undefined))
    steps.replaceChildren(...levels.map((_, i) => el('i', { class: i < at ? 'got' : i === at ? 'now' : '' })))
    drops.replaceChildren(...Array.from({ length: TRIES }, (_, i) => el('i', { class: i < tries ? 'drop' : 'drop out' })))
    seeds.replaceChildren(...round.board.seeds.map((long, i) => treeButton(long, state[i] !== undefined, i === next && state.includes(undefined), () => { next = i; draw() })))
    grow.disabled = busy || state.includes(undefined)
    grow.style.opacity = grow.disabled ? '0.45' : '1'
  }

  function press(): void {
    if (busy) return
    busy = true
    quiet()
    tries--
    draw()
    play('puff')
    stage.grow(true)
    later(900, () => stage.feel(state))
    later(1500, () => {
      if (isWon(round.board, state)) return win()
      play('whoops')
      say(tries ? ship('oops', 'Oh no, somebody is not happy! Look at the shadows. Then move a tree!') : ship('new', 'The water is all gone. Here is a new garden!'))
      later(stars === 1 ? 2600 : 3600, () => {
        if (!tries) return begin(true)
        busy = false
        stage.grow(false)
        stage.feel([])
        draw()
      })
    })
  }

  function win(): void {
    play('fanfare')
    stage.cheer()
    at++
    draw()
    const line = at < levels.length ? ship('won', 'They love it! Come along, here is another garden!') : ship('all', 'Look at my gardens! You did it, captain!')
    say(line)
    later(speakingTime(line.text), () => {
      if (at < levels.length) return begin(true)
      ui.append(el('button', { class: 'big go demo-win', onclick: () => show(leave) }, 'All done!'))
    })
  }

  begin(false)
  later(500, () => say(stars === 1 ? ship('intro', 'Two suns make two shadows! My purple glimmers only wake up in the dark, where two shadows cross. The yellow flowers want no shadow at all. Tap a square to plant a tree. Then tap Grow!') : ship('hard', 'Now the trees have different sizes, and you have to picture the shadows yourself! A tree with three roofs makes a shadow three squares long.')))

  return {
    scene: stage.scene, camera: stage.camera, ui,
    tap(ray) {
      if (busy) return
      const spot = stage.pick(ray)
      if (spot === undefined) return
      const old = state.indexOf(spot)
      if (old >= 0) { state = state.map((s, i) => (i === old ? undefined : s)); next = old; play('pop') }
      else if (state.includes(undefined)) { state = state.map((s, i) => (i === next ? spot : s)); play('thunk') }
      else return play('tap')
      stage.show(state)
      draw()
    },
    update: (dt) => stage.update(dt),
    dispose: quiet,
  }
}

function treeButton(long: number, isUsed: boolean, isNext: boolean, pick: () => void): HTMLElement {
  const b = el('button', { class: isNext ? 'go' : '', label: `A tree with ${long} roofs`, onclick: pick })
  const roofs = Array.from({ length: long }, (_, i) => `<path d="M${6 + i} ${27 - i * 8}q${10 - i}-11 ${20 - 2 * i} 0z"/>`).join('')
  b.innerHTML = `<svg viewBox="0 0 32 40" width="30" height="38" fill="#1d1a2b" aria-hidden="true"><path d="M15 ${28 - long * 8}h2v${9 + long * 8}h-2z"/>${roofs}</svg>`
  Object.assign(b.style, { minHeight: '50px', padding: '4px 8px', opacity: isUsed ? '0.25' : '1' })
  b.toggleAttribute('disabled', isUsed)
  return b
}
