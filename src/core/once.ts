const kept = new Map<string, unknown>()

/** Makes something the first time it is asked for, and reuses it after that. */
export function once<T>(name: string, make: () => T): T {
  if (!kept.has(name)) kept.set(name, make())
  return kept.get(name) as T
}

export const isMade = (name: string): boolean => kept.has(name)
