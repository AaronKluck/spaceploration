import { DRUM_CHEERS, DRUM_LINES, DRUM_OOPS } from '../content/galaxyLines'
import type { DrumSong } from '../content/stops'
import { later, type Screen } from '../core/engine'
import { play, soundTime } from '../core/sound'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import './drums.css'
import { BEATS, beatsOf, darkness, drumsAt, drumsIn, EVERY, isWon, placed, wrongBeats, type Drum, type State } from './drumBoard'
import { deal, openingOf } from './drumDeal'
import { band, BEAT, Beats, bonk, hit, thump } from './drumMusic'
import { DrumPanel } from './drumPanel'
import { DrumStage } from './drumStage'
import { newsFor, RULES, type Told } from './drumTalk'

/** He can play a song this often before he gets a new one. */
export const TRIES = 3

/** One run through some songs, and what is around it. */
export interface DrumRun {
  songs: DrumSong[]
  stars: number
  /** How many songs he has finished already. */
  done: number
  intro: Line
  leave: () => void
  /** After every finished song, and after a loss that takes one away. */
  keep: (done: number) => void
  won: (ui: HTMLElement) => void
}

/** Find out which planets pass in front of the star, and when. Planets go on a wheel of twelve beats, and "Play!" shows if they are right. */
export function drumScreen({ songs, stars, intro, leave, keep, won, ...run }: DrumRun): Screen {
  const stage = new DrumStage()
  const panel = new DrumPanel(leave, start)
  let { done } = run
  /** Planets that the ship has put on, one more after every loss at the same song. */
  let helped = 0
  let tries = TRIES
  let shows = 0
  let song = deal(songs[done])
  let state: State = openingOf(song, helped)
  let mode: 'ready' | 'show' | 'party' | 'answer' = 'ready'
  /** The planet he moved last. */
  let last: Drum | undefined
  /** Beats of this show that he has heard. */
  let judged = new Set<number>()
  let hushed = 0
  /** There while a planet plays all by itself, and a new one for every tap. */
  let solo: object | undefined
  const heard = new Set<Line>()
  /** With one star, he sees at once what fits. */
  const sees = stars === 1
  const beats = new Beats(order, pass)
  begin()

  function begin(): void {
    mode = 'ready'
    state = openingOf(song, helped)
    last = undefined
    stage.lay(song, state)
    panel.showSongs(done, songs.length)
    showTools()
    mark()
  }

  function showTools(): void {
    panel.showTries(tries, TRIES)
    const on = drumsIn(state).length
    // With one star, he can see that it is right, and then the button says so too.
    panel.showOn(on, playing(), sees ? isWon(song.dark, state) : on === playing())
  }

  /** How many planets this song has. */
  function playing(): number {
    return drumsIn(song.answer).length
  }

  function mark(): void {
    if (sees) stage.preview(last)
    else stage.clearMarks()
  }

  // ---------- Moving planets ----------

  const isFixed = (drum: Drum): boolean => openingOf(song, helped)[drum] !== undefined

  function change(drum: Drum, first?: number): void {
    if (state[drum] === first) return
    endSolo()
    const isNew = state[drum] === undefined || first === undefined
    state = placed(state, drum, first)
    last = drum
    stage.show(state)
    play(isNew ? 'snap' : 'tap')
    showTools()
    mark()
  }

  /** Only as many planets as are playing. */
  function isFull(drum: Drum): boolean {
    if (state[drum] !== undefined || drumsIn(state).length < playing()) return false
    cannot(drum)
    tell(DRUM_LINES.full)
    return true
  }

  function cannot(drum: Drum): void {
    stage.shake(drum)
    play('thunk')
  }

  /** The music stops, and he hears only this planet, once around the wheel at its own speed. Another tap starts it over. */
  function playAlone(drum: Drum): void {
    const mine = (solo = {})
    quiet()
    stage.playing(drum, BEATS * BEAT)
    for (const beat of beatsOf(drum, 0)) later(beat * BEAT * 1000, () => solo === mine && strike(drum, beat))
    later(BEATS * BEAT * 1000, () => solo === mine && endSolo())
  }

  function endSolo(): void {
    solo = undefined
    stage.playing()
  }

  function strike(drum: Drum, beat: number): void {
    hit(drum, beat, soundTime() ?? 0, 1)
    stage.sing(drum, beat)
  }

  // ---------- The show ----------

  /** The whole song once around, and every wrong beat goes bonk. */
  function start(): void {
    if (mode !== 'ready') return
    mode = 'show'
    endSolo()
    shows++
    panel.wait()
    quiet()
    stage.blinkAt()
    hushed = 0
    judged = new Set()
    stage.clearMarks()
    beats.restart(0.7)
  }

  /** Orders the sounds of a beat, a bit ahead of time. */
  function order(count: number, at: number): void {
    const beat = count % BEATS
    const here = drumsAt(state, beat)
    if (mode === 'show') {
      if (count >= BEATS) return
      const isRight = here.length === song.dark[beat]
      if (!isRight) bonk(at)
      if (song.dark[beat]) thump(song.dark[beat], at, 1)
      if (isRight) for (const drum of here) hit(drum, beat, at, 1)
      return
    }
    if (solo) return
    const loud = hushed > 0 && mode !== 'party' ? 0.4 : 1
    if (song.dark[beat]) thump(song.dark[beat], at, loud * 0.6)
    // He hears who belongs here, and louder once that planet is in its place.
    for (const drum of drumsAt(song.answer, beat)) hit(drum, beat, at, here.includes(drum) ? loud : loud * 0.7)
    if (mode === 'party') band(count, at)
  }

  function pass(count: number): void {
    const beat = count % BEATS
    if (mode === 'show' && count === BEATS) return finish()
    if (!solo) stage.beat(beat)
    if (mode === 'party') return stage.spark(beat)
    if (mode !== 'show') return
    judged.add(beat)
    stage.judge(judged, last)
    if (song.dark[beat] && song.dark[beat] === darkness(state)[beat]) {
      stage.jump(beat)
      stage.spark(beat)
    }
  }

  function finish(): void {
    if (isWon(song.dark, state)) return win()
    tries--
    if (!tries) return lose()
    mode = 'ready'
    showTools()
    const line = heard.has(DRUM_LINES.wrong) ? DRUM_OOPS[shows % DRUM_OOPS.length] : DRUM_LINES.wrong
    heard.add(DRUM_LINES.wrong)
    talk(line)
    if (wrongBeats(song.dark, state).length === BEATS) mark()
  }

  function win(): void {
    mode = 'party'
    stage.blinkAt()
    done++
    helped = 0
    tries = TRIES
    keep(done)
    panel.showSongs(done, songs.length)
    // Twice around with the whole band.
    const seconds = BEATS * 2 * BEAT
    stage.celebrate(seconds)
    const cheer = DRUM_CHEERS[(done + stars) % DRUM_CHEERS.length]
    later(900, () => say(cheer))
    later(seconds * 1000, () => {
      if (done === songs.length) {
        panel.hideTools()
        won(panel.ui)
        return
      }
      song = deal(songs[done])
      begin()
      explain(newsFor(songs, done))
    })
  }

  /** He sees and hears how it goes, and gets a new song. */
  function lose(): void {
    mode = 'answer'
    panel.showTries(0, TRIES)
    talk(DRUM_LINES.answer)
    later(1400, () => {
      state = song.answer
      stage.show(state)
      stage.preview()
      play('sparkle')
    })
    later(1400 + speakingTime(DRUM_LINES.answer.text), () => {
      tries = TRIES
      helped = Math.min(helped + 1, playing() - 1)
      song = deal(songs[done])
      begin()
      if (helped) talk(DRUM_LINES.help)
      else explain(RULES)
    })
  }

  // ---------- What to say ----------

  /** Says one thing after the other, and what it is about blinks. It stops when he plays the song. */
  function explain([next, ...rest]: Told[]): void {
    const [now, seen] = [song, shows]
    if (!next) return stage.blinkAt()
    const [line, part] = next
    talk(line)
    stage.blinkAt(part)
    later(speakingTime(line.text), () => mode === 'ready' && song === now && shows === seen && explain(rest))
  }

  /** The music gets softer while somebody talks. */
  function talk(line: Line): void {
    hushed = speakingTime(line.text) / 1000
    say(line)
  }

  function tell(line: Line): void {
    if (heard.has(line) || mode !== 'ready') return
    heard.add(line)
    talk(line)
  }

  later(500, () => explain([[intro], ...RULES, ...newsFor(songs, done)]))

  if (import.meta.env.DEV) Object.assign(window, { drumTest: { answer: () => song.answer, put: change, start } })

  return {
    scene: stage.scene,
    camera: stage.camera,
    ui: panel.ui,
    tap(ray) {
      const touch = mode === 'ready' ? stage.pick(ray) : undefined
      if (!touch) return
      const { drum, isWaiting } = touch
      // A tap on a planet beside the wheel plays its drum, and a tap on the wheel turns it one beat on.
      if (isWaiting) return playAlone(drum)
      if (isFixed(drum)) return cannot(drum)
      change(drum, (state[drum]! + 1) % EVERY[drum])
    },
    grab(ray) {
      const touch = mode === 'ready' ? stage.pick(ray) : undefined
      if (!touch) return
      play('tap')
      // The words could cover the wheel. The voice goes on.
      quiet()
      stage.grab(touch, ray)
    },
    drag(_dx, _dy, ray) {
      const moved = stage.drag(ray)
      if (!moved || state[moved.drum] === moved.first) return
      if (isFixed(moved.drum)) {
        stage.drop()
        cannot(moved.drum)
      } else if (isFull(moved.drum)) stage.drop()
      else change(moved.drum, moved.first)
    },
    drop: () => stage.drop(),
    update(dt) {
      hushed = Math.max(0, hushed - dt)
      beats.update(dt)
      stage.update(dt, beats.now)
    },
    dispose: quiet,
  }
}


