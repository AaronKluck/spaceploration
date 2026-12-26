import type { Fact } from './place'

/** What he finds behind the door that only opens with every piece of the star map. A bonus: nothing else may depend on it. */
export const ROOM_FACTS = {
  // The first dinosaurs lived when all the land was one piece: https://pubs.usgs.gov/gip/dinosaurs/where.html
  earth: {
    id: 'room-earth',
    title: 'One giant land',
    level: 'known',
    text: 'This part is true! When the first dinosaurs lived, all the land on Earth was one giant piece. Then it broke apart, very, very slowly.',
    source: 'https://www.usgs.gov/faqs/what-was-pangea-0',
  },
  dinosaurs: {
    id: 'room-dinosaurs',
    title: 'Little dinosaurs',
    level: 'madeUp',
    text: 'Look, somebody made little dinosaurs! In our story, they flew all the way to Earth, long before there were any people. And they liked dinosaurs too!',
  },
} satisfies Record<string, Pick<Fact, 'id' | 'title' | 'level' | 'text' | 'source'>>
