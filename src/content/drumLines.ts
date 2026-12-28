import type { Line } from '../narration/narrator'

const ship = (id: string, text: string): Line => ({ id: `ship-drums-${id}`, text, by: 'ship' })

/** The planet drums, at TRAPPIST-1. */
export const DRUM_LINES = {
  intro: ship('intro', 'Hear that? Every time a planet flies in front of the star, the star gets darker. Every planet plays its own beat!'),
  circles: ship('circles', 'See the circles around the edge? Every circle needs a planet!'),
  none: ship('none', 'And where there is no circle, no planet goes there!'),
  steps: ship('steps', 'Pull a planet onto the wheel. Turn it, until all its dots line up with circles. Then press Play!'),
  hear: ship('hear', 'Every planet has its own drum. Tap a planet to hear it, and then listen for it in the song!'),
  twice: ship('twice', 'Look, two circles together! That means two planets go there, on the very same beat.'),
  extra: ship('extra', 'One of these planets is not playing in this song. Tap them, listen, and find out which one!'),
  full: ship('full', 'The wheel is full! Take a planet off first.'),
  wrong: ship('wrong', 'Bonk! Every circle needs a planet, and no circle means no planet. Turn one, and play it again!'),
  answer: ship('answer', 'Oopsie! Listen, this is how it goes!'),
  help: ship('help', 'Here is a new song, and I put one planet on for you!'),
} satisfies Record<string, Line>

export const DRUM_CHEERS = [
  ship('cheer-1', 'Boom chicka boom! What a band!'),
  ship('cheer-2', 'Ha! My engines are dancing!'),
  ship('cheer-3', 'That is it, captain! Shake your boots!'),
  ship('cheer-4', 'Woo hoo! Turn it up!'),
  ship('cheer-5', 'Every single beat! Hee hee!'),
  ship('cheer-6', 'Encore! Encore!'),
]

export const DRUM_OOPS = [
  ship('oops-1', 'Bonk! That one tickled my ears!'),
  ship('oops-2', 'Oopsie! Look for the red spots!'),
  ship('oops-3', 'Almost! Try another spot!'),
]
