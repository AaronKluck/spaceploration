import type { Line } from '../narration/narrator'

const heart = (id: string, text: string): Line => ({ id: `duck-sagittariusA-${id}`, text })
const ship = (id: string, text: string): Line => ({ id: `ship-duck-sagittariusA-${id}`, text, by: 'ship' })

/**
 * What is said while the duck falls. Heart only says what is known:
 * https://science.nasa.gov/universe/black-holes/new-nasa-black-hole-visualization-takes-viewers-beyond-the-brink/ (May 2024)
 * Why the feet are pulled harder, and that this is so near everything heavy:
 * https://science.nasa.gov/universe/black-holes/what-happens-when-something-gets-too-close-to-a-black-hole/
 */
export const DUCK_LINES = {
  invite: ship('invite', 'Wait, captain! I have one more surprise for you! Tap the big button!'),
  close: ship('close', 'Hold on tight, captain! We are flying really close to the black hole!'),
  duck: ship('meet', 'That is close enough! This is my bravest duck. It has a clock and a camera. Let it go!'),
  clocks: heart('clocks', 'Look at both clocks! Close to a black hole, time runs slower. So we see the duck get slower and slower, and redder and redder.'),
  still: heart('still', 'Now it almost stands still! From out here, we never see it fall in.'),
  dark: heart('dark', 'And it gets darker and darker, because less and less of its light gets out to us.'),
  where: ship('where', 'Oh no! Where is my duck?'),
  camera: heart('camera', 'Still falling! For the duck, everything goes on. Let’s look through its camera!'),
  math: heart('math', 'No picture can ever get out of a black hole. But scientists worked out with math what the duck would see.'),
  arcs: heart('arcs', 'The black hole bends the light of all the stars around it. So they turn into long, bright arcs!'),
  edge: ship('edge', 'Here comes the edge! Three, two, one...'),
  inside: heart('inside', 'That was the edge! There was no bump at all. But now the duck can never come back.'),
  back: heart('back', 'Look back! You can still see the stars outside.'),
  stop: ship('stop', 'Stop the clock! Something strange is about to happen!'),
  closer: heart('closer', 'The closer you get to something big, the harder it pulls on you.'),
  earth: heart('earth', 'Your feet are closer to Earth than your head. So Earth pulls them a tiny bit harder! But it is so tiny that you never feel it.'),
  steep: heart('steep', 'But near the middle of a black hole, gravity gets stronger super fast. From head to feet, it is a giant difference!'),
  noodle: heart('noodle', 'So its feet get pulled much harder than its head! And the duck gets longer, and longer, and longer!'),
  spaghetti: ship('spaghetti', 'Duck spaghetti!'),
  middle: heart('middle', 'And what is in the middle? Nobody knows yet. Maybe you will find out one day!'),
  box: ship('box', 'Don’t worry about the duck, captain. I have a whole box of them!'),
  home: ship('home', 'Do you want to fly home now? Tap the big yellow button!'),
} satisfies Record<string, Line>
