import { PUZZLE_TOUR_LINES } from '../content/lines'

/** What he hears, and how many seconds it takes with a little rest after it. */
export const TOUR = [['look', 6.6], ['two', 4.7], ['three', 5.3], ['far', 6.5]] as const satisfies [keyof typeof PUZZLE_TOUR_LINES, number][]
