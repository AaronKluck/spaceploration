import packs from 'virtual:voice-packs'

/**
 * Plays the recordings on a private web page. There are too many of them to put up one by one, so they are packed into
 * bigger files: `packs` says which file each one is in, and where it begins and ends.
 */

const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='
const loaded = new Map<string, Promise<ArrayBuffer>>()
/** Phones only let a sound start by itself if the same player has been started by a tap before. So there is only one. */
const player = new Audio()

function wake(): void {
  player.src = SILENCE
  player.play().then(
    () => ['click', 'touchend'].forEach((kind) => removeEventListener(kind, wake, true)),
    () => undefined,
  )
}
for (const kind of ['click', 'touchend']) addEventListener(kind, wake, true)

function load(file: string): Promise<ArrayBuffer> {
  if (!loaded.has(file)) {
    const got = fetch(new URL(`voices/${file}`, document.baseURI)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`No ${file}`))))
    got.catch(() => loaded.delete(file))
    loaded.set(file, got)
  }
  return loaded.get(file)!
}

export const voices = new Map(Object.keys(packs).map((id) => [id, id]))

/** Stands in for the browser's own `Audio`, for the two things that the narrator does with it. */
export class PackedVoice {
  private stopped = false
  constructor(private readonly id: string) {}

  async play(): Promise<void> {
    const [file, from, to] = packs[this.id]
    const data = await load(file)
    if (this.stopped) return
    URL.revokeObjectURL(player.src)
    player.src = URL.createObjectURL(new Blob([data.slice(from, to)], { type: 'audio/mpeg' }))
    await player.play()
  }

  pause(): void {
    this.stopped = true
    player.pause()
  }
}
