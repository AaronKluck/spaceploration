export type TruthLevel = 'known' | 'think' | 'madeUp'

export const TRUTH: Record<TruthLevel, { label: string; icon: string }> = {
  known: { label: 'We know', icon: '✓' },
  think: { label: 'Scientists think', icon: '?' },
  madeUp: { label: 'Made up', icon: '★' },
}
