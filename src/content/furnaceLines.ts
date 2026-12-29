import type { Line } from '../narration/narrator'
import { ship } from './galaxyLines'

/** What the warp ship says while he squeezes a star. */
export const FURNACE_LINES = {
  steps: ship('furnace-steps', 'Only the outside one of each lane can move. Watch the hand! Take it off, and put it in another lane.'),
  squish: ship('furnace-squish', 'Now two of the same are on the outside! Drag one onto the other. Squish! They turn into something heavier!'),
  heat: ship('furnace-heat', 'See the flames? Every move costs one. But a squeeze makes heat, so you get it right back!'),
  cross: ship('furnace-cross', 'Look out for the red cross! If you put it there, you will get stuck.'),
  lumps: ship('furnace-lumps', 'The gray lumps are iron. Nobody can squeeze iron! They are only in the way.'),
  burps: ship('furnace-burps', 'There is one piece too many in this star! It can burp one out. Drag it all the way outside. Which one don’t you need?'),
  iron: ship('furnace-iron', 'Now we make iron! But iron gives no heat back, so keep one flame for the last squeeze!'),
  full: ship('furnace-full', 'That lane is full!'),
  empty: ship('furnace-empty', 'That needs a flame, and they are all gone! But a squeeze still works.'),
  cold: ship('furnace-cold', 'Ooh, so cold! No more flames, so the star falls in! Poof! Let’s light it again. I put in one more flame for you.'),
  another: ship('furnace-another', 'Poof again! This one is stubborn. Here is another star!'),
  layers: ship('furnace-layers', 'Here is a trick! Keep the heavy ones deep inside, and the light ones outside. Real stars do that, too!'),
  layersIron: ship('furnace-layers-iron', 'Here is a trick! Heavy ones go deep inside, and light ones go outside. And iron is the heaviest of all!'),
  hint: ship('furnace-hint', 'The yellow ring shows a good move!'),
  boom: ship('furnace-boom', 'Iron all the way! Now watch out, captain. Three, two, one... kaboom!'),
  next: ship('furnace-next', 'Everything in one piece! Look how bright it is! Come along, there is another star!'),
} satisfies Record<string, Line>

/** After the first star he ever finishes, only one of these. */
export const FURNACE_CHEERS = [
  ship('furnace-cheer-1', 'Squish, squash, done!'),
  ship('furnace-cheer-2', 'Ooh, that one is heavy! Hee hee!'),
  ship('furnace-cheer-3', 'Squeezed like a lemon!'),
  ship('furnace-cheer-4', 'Hot, hot, hot! Well done, captain!'),
  ship('furnace-cheer-5', 'Not one crumb left over!'),
  ship('furnace-cheer-6', 'I want one of those in my kitchen!'),
]

/** When a star gets cold again. */
export const FURNACE_OOPS = [
  ship('furnace-oops-1', 'Poof! All cold!'),
  ship('furnace-oops-2', 'So cold! Somebody get me a blanket!'),
  ship('furnace-oops-3', 'Oopsie! Out went the light!'),
  ship('furnace-oops-4', 'Flop! Like a cake in the oven!'),
]
