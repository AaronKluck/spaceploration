import { keepGames } from './kept'
import { freshProgress, parseProgress, type Progress } from './progress'
import { read, write } from './storage'

/** What this window last read or wrote. If something else is saved now, another window did that. */
let known: string | null = null

export const save: Progress = freshProgress()
load()

/** Reads what is saved. Returns false if there is nothing yet. */
export function load(): boolean {
  known = read('now')
  replace(parseProgress(known))
  return known !== null
}

export function store(): void {
  if (isBehind()) return catchUp()
  known = JSON.stringify(save)
  write('now', known)
}

export function remember<T>(list: T[], item: T): void {
  if (!list.includes(item)) list.push(item)
  store()
}

/** Another window has saved since this one did, so this one is old and must not save over that. */
const isBehind = (): boolean => ![known, null].includes(read('now'))

/** Opens the game again with what the other window saved. */
function catchUp(): void {
  keepBackup()
  location.reload()
}

/** The game can be open twice, as an app and in the browser. Whenever he comes back to a window, it catches up first. */
export function watchOtherWindows(): void {
  const check = () => {
    if (!document.hidden && isBehind()) catchUp()
  }
  addEventListener('focus', check)
  document.addEventListener('visibilitychange', check)
}

/** How much he has done, to tell which of two games came further. */
const amount = ({ visited, stops, earned, dug, found, stars }: Progress): number =>
  visited.length + stops.length + earned.length + dug.length + found.length + Object.values(stars).reduce((sum, won) => sum + won, 0)

const backup = (): Progress => parseProgress(read('backup'))

/** Copies his game, unless the copy came further. */
export function keepBackup(): void {
  if (amount(save) >= amount(backup())) write('backup', JSON.stringify(save))
}

/** The copy came further than his game, so something was lost or erased. */
export const canBringBack = (): boolean => amount(backup()) > amount(save)

/** Swaps his game and the copy, so nothing is lost if this was a mistake. */
export function bringBack(): void {
  const [old, now] = [backup(), JSON.stringify(save)]
  replace({ ...old, sound: save.sound })
  store()
  write('backup', now)
}

export function startOver(): void {
  keepBackup()
  replace({ ...freshProgress(), sound: save.sound })
  store()
}

/** Opens another game. The one he had is kept, and so is the copy if that came further. */
export function switchTo(game: Progress): void {
  const games = canBringBack() ? [save, backup()] : [save]
  keepGames(games.filter((old) => amount(old) > 0))
  replace({ ...game, sound: save.sound })
  store()
  write('backup', JSON.stringify(save))
}

/** Everything else holds on to `save`, so it has to stay the same object. */
function replace(progress: Progress): void {
  Object.assign(save, { shipAt: undefined }, progress)
}
