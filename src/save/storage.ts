/** The browser keeps his progress on this device only. */
const KEY = 'spaceploration.v1'

const keyNow = (): string => KEY

/** His game, a copy of the furthest he has come, and the games from before he skipped ahead. */
type Slot = 'now' | 'backup' | 'kept'

const keyOf = (slot: Slot): string => (slot === 'now' ? keyNow() : `${keyNow()}.${slot}`)

export function read(slot: Slot): string | null {
  try {
    return localStorage.getItem(keyOf(slot))
  } catch {
    return null
  }
}

export function write(slot: Slot, text: string): void {
  try {
    localStorage.setItem(keyOf(slot), text)
  } catch {
    // Private browsing or full storage: the game still works, it just forgets.
  }
}

/** Otherwise the browser may clear his progress when the device is full. Chrome decides without asking him. */
export function askToKeep(): void {
  navigator.storage?.persist?.().catch(() => false)
}
