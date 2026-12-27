/** How much of a chain reaction he sees before he throws. The more stars, the more of it he has to work out himself. */

/** Steps that the dotted lines show from the start, for one, two and three stars. One star shows the whole chain. */
const STEPS = [Infinity, 3, 2]
/** Every board he loses adds a step, up to this many. */
const MOST_MORE = 2

/** `lost` counts the boards he lost since the last one he won. */
export const stepsShown = (stars: number, lost: number): number => STEPS[stars - 1] + Math.min(MOST_MORE, lost)

/** A ring shows where to start, once the dotted lines cannot help any more. */
export const showsStart = (stars: number, lost: number): boolean => lost > (stars === 1 ? 0 : MOST_MORE)
