/** Random numbers that are the same every time, so a test never fails by bad luck. */
export function dice(seed: number): () => number {
  let n = seed
  return () => {
    n = (n * 1664525 + 1013904223) % 4294967296
    return n / 4294967296
  }
}
