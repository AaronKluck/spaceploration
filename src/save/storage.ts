/** The browser keeps his progress on this device only. */
const KEY = 'spaceploration.v1'

const keyNow = (): string => KEY

/** Next to his progress is a copy of the furthest he has come. */
const keyOf = (which: 'now' | 'backup'): string => (which === 'now' ? keyNow() : `${keyNow()}.backup`)

export function read(which: 'now' | 'backup'): string | null {
  try {
    return localStorage.getItem(keyOf(which))
  } catch {
    return null
  }
}

export function write(which: 'now' | 'backup', text: string): void {
  try {
    localStorage.setItem(keyOf(which), text)
  } catch {
    // Private browsing or full storage: the game still works, it just forgets.
  }
}

/** Otherwise the browser may clear his progress when the device is full. Chrome decides without asking him. */
export function askToKeep(): void {
  navigator.storage?.persist?.().catch(() => false)
}
