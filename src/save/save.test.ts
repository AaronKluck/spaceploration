import { beforeEach, expect, it, vi } from 'vitest'
import { freshProgress, type Progress } from './progress'

const KEY = 'spaceploration.v1'
const stored = new Map<string, string>()
const reload = vi.fn()

beforeEach(() => {
  stored.clear()
  reload.mockClear()
  vi.stubGlobal('localStorage', { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, text: string) => stored.set(key, text) })
  vi.stubGlobal('location', { reload })
})

/** Each window loads the game for itself. */
async function openWindow() {
  vi.resetModules()
  return import('./save')
}

const put = (progress: Partial<Progress>) => stored.set(KEY, JSON.stringify({ ...freshProgress(), ...progress }))
const saved = (): Progress => JSON.parse(stored.get(KEY)!)

it('never saves an old window over a newer one', async () => {
  put({ visited: ['moon'] })
  const old = await openWindow()
  const newer = await openWindow()
  newer.remember(newer.save.visited, 'mars')
  old.remember(old.save.found, 'a fact')
  expect(saved().visited).toEqual(['moon', 'mars'])
  expect(reload).toHaveBeenCalledOnce()
})

it('keeps saving in one window, also after the browser cleared everything', async () => {
  const { remember, save } = await openWindow()
  remember(save.visited, 'moon')
  stored.clear()
  remember(save.visited, 'mars')
  expect(saved().visited).toEqual(['moon', 'mars'])
  expect(reload).not.toHaveBeenCalled()
})

it('can bring back a game that was erased', async () => {
  put({ visited: ['moon', 'mars'], stars: { mars: 2 }, shipAt: 'crab' })
  const game = await openWindow()
  expect(game.canBringBack()).toBe(false)
  game.startOver()
  expect(saved()).toEqual(freshProgress())
  expect(game.canBringBack()).toBe(true)
  game.bringBack()
  expect(saved()).toMatchObject({ visited: ['moon', 'mars'], stars: { mars: 2 }, shipAt: 'crab' })
  expect(game.canBringBack()).toBe(false)
})

it('does not lose the big game by starting over twice', async () => {
  put({ visited: ['moon', 'mars'] })
  const game = await openWindow()
  game.startOver()
  game.remember(game.save.visited, 'moon')
  game.startOver()
  game.bringBack()
  expect(saved().visited).toEqual(['moon', 'mars'])
})

it('keeps a copy from the start, in case something else erases his game', async () => {
  put({ visited: ['moon', 'mars'] })
  const before = await openWindow()
  before.keepBackup()
  put({})
  const after = await openWindow()
  after.keepBackup()
  expect(after.canBringBack()).toBe(true)
})
