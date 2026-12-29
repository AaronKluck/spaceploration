import type { Line } from '../narration/narrator'

const ship = (id: string, text: string): Line => ({ id: `ship-drums-${id}`, text, by: 'ship' })

/** The planet drums, at TRAPPIST-1. */
export const DRUM_LINES = {
  circles: ship('circles', 'See the circles around the edge? Every circle needs a planet!'),
  none: ship('none', 'And where there is no circle, no planet goes there!'),
  steps: ship('steps', 'Pull a planet onto the wheel. Turn it, until all its dots line up with circles. Then press Play!'),
  hear: ship('hear', 'Every planet has its own drum. Tap a planet to hear it, and then listen for it in the song!'),
  twice: ship('twice', 'Look, two circles together! That means two planets go there, on the very same beat.'),
  extra: ship('extra', 'One of these planets is not playing in this song. Tap them, listen, and find out which one!'),
  blind: ship('blind', 'Now you only hear the star, and I won’t tell you what fits. Count the circles first, and then press Play!'),
  flares: ship('flares', 'Whoosh, a flare! It hides a beat, so nobody can see how dark it gets there. Any planet could go there. Or none!'),
  stops: ship('stops', 'Now it gets tricky, captain. The band stops at the very first wrong beat!'),
  spot: ship('spot', 'Careful! One circle is a trick. It is only a dark spot on the star. So one circle stays empty!'),
  full: ship('full', 'The wheel is full! Take a planet off first.'),
  wrong: ship('wrong', 'Bonk! Every circle needs a planet, and no circle means no planet. Turn one, and play it again!'),
  dots: ship('dots', 'Here is a trick! Start with the planet that has the most dots. It fits in the fewest places!'),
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
