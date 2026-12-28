import type { Line } from '../narration/narrator'

const ship = (id: string, text: string): Line => ({ id: `ship-lighthouse-${id}`, text, by: 'ship' })

/** What the warp ship says on the deck around the pulsar. */
export const LIGHTHOUSE_LINES = {
  intro: ship('intro', 'See the bright beam? It turns one step every time we move. Get to the green door, and don’t let the beam catch you!'),
  steps: ship('steps', 'Tap a white ring to go there. It is always dark behind a wall, so hide there!'),
  wait: ship('wait', 'You can stay where you are, too! Press Wait, and let the beam go by.'),
  cross: ship('cross', 'See the red cross? The beam would catch us there.'),
  caught: ship('caught', 'Whoosh! The beam blew us away! Back to the start.'),
  watch: ship('watch', 'That was a tricky one. Watch, this was a way! Then I have a new deck for you.'),
  two: ship('two', 'Uh-oh, now there are two beams! So one comes around twice as often. Look where they go next!'),
  push: ship('push', 'Ooh, the green wall is on wheels! Tap the arrow, and we push it. Then the shade moves, too!'),
  hint: ship('hint', 'I will help you a bit. The yellow ring shows a good step!'),
  again: ship('again', 'All right, back to the start!'),
} satisfies Record<string, Line>

/** One of these after every deck. */
export const LIGHTHOUSE_CHEERS = [
  ship('cheer-1', 'Peekaboo, beam! Missed us!'),
  ship('cheer-2', 'In the door! Quick as a shadow!'),
  ship('cheer-3', 'Hee hee! It looked everywhere, and we were behind the wall!'),
  ship('cheer-4', 'You waited for just the right moment, captain!'),
]

export const LIGHTHOUSE_OOPS = [
  ship('oops-1', 'Whoosh! There we go again!'),
  ship('oops-2', 'Wheee! Too bright! Back we go.'),
  ship('oops-3', 'Oopsie! It saw us!'),
]
