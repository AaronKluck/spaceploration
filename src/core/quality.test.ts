import { beforeEach, expect, test, vi } from 'vitest'

async function load(search = '', userAgent = 'Mac') {
  vi.resetModules()
  vi.stubGlobal('location', { search })
  vi.stubGlobal('navigator', { userAgent })
  return import('./quality')
}
const FAST = 1 / 60
const SLOW = 1 / 25

beforeEach(() => vi.unstubAllGlobals())

test('a fast device keeps full detail', async () => {
  const { quality, tooSlow } = await load()
  for (let i = 0; i < 1000; i++) expect(tooSlow(FAST)).toBe(false)
  expect(quality.light).toBe(false)
})

test('a slow device switches to light, and says so only once', async () => {
  const { quality, tooSlow } = await load()
  const said = Array.from({ length: 500 }, () => tooSlow(SLOW)).filter(Boolean)
  expect(said).toHaveLength(1)
  expect(quality.light).toBe(true)
})

test('pauses while things load do not count as slow', async () => {
  const { quality, tooSlow } = await load()
  for (let i = 0; i < 1000; i++) tooSlow(i % 10 ? FAST : 0.4)
  expect(quality.light).toBe(false)
})

test('Android starts light, and the address can choose', async () => {
  expect((await load('', 'Linux; Android 11; KFTRWI')).quality.light).toBe(true)
  expect((await load('?full', 'Linux; Android 11; KFTRWI')).quality.light).toBe(false)
  const { quality, tooSlow } = await load('?full')
  for (let i = 0; i < 500; i++) tooSlow(SLOW)
  expect(quality.light).toBe(false)
})
