export type TruthLevel = 'known' | 'think' | 'madeUp'

export const TRUTH: Record<TruthLevel, { label: string; icon: string; spoken: string }> = {
  known: { label: 'We know', icon: '✓', spoken: '' },
  think: { label: 'Scientists think', icon: '?', spoken: 'Scientists think...' },
  madeUp: { label: 'Made up', icon: '★', spoken: 'This one is made up!' },
}
