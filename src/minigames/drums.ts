import { DRUM_CHEERS, DRUM_LINES, DRUM_OOPS } from '../content/drumLines'
import { imaginedLines } from '../content/galaxyLines'
import type { DrumRules, Stop } from '../content/stops'
import { later, type Screen } from '../core/engine'
import { play, soundTime } from '../core/sound'
import '../galaxy/galaxy.css'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import './drums.css'
import { BEATS, beatsOf, darkness, drumsAt, drumsIn, EVERY, isWon, placed, type Drum, type State } from './drumBoard'
import { deal, openingOf } from './drumDeal'
import { band, BEAT, Beats, bonk, hit, starSound } from './drumMusic'
import { DrumPanel } from './drumPanel'
import { DrumStage } from './drumStage'
import { newsFor, rulesFor, type Told } from './drumTalk'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

/** He can play a song this often before he gets a new one. */
const TRIES = 3

/**
 * Find out which planets pass in front of the star, and when. Planets go on a wheel of twelve beats, and "Play!" shows if
 * they are right. More `stars` are harder: with two he no longer sees at once what fits, and with three the band stops at
 * the first wrong beat.
 */
export function drumScreen(stop: Stop, rules: DrumRules, stars: number): Screen {
  const songs = rules.levels[stars - 1]
  const stage = new DrumStage()
  const panel = new DrumPanel(stop, start)
  let done = Math.min(runAt(stop.id, stars), songs.length - 1)
  /** How often he lost each song. */
  const losses = songs.map(() => 0)
  let tries = TRIES
  let shows = 0
  let song = deal(songs[done])
  let state: State = openingOf(song, helped())
  let mode: 'ready' | 'show' | 'party' | 'answer' = 'ready'
  /** The planet he moved last. */
  let last: Drum | undefined
  /** Beats of this show that he has heard. */
  let judged = new Set<number>()
  /** False once the band has stopped in the middle of a show. */
  let isPlaying = true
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
    state = openingOf(song, helped())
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

  /** Planets that the ship has put on, one for every loss at this song, also when he comes back to it later. */
  function helped(): number {
    return Math.min(losses[done], playing() - 1)
  }

  function mark(): void {
    if (sees) stage.rim.preview(state, last)
    else stage.rim.judge(state, new Set())
  }

  // ---------- Moving planets ----------

  const isFixed = (drum: Drum): boolean => openingOf(song, helped())[drum] !== undefined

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
    hit(drum, soundTime() ?? 0, 1)
    stage.sing(drum, beat)
  }

  // ---------- The show ----------

  /** The whole song once around, and every wrong beat goes bonk. */
  function start(): void {
    if (mode !== 'ready') return
    mode = 'show'
    endSolo()
    shows++
    isPlaying = true
    panel.wait()
    quiet()
    stage.rim.blinkAt()
    hushed = 0
    judged = new Set()
    stage.rim.judge(state, new Set())
    beats.restart(0.7)
  }

  /** Orders the sounds of a beat, a bit ahead of time. */
  function order(count: number, at: number): void {
    const beat = count % BEATS
    const here = drumsAt(state, beat)
    if (mode === 'show') {
      if (count >= BEATS || !isPlaying) return
      if (here.length === song.dark[beat]) return sing(here, at, 1)
      return bonk(at)
    }
    if (solo) return
    // The rest of the band needs some room too.
    const loud = mode === 'party' ? 0.8 : hushed > 0 ? 0.4 : 1
    if (mode === 'ready' && !sees) starSound(song.seen[beat], at, loud * 0.8)
    // With one star he hears who belongs here, and louder once that planet is in its place.
    const all = mode === 'ready' && !sees ? here : drumsAt(song.answer, beat)
    sing(all.filter((drum) => here.includes(drum)), at, loud)
    sing(all.filter((drum) => !here.includes(drum)), at, loud * 0.7)
    if (mode === 'party') band(count, at)
  }

  function sing(drums: Drum[], at: number, loud: number): void {
    for (const drum of drums) {
      hit(drum, at, loud)
      stage.drum(drum)
    }
  }

  function pass(count: number): void {
    const beat = count % BEATS
    if (mode === 'show' && (count === BEATS || !isPlaying)) return finish()
    if (!solo) stage.beat(beat)
    if (mode === 'party') return stage.spark(beat)
    if (mode !== 'show') return
    judged.add(beat)
    stage.rim.judge(state, judged, last)
    const isRight = song.dark[beat] === darkness(state)[beat]
    // The wrong beat still gets its bonk, and the next one is not played any more.
    if (stars === 3 && !isRight) isPlaying = false
    if (!isRight || !song.dark[beat]) return
    stage.rim.jump(beat)
    stage.spark(beat)
  }

  function finish(): void {
    if (isWon(song.dark, state)) return win()
    tries--
    if (!tries) return lose()
    mode = 'ready'
    showTools()
    const line = whyWrong()
    heard.add(line)
    talk(line)
  }

  /** With two stars, his second miss gets him a trick. */
  function whyWrong(): Line {
    const long = sees ? DRUM_LINES.wrong : stars === 2 && tries === 1 ? DRUM_LINES.dots : undefined
    return long && !heard.has(long) ? long : DRUM_OOPS[shows % DRUM_OOPS.length]
  }

  function win(): void {
    mode = 'party'
    stage.rim.blinkAt()
    done++
    keepRun(stop.id, stars, done)
    stage.rim.reveal(state)
    panel.showSongs(done, songs.length)
    // Twice around with the whole band.
    const seconds = BEATS * 2 * BEAT
    stage.celebrate(seconds)
    const cheer = DRUM_CHEERS[(done + stars) % DRUM_CHEERS.length]
    later(900, () => say(cheer))
    later(seconds * 1000, () => {
      if (done === songs.length) {
        panel.hideTools()
        return givePrize(panel.ui, stop, rules, 'The band is complete!', stars)
      }
      nextSong(newsFor(songs, done, stars))
    })
  }

  function nextSong(news: Told[]): void {
    song = deal(songs[done])
    tries = TRIES
    begin()
    if (helped()) talk(DRUM_LINES.help)
    else explain(news)
  }

  /** He sees and hears how it goes, and gets a new song. */
  function lose(): void {
    mode = 'answer'
    panel.showTries(0, TRIES)
    talk(DRUM_LINES.answer)
    later(1400, () => {
      state = song.answer
      stage.show(state)
      stage.rim.reveal(state)
      play('sparkle')
    })
    later(1400 + speakingTime(DRUM_LINES.answer.text), () => {
      losses[done]++
      // In a long run he also goes back one.
      if (stars > 1 && done) keepRun(stop.id, stars, --done)
      nextSong(rulesFor(stars))
    })
  }

  // ---------- What to say ----------

  /** Says one thing after the other, and what it is about blinks. It stops when he plays the song. */
  function explain([next, ...rest]: Told[]): void {
    const [now, seen] = [song, shows]
    if (!next) return stage.rim.blinkAt()
    const [line, part] = next
    talk(line)
    stage.rim.blinkAt(part)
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

  later(500, () => explain([...(sees ? [[imaginedLines(stop).puzzle] satisfies Told] : []), ...rulesFor(stars), ...newsFor(songs, done, stars)]))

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
