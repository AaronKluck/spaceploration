# Spaceploration: design

A browser-based 3D space game for a curious 6-year-old who loves Lego, Minecraft, explosions and space facts.

Status: every world from Mercury to Pluto has a place to visit, and so do the Moon, Vesta, Ceres and fifteen moons of other planets, all in the final look. Past Pluto are the made-up ruins, where the solar system ends. Next: watch him play, then decide what to build.

## Principles

1. **Fun first, then true.** Every fact is attached to something he did or can see.
2. **Playable without reading.** Everything important is spoken. Text is short and large.
3. **No dead ends.** Failure is funny, explained in one sentence, and retried in one tap. Mini-games get easier after misses.
4. **Real and invented are never mixed up.** Every statement carries a truth level.
5. **Small and polished beats big and rough.** We finish one stage before starting the next.

## The loop

Build a rocket → fly somewhere → do something fun there → earn new rocket tech → reach farther places.

A session should feel complete in 10 to 15 minutes.

## Progression

| Stage | Places | Earns | What it rests on |
|---|---|---|---|
| 1 | Earth, Moon | Ice into fuel | Real: there is ice near the Moon's poles, and water can be split into hydrogen and oxygen |
| 2, outward | Mars | Methane fuel | Real chemistry: Mars has carbon dioxide air and water ice |
| 2, toward the Sun | Venus, then Mercury | Sun shield, then giant solar wings | Real: Messenger flew to Mercury behind a cloth sunshade, and Juno runs on huge solar panels at Jupiter |
| 3 | Asteroid belt (Vesta, Ceres) | Ion engine, then a fuel stop on Ceres | Real: NASA's Dawn used one to visit both. Making fuel from the ice on Ceres is only a plan on paper |
| 4 | Jupiter, Saturn, their big moons | Gravity slingshot, nuclear power | Real: Voyager and Cassini used both. The nuclear part makes electricity, not thrust |
| 5 | Uranus, Neptune, Pluto | Giant light sail, fusion engine | Scientists are working on it: small solar sails have flown; fusion engines have not |
| 6 | Alien ruins on an icy world in the Kuiper Belt | Warp drive | Made up. The Kuiper Belt is real |
| 7 | Nearby stars with known planets. Alpha Centauri, TRAPPIST-1, 55 Cancri, Kepler-16, Betelgeuse, the Crab pulsar and Sagittarius A* are built | A jar of starlight at each one, for now | Real stars and planets, imagined scenery |
| 8 | Black holes, pulsars, nebulae | The weird stuff | Real objects, made-up visit |

The ruins stay out past Pluto on purpose. They mark the point where the story turns from science to science fiction.

### The ruins

The last place in the solar system, and the only one that is made up (`madeUp` in `src/content/ruins.ts`). It is a small icy world in the real Kuiper Belt.

- **No aliens.** Somebody was there once, and that is all he finds out. He never meets, sees or hears them, and nothing shows what they looked like.
- **Only one thing is left: the giant gate.** It stands on the globe, and in the puzzle. The first version also had a giant curl, a frozen garden, staircases, lamps and a table, and that was too much. More things only make the gate less special.
- **No photo mission**, the only place without one, because there is nothing else to find. There are three spots to tap: the gate, and two true things about the Kuiper Belt.
- **Never mixed up with real things:** Heart says once, when he arrives, that we made it up, and one pink "Made up" badge stays above the name. Nothing else there repeats it. The two true spots have the green badge and a source.
- **The prize** is the warp drive, for folding space until the giant gate wakes up (see the mini-games). The gate opens for a few seconds, and he sees stars that nobody knows. Then it closes again. That hints at other stars, and the warp drive takes him to them. Heart says that scientists only have an idea like it [on paper](https://ntrs.nasa.gov/citations/20110015936). From then on the gate glows, on the map too.
- **The secret room** (`src/places/secretRoom.ts`, from a button on the ruins' own screen) is only for fun, and nothing else depends on it. Its round door is as big as the star map, because the star map is the key: with all 15 pieces it rolls away. With fewer, he sees which ones are missing. Inside is an old model of Earth with [all the land in one piece](https://www.usgs.gov/faqs/what-was-pangea-0), as it was [when the first dinosaurs lived](https://pubs.usgs.gov/gip/dinosaurs/where.html), and little dinosaurs around it. The land has the green badge, and Heart says that this part is true. About the dinosaur toys Heart only wonders whether somebody came to Earth before there were people.
- **On the maps:** it is "???" until he has been there, and only shows up once his dish has heard it (`secret` in the place file). It is never on the real map.

With the warp drive, the map gets a “To the stars!” button. It bounces, and Heart points to it, until he has been to another star. From then on, the warp ship tells the made-up things. Everything past them is in [GALAXY.md](GALAXY.md), with how to add a stop.

### The alien star map

This is the reason to visit every moon. Each of the 15 moons of Jupiter, Saturn, Uranus and Neptune hides one strange metal piece, which he finds when he wins the puzzle there (`src/travel/pieces.ts`). They are the only made-up things before the ruins, so Heart says it with the first piece, and never again.

- **The prize:** first he sees the true story of what he dug up, and then "Wait, what's that?" shows the piece. Europa, Ganymede and Triton also give a tool that he can use. On the other moons the piece is the only prize, so `rewardName` is left out. `reward` still says that he won, so moons he finished before there were pieces count too.
- **The map** (`src/travel/starMap.ts`, from a button on the easy map): the pieces from one planet lie on one line. An empty spot tells him which moon to visit. With any 12 pieces he can see where the four lines meet, and he taps that spot. All 15 open the secret room in the ruins, and then the star map says so.
- **Real:** both Voyagers carry [a map with lines to 14 spinning stars](https://science.nasa.gov/mission/voyager/frequently-asked-questions/) that shows where our Sun is.
- **The signal:** once he has found the spot and has Pluto's giant dish, it hears a beep, and "???" appears past Pluto on the easy map, and he can fly there. It is in the [Kuiper Belt](https://science.nasa.gov/solar-system/kuiper-belt/facts/), which his rocket can reach. The Oort cloud is much too far: Voyager 1 needs about 300 more years to get there. It is not on the real map, because it is made up.

The way splits in two after the Moon, and he can switch between the halves whenever he likes. The map names every place he can go next. Both halves are needed for Jupiter:

- Moon → Mars → Vesta → Ceres (ends with the fuel stop)
- Moon → Venus → Mercury (ends with the giant solar wings)

After Jupiter the way is one line again. Jupiter's gravity slingshot opens Saturn, and Saturn earns the nuclear battery, which opens Uranus. The light sail from Uranus opens Neptune, and the fusion engine from Neptune opens Pluto.

`requires` in a place file lists everything he must have earned. `sun` says whether it is `hot` there (a rocket needs the Sun shield) `dim` (an ion engine needs the solar wings), or `dark` (even those are not enough, so it needs the nuclear battery). A place marked `sideTrip` is never on the way to anywhere.

Venus is hidden under clouds, so he has to switch on radar before he can find anything (`veiled` in `src/world/worlds.ts`, which Titan has too). A small robot rides the wind there in a balloon, because no person could survive (`explorer: 'robot'` in the place file). It earns the Sun shield, and its balloon floats around Venus on the map afterwards.

Mercury earns the solar wings, and a small Messenger robot stands beside it on the map afterwards. Once he has the Sun shield, tapping the Sun tells a story about the Parker probe.

Saturn has no ground. Its rings are the star of the show: they throw a shadow on the planet, and the planet throws one on them. It has five moons to visit. Two are the main ones: Titan (orange haze, radar, seas of methane) and Enceladus (ice that sprays out at the south pole, and Saturn in the sky with its rings seen from the side). After Titan's puzzle, the Dragonfly robot stands on Titan on the map. The story on Enceladus is about a spray catcher, which is only an idea so far, and the game says so.

The other three are there because each one has something no other world has:

| Moon | What is special | What he does | The story of what he dug up |
|---|---|---|---|
| Mimas | One crater so big that the crash almost broke the moon, and Saturn filling the sky | Digs for ice | Wobble watcher: the wobble is how scientists found signs of a hidden ocean |
| Iapetus | One half dark and one half bright, a wall of mountains around its middle, and a good view of the rings | Plans a rover's way to white ice that small crashes dug up from under the dark dust | Ring camera |
| Hyperion | Looks like a sponge, is shaped like a potato, and tumbles, so the whole sky turns while he lands (`tumbles` in the place file, sped up, and Heart says so) | Digs for ice, with boom boxes | Zap catcher: static electricity from Hyperion really hit the Cassini robot |

Hyperion tumbles, so its real maps start anywhere, and its features are not at real coordinates here.

Uranus lies on its side, and so do its rings and the way its moons go around. Its five big moons (Miranda, Ariel, Umbriel, Titania and Oberon) stay hidden on the map until he opens Uranus. All five are side trips with their own dig, story and photo clues. Only Voyager 2 ever flew past, in 1986, and it saw just their southern halves. So the other half of each moon is an empty map grid, and Heart says why. It earns the giant light sail. Small ones have really flown, and a giant one is only an idea, so the game says that. Sunlight is weak out there, so the sail opens close to the Sun and does its work early.

Neptune has no ground. It is pale blue, only a bit bluer than Uranus, because the deep blue in old pictures was added to show the clouds better. Its dark storm and white clouds are the ones Voyager 2 saw in 1989. It earns the fusion engine.

Triton is its only moon to visit, and it is a side trip: melon-skin ground, a pink ice cap, and dark plumes that bend in the thin wind (`plumes` in `src/world/worlds.ts`). Voyager 2 saw only about 40% of it, and the game says so. Its prize is the **super-cold camera**, which helps in every photo mission: after a wrong picture, a blue arrow shows the way for a few seconds. It also makes the telescope's ring bigger in Neptune's puzzle.

Pluto is the last real stop. It needs Neptune's fusion engine, and the trip swings around Jupiter, as New Horizons really did. Pluto has five moons, but none of them is a place of its own: they are around it on the map, behind it on its own screen, and all of them are in its puzzle. It earns a giant space dish, which is not a rocket part. It stands on Earth on the easy map, and on the real map he can hear the three robots past Pluto with it. It also hears the ruins.

## Rocket builder

Parts snap onto a vertical stack, with side slots for boosters and fins. No free placement, no rotation controls.

**Parts:** nose or capsule, fuel tank, oxidizer tank, engine, side booster, fins, stage separator. Later stages add the earned tech.

**What decides the flight:**

| Check | If it fails |
|---|---|
| Has fuel *and* oxidizer | Sad little puff. "Fire needs oxygen. Add a blue tank!" |
| Pushes harder than it weighs | Shakes, never leaves the pad. "Too heavy! Add an engine." |
| Balanced left and right | Corkscrews into the sea. "One side pushed harder." |
| Has fins or steering | Tips over |
| An ion engine is not lifting off by itself | Glows softly and goes nowhere. "Put a big engine under it!" |
| Has a Sun shield, if it goes close to the Sun | The Sun swings in and the rocket steams. "Ouch, hot, hot, hot!" |
| An ion engine far from the Sun has giant solar wings | It blinks and fades. "The ion engine fell asleep!" The wings fold up where boosters go, so he must choose |
| An ion engine where it is dark has a nuclear battery | It falls asleep even with the wings |
| Enough range for the destination | Falls short and drifts home. "Almost! Drop empty tanks on the way up." |

Underneath, range uses the real rocket equation with friendly numbers, so staging really helps and heavier rockets really struggle. He only sees a "how far can it go" bar with planets marked on it.

**Each place is a building puzzle** with its own small tray of pieces, in `src/content/trays.ts`. Several rockets can get there, but the neatest one uses the idea that the place teaches:

| Place | The idea |
|---|---|
| Moon | Every fuel tank needs an oxygen tank, and too many tanks is too heavy |
| Mars | Drop the empty tanks and light a new engine |
| Vesta | Save the best fuel for the top (as the real Saturn V did) |
| Ceres | Let a normal engine lift the ion engine to space |
| Venus | Pick the best fuel, and leave the rest behind |
| Mercury | Wear the Sun shield, and save the best fuel for a brake at the end |
| Jupiter | Give the ion engine giant solar wings where the Sun is dim, and lift it with the best fuel |
| Saturn | One ion engine runs out of gas on the way, so take two, with a splitter between them |
| Uranus | It is too dark for solar wings, so take the nuclear battery, and use both ion engines |
| Neptune | The light sail goes last, because it flies farther when the rocket is light |
| Pluto | The fusion engine makes its own power, so the battery and the ion engine can stay home |
| Ruins | Everything at once: the best fuel, two fusion engines one after the other, and the light sail last. Of all the rockets in the tray, only three get there |

- Every tray has one oxygen tank for each fuel tank. An odd one out looks like a mistake.
- **A lighter rocket wins more stars.** Every piece counts by its real weight in the flight rules, so a booster costs a lot and a splitter hardly anything. He never sees numbers. While he builds, a star empties when the rocket gets too heavy for it, and fills again when he takes something off. The right idea with a pair of boosters it didn't need still wins two. After a heavy win, Heart names what was too heavy: the boosters, all those tanks, or a piece he did not need.
- A crash blows a star out for this try, and so does "Show me". The last one always stays lit.
- "Help me" says the idea, for free. Then it turns into "Show me", which points out one step at a time and always leads to a rocket that works.
- The distance meter shows what each piece does while he builds, so he can try things before he launches. It counts the cabin from the start (`withCabin`), because that goes on top and so comes last. Without one he still cannot launch: Heart asks “Where do I sit?”, and the cabin bounces. The meter's top is a bit past the place he is flying to.
- Each place keeps its own rocket, ready on the pad when he comes back.
- `puzzle.test.ts` plays every tray with pretend players: tapping at random has to fail nearly always, watching only the distance meter must never win three stars, and following the hints has to work every time.

The ion engine is a deliberate puzzle: it cannot lift off from Earth, but it goes very far once in space. The answer is to put it on top of a chemical stage, above a splitter.

- It is one piece with its own xenon gas inside, so it needs no tanks. The real one on NASA's [Dawn](https://science.nasa.gov/mission/dawn/technology/ion-propulsion/) carried its own xenon too, pushed about as hard as a sheet of paper weighs, and ran on sunlight. In space, the solar wings open.
- On the pad it glows and nothing moves. A bird lands on the nose.
- It only works after a normal engine has burned. Boosters alone burn out too low.
- Without a splitter under it, it is only extra weight.

The nuclear battery makes electricity, not push. It keeps an ion engine running without any sunlight, it is lighter than the wings, and it leaves room for boosters. The real ones, as on [Cassini](https://science.nasa.gov/mission/cassini/radioisotope-thermoelectric-generator), turn the heat of plutonium into electricity.

**The fusion engine** (from Neptune) is the ion engine's big brother: it only works in space, on top of a splitter, but goes much farther, and needs no sunlight at all. It carries its own gas. Nobody has built a real one yet, and the game says so when he earns it and when it lights up. It is meant for Pluto and beyond.

Failed launches never destroy a design. He gets it back immediately.

## Exploring

- **He only has to fly to a world once.** After that, tapping it goes right there, and the game never asks. To fly again, he taps the little rocket button and says yes. It is below the back button: on the world itself, or for planets with moons and the asteroid belt, on the close-up map (`src/places/rocketButton.ts`).
- Tap a destination. The camera follows the rocket there in 5 to 10 seconds, skippable.
- At the planet: drag to spin, tap glowing hotspots. Three to five per place, chosen for wow.
- Each place has one activity that earns something.
- A planet with no ground, such as Jupiter, has everything except digging. Its buttons lead to its puzzle and its moons.
- Moons skip the hangar: he hops over from their planet. One moon is on the main path (Europa), and the others are side trips.
- A visit adds a card to his collection. For real places, the card shows an actual photo.

### Real photos

Every fact in a photo mission has a real picture, and so do other facts where one fits, such as the first people on the Moon. It pops up with its card as if his own picture just developed. It shows again whenever he opens that fact, and a tap fills the screen with it. The first time, a voice says that it is a real photo.

- A photo belongs to a fact: `photo` in `src/content/<world>.ts`, and the file `src/photos/<id of the fact>.webp`. It is four wide and three high, under 80 KB, and at most 960 pixels wide. All of them together should stay under about 10 MB, so still only add a photo that shows something. Each one only loads when it is shown.
- Only official pictures (NASA, ESA with Hubble and Webb, USGS, JAXA), and never an artist's drawing. From ESO, only [potw1726a](https://www.eso.org/public/images/potw1726a/), [eso2003c](https://www.eso.org/public/images/eso2003c/) and [eso2611b](https://www.eso.org/public/images/eso2611b/) for Betelgeuse, and [eso2208-eht-mwa](https://www.eso.org/public/images/eso2208-eht-mwa/), the picture of the black hole Sagittarius A*: ask the user before taking any other. Open and look at each one: it must clearly show what the fact talks about.
- `real` says what it is, and the label comes from it: a photo, many photos joined, radar, radio, heat, or a 3D view made from real pictures. Only the first two are called photos. `note` says in a few words what else our eyes would not see, such as stronger colors, or what to look at.
- `credit` is shown small under the photo. `page` is the official page, for parents. A picture that is not from NASA also needs `terms`, and then the credit also says that we changed the picture to fit. ESO's [terms](https://www.eso.org/public/outreach/copyright/) ask for that, and for its credit line word for word.
- Made-up things never have a photo, and a test checks that. Neither does anything imagined at another star: see `GALAXY.md`.
- Some facts cannot be photographed, such as a hidden ocean. If a photo mission fact has no good picture, leave `photo` out and add the fact to `MISSING` in `src/places/photos.test.ts`, with the reason.
- A world's photos load when he gets there, not when the game starts.

### Mini-games

A few reusable types, dressed differently per place. Not every world has the same ones: each world gets the puzzle that fits something true about it, and any other world may use it later.

**One puzzle per place earns its prize.** It is `puzzle` in the place file, and its `kind` picks the game. A new kind needs its rules in `src/content/place.ts`, its button words in `src/content/puzzleWords.ts`, its screen in `src/minigames/puzzles.ts`, and `givePrize` from `src/minigames/prize.ts` at the end. Its button is there as soon as he arrives.

**More stars, harder puzzles.** Winning a puzzle once gives one star and the prize, and that is all he needs to go on. He can come back and win a second and a third star, each in a harder version with something new in it. The rest of the game never asks for them.

- A puzzle has stars if its rules have `levels` with more than one entry: one for every star. The rover route on Mars, the balloon ride, the mirrors, the slingshot, the ring crash, the diamond wheel, the detective puzzle, the flyby, folding space, the flare shelter, the planet drums, the floor is lava, the two shadows, the star furnace, the lighthouse and the echo helpers have them.
- He can play for any star he has, and for the next one. The button at the place shows his stars, and then he picks how tricky it should be. The prize panel offers one star more than he just played for, even if he has won that one before (`starsAfter`).
- **Two stars take five levels, and three stars take seven**, in every puzzle with stars (`LEVELS_FOR`). One star stays short, so the way to the next world is never long. The levels build up: the new thing alone first, then with more around it.
- A harder version should ask for more thinking, not faster fingers, and still help after a loss.
- In a long run, losing costs the level he is on, or one level more at most. It never sends him back to the start.
- If he leaves in the middle of a run for two or three stars, he goes on with the level he was on when he comes back (`runAt` and `keepRun`).
- The save keeps his best for each place. A prize from before there were stars counts as one star. See `src/minigames/puzzleStars.ts`.

**The planet supplies, the minigame plays.** Each place has one file in `src/content/` with its ground, sky, air, gravity, soil layers, buried treasure and facts. Minigames read that file and never ask which planet they are on. So a new planet works in every minigame right away, and a better minigame improves every planet.

**Same game, new spice.** The basic moves stay the same everywhere, so he never has to relearn them. Farther places add one twist each, to make it more of a game: something new to dig for, a harder layer, something to avoid. Twists belong to the minigame, and a place picks which ones it uses.

In every dig, lights on some blocks count the treasure touching them, and each tap uses battery. The game only deals boards that the lights solve without guessing. **There is a dig on every world with ground, and digging has no stars, because it is on so many worlds.** Instead, it gets harder with every jump from Earth, which is each world he has to visit first: more treasure, and more of it only shows up by combining the lights of two or more blocks (`LEVELS` in `src/minigames/digDeal.ts`). Up to Jupiter's moons, the spare battery stays the same.

**Past Jupiter's moons, a dig is two boards deep**, 7 and 8 jumps out. He clears one, and then there is more below it. Every treasure there needs combined lights, and the spare battery is a little smaller. If he runs out, he starts the dig over with more battery. More treasure on one board was not enough: with both tools below, someone who reads only one light at a time still won about half the time.

**Two prizes from Jupiter's moons are tools for digging** (`src/minigames/digTools.ts`). Each works once per dig, not once per board, so on a deep dig he has to pick a good moment. Neither uses battery, and he gets them back when he starts over.

| Tool | What it does | Where |
|---|---|---|
| Ice radar, from Ganymede | Shows all the treasure in three columns | Everywhere, because real radar looks through ice and dry rock |
| Ice-melting robot, from Europa | Melts one column open from top to bottom. A boom box in its way goes off, and gas just leaks out | Only where the place file says `icy: true`: Europa, Ganymede, Callisto, and Titan, Enceladus, Mimas and Hyperion at Saturn, all five moons of Uranus, Triton, Iapetus, Pluto, the ruins and Proxima b. It cannot melt rock. Ceres is left out, because scientists do not agree on how much of its ground is ice |

They make digs he has seen before easier, which is his reward. Digs farther out are harder even with both.

**Every world has a dig, even where the prize comes from something else.** Pluto had none at first, and that was a letdown. A world with its own puzzle (Mars, Venus, Mercury, Iapetus, Pluto and the ruins) has a second, smaller button for its dig (`dig` in the place file). It has no prize: at the end, he hears something real about what he dug up. On the maps, a shovel next to the stars shows it: an outline until he has won it, then filled in. Planets without ground have none, and neither do their clouds.

**At other stars, only real planets that are most likely made of rock have a dig** (`imagined.dig` in the stop file): Proxima b, TRAPPIST-1 e and 55 Cancri e. Kepler-16 b has no ground, Betelgeuse has no known planet, and nobody is sure about a planet at the Crab pulsar or at Sagittarius A*, so those stops have none. What is in the ground there is made up, and Heart ends with something like it that is real.

So that all these digs don't get old, each world has its own twist, picked with `twists` in the place file:

| Twist | What happens | Good for |
|---|---|---|
| `tough` | One layer of hard rock takes two taps | Anywhere rocky or frozen hard |
| `boom` | Boom boxes blow up everything around them for one tap, and set each other off. Using them well saves battery | Asteroids |
| `gas` | Puffing blocks drain the battery and blow dirt back into the holes. Dig around them | Only where gas really shoots out, or scientists think it could. Not Venus: its heavy air holds volcano gas in |
| `sand` | Loose sand falls into any hole below it | Mars, and Iapetus with its long landslides |
| `ooze` | Soft ice closes a hole again after his next tap, but never over treasure | Pluto, whose heart is soft ice that slowly moves |
| `dark` | Lights far from a hole are too dark to read, so he sees more as he digs | Mercury, in craters that never see the Sun |
| `gates` | Two gates belong together. Opening one opens the other, far away | The ruins |
| `burrow` | A little animal digs to the edge in one go, and wakes up others on its way | Proxima b |
| `slide` | On every third tap, two layers slide one block, each its own way | TRAPPIST-1 e, where the ground dances to the planets' beat |
| `lava` | Lava rises and swallows the lowest layer, then the next. What is still in it is lost, so the deepest treasure comes first. Lights and found treasure float on it, so he can still use them | 55 Cancri e |

A twist has to matter: the game plays each new board in its head (`src/minigames/digPlanner.ts`), and throws it away if he could ignore the twist and win just as well.

**There is no landing puzzle.** There was one on every world with ground, and it got old. He goes straight from the globe to the world's own puzzle.

**Rover route.** He lines up moves (drive, turn left, turn right), presses Go, and watches the rover do them one by one. Each move lights up as it happens, and the one that went wrong turns red. There are three small maps in a row, and ice from a finished map is his to keep:

| Map | New | Best plan |
|---|---|---|
| 1 | Rocks, with one right behind the turn, so he has to count squares | 4 or 5 moves |
| 2 | Soft sand, right where the shortest way would go. The real Spirit got stuck in some | 6 to 8 moves |
| 3 | Hills, which use three bars of battery. Half the time the best way goes over one, because the way around has too many moves for the plan. The other half it goes around, because the battery is too small | 8 or 9 moves |

Two stars have five maps and three stars have seven, and each star brings one new thing to think about. The best plan never gets longer than 11 moves, because longer is not the same as trickier. New combinations make a map harder, not a bigger map.

Two stars bring **sunny spots**, which fill up the battery:

| Map | Why he has to think |
|---|---|
| 1 | The battery is too small without the sunny spot |
| 2 | Going to the sunny spot first is too early |
| 3 | There are two sunny spots, and he needs them both |
| 4 | Going around the hills takes too long, and he needs the sunny spot to get over one |
| 5 | Over a hill, or around? And is the sunny spot worth the trip this time? |

Three stars bring **a ledge** that the rover can hop down but never climb back up, so he has to get everything up there first:

| Map | Why he has to think |
|---|---|
| 1 | The nearest ice is down below |
| 2 | There is more ice, and sand below some places to hop down |
| 3 | There are hills down below: over, or around? |
| 4 | There is a sunny spot down below, but going there first is too early |
| 5 | He needs one sunny spot up here and another down below |
| 6 | The sunny spot is up here, so he has to fill up just before he hops down |
| 7 | All of it together: a ledge, hills and a sunny spot |

- **Hills are a choice.** If going around were always best, a hill would only be another rock. So on every map with a choice, the best way goes over a hill about half the time. There is always a way around too, but then it has too many moves. If his plan fills up on a map like that, Heart asks if there is a shorter way over a hill.
- **Sunny spots are out of the way.** The way he would go with a full battery never touches one, and stopping there takes at least two more moves. It is nearly always worth it. Only on the last map for two stars, half the time it is not, so he has to look at his battery first.
- A long run shows one mark for each map, and the mark for this map fills up as he finds its ice. New things are explained once, and so is each kind of help.
- Some maps take a while to make, so the game makes the next ones while he plans. If he comes back to a long run, he gets a fresh map at the place where he left it.

- The rover for these stars has solar wings, because sunlight fills its battery. The real Spirit [parked on a slope that faces the Sun](https://science.nasa.gov/photojournal/spirit-greets-new-terrain-new-season-on-mars) for the winter. The one-star rover makes its own electricity, like Perseverance.
- The ledge is our stand-in for a crater. Before Opportunity went down into one, its drivers [checked that it could get back out](https://science.nasa.gov/?p=943626).
- High ground is light, low ground is dark, and white arrows show where the rover can hop down. No wall faces away from us, so nothing hides behind one.
- `rover.test.ts` plays all of it. Planning the whole way always wins. A player who finds a safe way to one ice at a time, without looking further, wins a whole run in one go for each map about 62% of the time for one star, 7% for two and 0.2% for three. Always going around the hills loses about half of the maps with a choice, and random plans win a map for two or three stars less than 1 time in 1,000.
- What is on each map is in `RECIPES` in `roverDeal.ts`, and what makes it a puzzle is in `roverLessons.ts`.

For every star:

- Maps are made at random, and only used if they can be solved and their lesson is really in the way (`roverLessons.ts`).
- The plan has room for two extra moves, and the battery for one extra square. Turning is free.
- Tapping a move clears it and every move after it, so the next move always goes at the end of the plan. Clearing only that one move left the next spot in the middle of the plan.
- After a miss his plan stays, and so do the rover's tracks. Each miss on a map adds help. First there is more room, then blue dots along a good way, then more about where his plan ends (see below), and at last the next button glows.
- **A ghost rover shows where his plan ends.** Working that out in his head was the hard part when a 6-year-old played it. So with one star it is always there, with an arrow on top that shows which way it faces. With two stars it is always there too, but the arrow only comes after three misses. With three stars there is no arrow, and the ghost itself only comes after three misses. On the start square the real rover hides the ghost, so there the ghost always has its arrow.
- The ghost is blue. If a move goes wrong, the ghost stops before it and turns red, and so does that move. Then he can fix his plan before he presses Go.
- On the easiest maps of every star, the best way never drives toward us, because then left and right look swapped.

| Type | Where | Why it fits |
|---|---|---|
| Land | Every world with ground | Moon (no air), Mars (parachute), Titan (thick air) |
| Dig | Every world with ground. It is the main puzzle on the Moon, Vesta, Ceres, Europa and the other moons | Ice and rocks are buried there |
| Rover route | Mars and Iapetus | Radio takes minutes to reach Mars, and more than an hour to reach Saturn, so drivers send the whole plan at once |
| Mirrors | Mercury | Some craters there never see the Sun, and there is ice in them |
| Balloon ride | Venus | The wind is much faster high up, and real balloons flew there |
| Slingshot | Jupiter | There is no ground, and the Voyagers used Jupiter's gravity to fly on |
| Ring crash | Saturn | Pieces of ice in the rings really do bump into each other all the time |
| Diamond wheel | Uranus | The whole planet lies on its side, and scientists think it could rain diamonds deep inside |
| Be a detective | Neptune | People found Neptune by working out what was tugging on Uranus |
| Flyby | Pluto | New Horizons was too fast to stop, so people planned every picture long before |
| Fold space | Ruins | Made up. [Physicists have written about it](https://ntrs.nasa.gov/citations/20110015936), but nobody knows how to build it |
| Flare shelter | Alpha Centauri | Its little red star has big flares, and something in between can keep living things safe |
| Planet drums | TRAPPIST-1 | People found its planets because the star gets a bit darker each time one passes, again and again, like a beat |
| The floor is lava | 55 Cancri | The skin of a lava lake grows on top, breaks and sinks |
| Two shadows | Kepler-16 | It has two suns, so everything there would have two shadows |
| Star furnace | Betelgeuse | Big stars squeeze light stuff into heavier stuff, until there is iron in the middle and they explode |
| The lighthouse | Crab pulsar | Its beams sweep around like the light of a lighthouse, and behind something you are safe |
| Echo helpers | Sagittarius A* | Light can fly around a black hole before it gets away, so the same light could come twice |
| Ideas for later | | Catch comet dust, sail on light, repair a satellite or an alien gate |

**The slingshot.** He pulls back anywhere on the screen, lets go, and the planet's gravity bends the probe through a ring. There are four rings in a row. For one star, each one shows one thing:

| Ring | What it shows |
|---|---|
| 1 | Gravity bends the path a little, even far away |
| 2 | A close pass bends it more |
| 3 | A soft throw bends it the most. No hard throw can turn that far |
| 4 | Two moons are in the way, and the next planet waits behind the ring |

**Two stars: a blue ring first.** One throw has to go through a blue ring, and only then does the yellow one open. Plain throws can win with many different pulls. Here his aim takes him through the blue ring, and his pull decides where he goes after it. The five pairs build up: a hard pull, a soft one, one in between, a moon in the way, and at the end a soft pull past a moon to a blue ring that is far away.

**Three stars: moons that move.** The ring travels around the planet with a moon, and he has to throw to where it will be. Everything waits until he lets go, and the same throw always ends the same way, so it is never about quick fingers. Pale dots show which way the ring goes. After a miss, an orange ring shows where it was when the probe came closest. The seven rings build up:

| Ring | What is new |
|---|---|
| 1 | One moving ring, coming toward him |
| 2 | It goes around the back of the planet, so he throws to the side where nothing is yet |
| 3 | It flies away from him, and a fast moon is in the way |
| 4 | A blue ring first, and then the moving one |
| 5 | The same, but the moving one comes from behind him |
| 6 | A blue ring, a fast moon and a moving ring |
| 7 | The same, and only a soft pull works |


- Moons move exactly as fast as the game's gravity makes them, so the close one is faster, as with the real Io.
- In both, every miss points the right way: too close to the planet, or too far from it. When there is nothing left in between, he should pull less. A test checks this for each level.
- For one star he starts with 5 probes, and every ring gives him 3 more. When they run out, he goes back to the first ring with one more probe.
- For two and three stars, he goes back just one ring, with a new box of probes. His green path there shows what worked, and the ring where he lost is as big as it was. The box never holds more than 10, so he cannot save up a big pile. Two stars give him more probes (`BOXES` in `src/minigames/slingRules.ts`), because he has to find both his aim and his pull.
- If he leaves in the middle and comes back, he goes on at the same ring, with a few more probes than at the start. He hears again what this run is about, and the last new thing up to that ring. Losing takes a ring away at once, so leaving does not get around it.
- In these long runs, he hears each long line about a miss once, and after that a short one.
- White dots show only the start of the path. Orange dots show his whole last throw, and an orange circle shows how far he had pulled. A lost round keeps them, so he can copy what worked (green).
- A meter on the side fills up as he pulls, because a farther pull throws harder. A mark on it shows his last pull, orange or green like the dots.
- After every miss at a ring, the ring grows and the white dots reach a bit farther.
- A throw straight at a ring always misses. Each miss says why: it turned too much, or not enough.
- The picture moves along with the planet, so a pass only bends the path. The extra speed of a real slingshot comes from the planet's trip around the Sun, and the prize story says so.
- On a tall screen the whole board is turned, so he pulls down and throws up.
- The levels are in `src/minigames/slingLevels.ts`, and half of them are dealt upside down. `sling.test.ts` plays them.

How often pretend players get through without ever running out of probes, and how many throws a whole run takes them, also after running out (the middle of 1,000 rounds):

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Learns from his last path | 100%, 9 throws | 100%, 18 throws | 100%, 21 throws |
| The same, with a hand up to 3 degrees off | 96%, 10 throws | 95%, 19 throws | 96%, 22 throws |
| Sees what went wrong, but forgets what he tried before | 69%, 11 throws | 12%, 45 throws | 4%, 61 throws |
| Throws at random | 1% | 0.1% | 0% |
| Throws straight at the rings | 0% | 0% | 0% |

Even with 120 throws, random ones finish two stars 1% of the time and three stars 6%.

It earns the gravity slingshot. Europa's digging earns an ice-melting robot, which then stands on Europa on the map. NASA only studies such robots so far, and the game says so.

**The balloon ride** (`balloon` in the place file) is about planning ahead. He taps a height, the balloon goes there, and the wind blows it along for one stretch. Then he picks again, with all the time he wants.

- **The higher, the faster.** On Venus the wind blows 1, 2, 3 or 4 steps in a stretch (`winds`). Low down he can place the balloon exactly. High up he gets far, but flies through everything on the way. The wind blows the same way at every height, as it [really does](https://ui.adsabs.harvard.edu/abs/2017SSRv..212.1541S/abstract), so what he passes is gone.
- **Every step up or down uses gas,** so there is not enough to fix a bad pick.
- **The lowest height is hot.** Three stretches there without cooling off in the clouds, and the robot pops up like toast.
- **He sees the whole way for every height:** first up or down, then along with the wind, with an arrow head where he would stop. A red cross shows where a dark cloud is in the way. Purple balls show the gas it costs, and small dots mark the steps for counting further ahead.
- **With one star, the obvious way works** (`gentle`). A child flies to the height of the next ring. That used to end in a dead end on nearly every ride, long before anything looked wrong: two rings right in front of him, and the wind up there left him where he could not get to the third. Now that always works, unless a red cross is in the way. And there is a red cross for every pick that loses at once: also right above or below a ring he would blow past, and where he would get too hot. Two stars get the same crosses (`WARNS_UNTIL`), but there the obvious way often ends in a dead end, and finding those is the puzzle. With three stars, only clouds get a cross.
- **A gap looks as safe as it is.** The balloon and everything in the air are drawn small enough to stay inside their own spot (`snug` in `balloonView.ts`), on any screen.
- After a miss he flies the same course again, so he can use what he saw, with one more gas (three at most). After two misses a yellow arrow shows the first two picks. After three it shows them all.
- After a loss he only flies the same part again, never the whole ride. Dots show how far along a long ride he is.
- Every star is a ride with more parts (`levels` in the place file). His ship waits only at the end of the last one. Dark acid clouds are only up high, where the real clouds are:
  - One star, two parts: air to catch, in blue rings. Then dark clouds and his ship.
  - Two stars, five parts: also rising and sinking air. It carries him one height up or down for free, and he stops there. There is not enough gas without it, so he has to find out where it helps. Sinking air [really pushed](https://authors.library.caltech.edu/38066) the balloons of 1985 far down.
  - Three stars, seven parts: also a little robot to drop on a target. It falls through every height below him, and each wind blows it as far as it would blow the balloon. Dots show where it would land from here, so he has to think backward: from where would it land on the target? Engineers at NASA [planned such probes](https://ntrs.nasa.gov/citations/20000052454), but that mission never flew, and the game says so.
- In a long ride the new thing comes alone first. Then come more air, dark clouds, and rising and sinking air, and the last part has it all. All but the last part are short: he starts partway along (`wide`), and a good plan takes only 4 or 5 taps (`picks`).
- Each new thing is explained once. When a harder ride brings something back, a few words are enough (`balloonNews.ts`).

`balloon.test.ts` works out exactly how often pretend players win. These are whole rides, with 1,000 courses for each part and no misses:

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Plans ahead | 100% | 100% | 100% |
| Goes to the height of the next ring, and stays away from red crosses | 100% | 0.7% | 0.0003% |
| Looks only one stretch ahead | 63% | 0.3% | 0.002% |
| Taps at random | 0.04% | practically never | practically never |
| Taps with a good plan | 12 | 24 | 32 |

**Mirrors** (`src/minigames/mirrors.ts`): a Sun catcher on the crater wall sends a beam onto the dark floor. He puts down a few mirrors so that one flash touches all the ice.

- One tap puts a mirror on a square, the next one turns it, and the next takes it away. Rocks stop the light. Ice lets it through.
- With one or two stars, a thin light always shows the whole way (`WHOLE_WAY_UNTIL` in `mirrorDeal.ts`). With three, it stops at the second mirror, and after that he has to work it out himself. Then he presses Shine! and the real light runs along the mirrors.
- There are three flashes for each crater, so the ice stays cold. With three stars, the thin light remembers the whole way after a flash, until he moves a mirror.
- The craters of each star are the `levels` in the place file. Every mirror is needed, and a crater never has fewer mirrors than the one before:
  - One star, three craters: one, two and three mirrors. Sending the light to as much ice as he can with every next mirror always works (`gentle`).
  - Two stars, five craters: some mirrors are frozen stuck, so he has to plan around them. It starts with one mirror of his own and one stuck, and ends with four and one.
  - Three stars, seven craters: half mirrors let some light through and bounce the rest, and every beam has its own ice at the end. First one half mirror alone, then two, then more mirrors and stuck ones around them.
- Losing costs only the crater he is on. If he leaves, he comes back to a fresh crater with as many mirrors.
- In the long runs, Heart says each long line once, and a short one after that. The new kind of mirror is explained once, at the start.
- Out of flashes: the ice steams, the mirrors whirl, and he sees a way that works. Then he gets a new crater. With one or two stars, a yellow ring now marks a square for a mirror. With three, the thin light shows one more bounce for every miss, and the ring comes after as many misses as there are mirrors.
- The mirrors are our own idea. Never say or suggest that a real robot did this.
- Only for worlds with real ice in craters that are always dark.

| Pretend player (4,000 games), a whole run without losing a crater | One star | Two stars | Three stars |
|---|---|---|---|
| Thinks all the way (500 games) | 100% | 100% | 100% |
| Plans one mirror at a time | 100% | 8% | 8% |
| The same, but looks at the thin light, and tries up to four ways before each flash | 100% | 28% | cannot see it |
| Puts mirrors in the light without looking ahead | 0% | 0% | 0% |
| Taps at random | 0% | 0% | 0% |

| To finish a run, losses and all | One star | Two stars | Three stars |
|---|---|---|---|
| Thinks all the way | 9 taps, 3 flashes | 18 taps, 5 flashes | 22 taps, 7 flashes |
| Plans one mirror at a time, on average | 9 taps, 3 flashes | 67 taps, 19 flashes, 4 lost craters | 71 taps, 21 flashes, 4 lost craters |

That second player never uses the help after a loss, so a child should lose less often than that.

**Ring crash** (`rings` in the place file, `src/minigames/ringCrash.ts`): break all the ice in Saturn's rings with a few snowballs, by starting chain reactions.

- A chunk that breaks throws four pieces: left and right around its ring, in, and out. Each one hits the first chunk it meets. White chunks break at the first hit, and blue ones need two.
- He taps a chunk, and four arrows and dotted lines show where its pieces go, one crash after another, each in its own color. An orange ring means that a chunk breaks, and a blue one that it only cracks. Then he presses Throw! There is no timing at all.
- **Every star shows the whole chain, and from two stars on he always needs two snowballs or more.** With the whole chain in sight, one snowball is only a search for the right chunk. With two, he has to think about which ice will be left, and the biggest crash is never the best start. An earlier version showed fewer steps with more stars, but that only meant more tracing in his head, not more planning.
- Two chances on each board. Then he sees how it could have gone and gets a new one. After one lost board with one star, or two in a row with more, a ring shows where to start (`HINT_AFTER`). A loss never takes a finished board away.
- One star: three boards, the last with two snowballs. The first one is small and teaches that pieces also fly between the rings: the only chunk that works is in the middle ring, and hits ice on both sides of it. When he picks a chunk there, Heart says that pieces fly four ways. On the last one, the biggest crash is a good start (`bigFirst`). With more stars it never is. Two stars: five boards with two snowballs and small moons, which never break and bounce the pieces back. Three stars: seven boards where the rings turn after every snowball, the inner ones faster, as the real ones do. "Next turn?" is a switch: while it is on, the rings stand where they will be after the next snowball, and he can tap chunks there to see their arrows and lines. He cannot throw until he switches it off.
- Boards are dealt at random, and only used if they need every snowball and a guess is unlikely to work (`ringDeal.ts`).

| Pretend player, all boards in a row, none lost | One star | Two stars | Three stars |
|---|---|---|---|
| Follows every chain to its end, for all the snowballs | 100% | 100% | 100% |
| Takes the biggest crash, which the dotted lines show, but does not think about the next snowball | 100% | 0% | 0% |
| Throws at anything | 2% | 0.0001% | 0% |

With one star it is enough to look carefully before he throws. With more, throwing at anything wins about 1 board in 14, and 1 in 34 of the last one with three snowballs.

How long a whole run takes with the help after a loss, for players who slip now and then:

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Always takes the biggest crash, slips 1 time in 5 | 4 tries, 0.2 lost boards | 24 tries, 9 lost boards | 39 tries, 15 lost boards |
| Thinks about the next snowball half the time, slips 1 time in 10 | | 11 tries, 2 lost boards | 16 tries, 3 lost boards |
| Always thinks about the next snowball, slips 1 time in 10 | | 6 tries, 0.1 lost boards | 8 tries, 0.2 lost boards |

These players turn the rings in their heads without mistakes, so three stars is harder for people than it looks here.

**The diamond wheel** (`roll` in the place file, `src/minigames/roll.ts`): he turns a round maze a quarter turn at a time, left or right. Everything loose falls until something stops it. The diamond has to land in its hole before the battery is empty.

- Every star is a row of wheels, three, five and seven, and each star brings something new:
  - One star: hot holes that burn a diamond. More than one diamond later on.
  - Two stars: stinky bubbles, which float up while everything else falls down. They have to get out of their own green hole.
  - Three stars: loose rocks. They get in the way, but a rock in a hot hole closes it. It sinks in, glows, and cools down to a flat stone lid that other things can roll over. The last three wheels have bubbles too.
- The battery has two turns more than the shortest way. After a loss he gets the same wheel again, with one more turn (five at most). After one loss with one star, or two with more, the first good turn glows, and after another they all do (`HINT_AFTER`).
- **Dots show where everything will roll,** for both arrows, and a pale copy shows where it stops. A red cross means it would be lost. The dots and pale copies are faint until he starts to drag the wheel. Then only the way he turns it shows, clearly, so that he can tell the two apart. The crosses are always clear. With one star they are always there, with two stars after a loss, and with three never (`AHEAD_AFTER`). He can drag the wheel a little to peek with any number of stars, but hardly anybody finds that. The wheel follows his finger for a quarter turn and stops there, however far he goes around. When he turns it back, it catches where it began, so that he does not slide into the other way (`rollGrip.ts`).
- **With one star, following the dots always wins** (`gentle`), as long as he does not go back to how things were. So the right turn is never one where nothing rolls, because that one has no dots. With more stars it never is enough.
- "Retry" starts the same wheel over at any time. Early on that costs nothing, but after half the battery it counts as a loss, so that he still gets help.
- Wheels are made at random, and only used if there is a way, and if turning in the same direction all the time never wins (`rollDeal.ts`).
- Scientists think that diamonds could rain there, and nobody has seen it. So Heart says "could". The wheel is our own idea.

`roll.test.ts` plays them, one try for each wheel, none lost:

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Plans ahead | 100% | 100% | 100% |
| Follows the dots, and does not go back | 100% | 4% | 0.03% |
| Grabs what is one turn away | 7% | 0.9% | 0.0004% |
| Taps at random | 0.15% | 0.00006% | 0% |

How often a child loses on the way to one star, if he slips 1 time in 5: about 7 times before there were dots, and 1 to 3 times now.

**Be a detective!** (`kind: 'tug'`): a star map lies on a table. Balls of ice should be in their dotted rings, but a hidden world tugs them out. He draws a line from each ring through its ice, and the hidden world is where the lines meet. Then he points the telescope there and looks. That is how Neptune [was found](https://science.nasa.gov/neptune/neptune-facts/) in 1846.

- He has three looks for each map, or two on one star once the big planet is there (`looks`). A near miss shows a glint on the side where the world is. A loss costs only the map he is on, and he sees the answer before he tries a new one.
- His pencil snaps to the right line when he is close, so a wobbly finger is fine. A line is dim until it has snapped, and then it lights up and stays where it is, with any number of stars. The first time he leaves a dim one, Heart says how to fix it.
- **With one star, the map helps with the lines** (`HELPS_UNTIL` in `tugRound.ts`). Arrows show the tugs from the start, and the pencil snaps from twice as far away. A line from ice that the big planet tugged turns brown and stops at the planet. Before, it went on to the edge and crossed other lines there, and he had no way to know that those places mean nothing.
- After a loss, the telescope sees more, and arrows show the tugs with two and three stars, too. After two, some lines are drawn for him. After three, all of them are.
- Each star is a list of maps in the place file (`levels`):
  - **One star, three maps:** two lines cross. Then a big planet that he can see tugs on ice too, so that ice is no clue. On the last map it tugs on three of the five balls.
  - **Two stars, five maps:** there is not enough ice, so he drops probes of his own and watches which way they go. A probe too close to the big planet is wasted.
  - **Three stars, seven maps:** the hidden world moves the same step every night. Pink ice (1) shows last night, and blue ice (2) shows tonight. He finds both places, and looks where the world goes next. On the last maps it is cloudy for a night, so he goes two steps on. A strip at the top always shows the nights: a pink world, a blue one, a cloud if there is one, and a question mark, with dotted lines between them.
- Maps are made at random (`tugDeal.ts`), and only used if the lines cross clearly.

`tug.test.ts` plays whole runs without losing a map, and checks these limits:

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Works it out | at least 97% | at least 97% | at least 97% |
| Taps anywhere | at most 1% | at most 1% | at most 1% |
| Looks at the ice, or between it | at most 2% | at most 2% | at most 2% |
| Follows only one line | at most 15% | at most 15% | at most 15% |
| Draws crooked lines and looks where they first meet | at least 93%, and at most 45% without the help | | |
| Looks where the world is tonight, or forgets the clouds | | | 0% |

With one star, a child who draws every line and looks where they meet should win. With two stars, a player who draws every line right and tries every place where two of them cross wins less than 20% of the time.

**The flyby** (`flyby` in the place file) is about planning everything before it happens. New Horizons was too fast to stop at Pluto, so [people had planned every picture](https://science.nasa.gov/blogs/new-horizons/2016/04/22/pluto-flyby-the-story-of-a-lifetime/) long before. He plans one flight past Pluto and its five moons, presses Go! and watches what the robot gets.

- **He can look ahead as much as he likes.** The film under the board has one square for each stop. Going to a stop shows where all the moons will be by then. Little dots under each moon on the list, one for each stop, are bright where the robot can see it. He could find that out by going through all the stops, but that is only work, not a puzzle. Closer moons are faster, as they [really are](https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html).
- **One picture at each stop.** He taps a moon to plan its picture there. The light shows what the camera can see from that stop: not too far, and not behind Pluto or Charon. A tap on a photo on the film takes it out, and goes to that stop. To look at a stop and keep its photo, he slides or taps the stop on the board. The camera's yellow beam reaches over everything in the picture he planned, and each moon in it gets a thick green ring. The heart's arc turns green too. A thin pale ring only means that he could get that one from here.
- **The camera turns slowly.** The more time since the last picture, the wider the light. A picture he has planned already makes the light narrower at the stops around it.
- He may plan a bad picture. Then it comes out as he planned it: blurry, a tiny dot, the back of Pluto, or something big in the way. With one star, that photo turns red as soon as he plans it, and its moon gets no check mark (`WARNS_UNTIL` in `flyby.ts`).
- He has three robots for the same moons, and his plan stays, so he can fix what went wrong. After the last one he sees a plan that works, and gets new moons. For two and three stars he also goes back one flight. Next time at that flight, the first picture is planned for him.
- **With one star, he is walked through it** (`flybyGuide.ts`). The next thing to tap glows: a moon, a number on the film, or a photo that has to go. Heart says each kind of step once, when he gets there. Before, she explained everything at the start, for half a minute, and talked about the light of the slow robot when there was nothing to see yet.
  - First flight: every step. The guide follows what he does, so he may also tap something else.
  - Second flight: only the first two pictures. Right after the first one, the light is narrow, and Heart says why. When it gets wider, she says that, too.
  - Third flight: nothing glows. The glow comes back when a photo turns red, after a bad flight, and after a loss.
  - The first time he presses Go too early, Heart stops him.
  - A moon outside the light can be out of sight, or the robot can't turn that fast. Heart says which.
- The board always has all five moons. The stars (`levels` in the place file):
  - One star, three flights: a camera that turns as fast as it wants, then the slow one, then pictures of all five moons. Going from stop to stop and tapping any moon with a ring always works (`gentle`), as long as he takes a picture wherever he can.
  - Two stars, five flights: also the heart. It has to look at the robot, and it is always on the side away from Charon, as on the [real Pluto](https://www.nasa.gov/solar-system/five-years-after-new-horizons-historic-flyby-here-are-10-cool-things-we-learned-about-pluto/). So one tells him where the other is. Going from stop to stop often fails here, so Heart tells him to start with whoever has the fewest bright dots. Every board has many plans that work (`ways`), so he can fix a plan that does not. With only two or three such plans, pretend children who went from stop to stop got stuck on the first flight.
  - Three stars, seven flights: not enough film. Two or more moons have to be in one picture, so he has to find out when they line up. Before that, two things he wants never fit in one picture, because nobody has told him about it yet.
- Every board is dealt at random, and checked: a few plans work, hurrying seldom does (`luck`) except with one star, and nothing is so close that he could not see it.
- **Not to scale:** the orbits are squeezed together, and the moons are bigger and much faster than they really are. The order, the speeds compared to each other, and Charon and the heart are right.

How often pretend players finish a whole run without ever losing a flight (60 boards for each flight, or 100 with one star, and 40 games on each):

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Thinks it all through | 100% | 100% | 100% |
| Starts with whoever has the fewest bright dots, and only fixes what went wrong | not measured | 42% | not measured |
| Knows what the light means, but does not look ahead | 75% | 22% | 0.9% |
| Takes the best picture at every stop, from first to last | 100% | 2.3% | 0% |
| The same, but one picture in five is in the dark, and he only fixes that after the flight | 80% | 0.1% | not measured |
| Taps at random | practically never | practically never | practically never |

**Every activity is a small puzzle.** If tapping at random works, it is not finished. This covers minigames, rocket building and exploring.

- **He has to work something out.** What to do is clear, but how to win takes looking and thinking. The clues he needs are always on the screen.
- **Careless play costs something:** limited fuel, tries or tools, or losing progress on this round after straying too far.
- **Timing stays light.** A well-timed tap can help, but quick fingers never decide it alone.
- **Borrow from real games** and give the idea a space reason, such as counting clues from Minesweeper or saving fuel from Lunar Lander. Borrow the rules, not names or art.
- **Losing is quick and funny.** It costs the round, never anything he earned or built. The next try starts in one tap and is a bit easier.
- **The first one teaches.** The Moon has the smallest version of each puzzle, and farther places add to it.

Test it with two pretend players: one that follows the clues should always be able to win, and one that taps at random should usually lose.

**Folding space** (`fold` in the place file) is about seeing a mirror image in his head. A sheet of space hangs in the giant gate. He folds it along its lines, as often as the counter says, until all the stars of one color lie on top of each other. The smaller part always flips onto the bigger one, so there is only one thing to choose: the line.

- **Looking is free.** When he taps a line, the smaller part lifts a little, dots lead from everything on it to where it would land, and rings show what would touch: green for stars that meet, red for trouble. With one and two stars, a faint green line also joins stars that would land in one row or column (`ROWS_UNTIL` in `fold.ts`). Only the Fold! button folds. Mirror images are hard at six, so the game does that part for him, and he has to find the right order.
- He has three tries for a sheet. A try is gone when the folds run out, when something goes wrong, or when he unfolds the sheet to start over, so pressing everything does not work.
- After three tries he sees a way that works, and gets a new sheet. In a long run, he also goes back one. Each loss brings more help: the first line glows on his last try, after the next loss on the last two, and then right away.
- Every finished sheet lights more lamps on the gate.
- The levels:
  - One star, three sheets: two stars and two folds, then three stars, and then four stars and three folds. Folding wherever something green shows always works (`gentle` on the last sheet, and the others cannot go wrong).
  - Two stars, five sheets: also black holes, which swallow any star they touch. The first sheet needs two folds, and the others three. The second one is still `gentle`. After that, following green is not always enough: on the last two sheets, there is always a moment when nothing is green. Then he has to bring the stars closer together first. Nobody would guess that, so Heart says it when a try fails that way, and it costs only that try.
  - Three stars, seven sheets, all with three folds: also blue stars, and still black holes. Gold and blue each have to come together, but never touch. They have different shapes too, for anyone who cannot tell the colors apart.

A sheet is made backwards, from folds that work, so it can always be solved (`src/minigames/foldDeal.ts`). It never works with fewer folds than he has, and every sheet with black holes has at least one that closes a way. `tricky` says how many of the first folds that look best can still end well.

**No sheet can be solved by folding in only one direction.** The first version had many like that, and two quick folds the same way were too easy. Sideways folds never change a row, and folds up or down never change a column, so stars that belong together have to be apart in both. That also means that the order of the two directions never matters. With one fold each way, the answer is always halfway between the stars, once sideways and once up or down. So most sheets need three folds: two in one direction, which have to be planned, and one in the other. Lining two stars up first can then be a mistake, and that made the old third sheet for one star a trap. The three with only two folds are there to learn on: the first two for one star, and the first one with black holes.

| Pretend player, a whole run without losing a sheet | One star | Two stars | Three stars |
|---|---|---|---|
| Thinks to the end | 100% | 100% | 100% |
| Tries out every line, but only ever looks one fold ahead | 65% | 1% | 0.6% |
| The same, but always folds halfway between two stars when he can | 100% | 19% | 3% |
| The same, and brings the stars closer when nothing is green | 100% | 100% | 18% |
| Presses anything | 0.03% | 0% | 0% |

**The flare shelter** (`kind: 'shelter'` in the stop's file, `src/minigames/shelter.ts`): a flare is coming, and the made-up shell walkers need a shield. He drags odd-shaped pieces into a frame until no hole is left.

- One little sun lights up for each piece in the frame, and goes out when he takes it off. Moving and turning are free. There are as many suns as pieces it takes, so the flare comes with the last one.
- With a hole left, or a plant in the dark, the flare gets in and the shell walkers drop down and hide. Nothing starts over: his pieces stay, and he takes one off and goes on. This can only happen when there are pieces too many, or plants. In the other frames, a wrong piece leaves no room for the rest.
- He may try as often as he likes. So this is the one puzzle where guessing does not lose. It just takes very long (see the table).
- When he has put pieces down 15 times more than it takes, a "Help!" button comes up. The ship puts one piece in, and he does the rest. He always does the last two himself.
- The long lines are only said once: "The shield held!" the first time ever, and what to do after a flare once each time he plays. After that the ship has six short cheers and four short oopsies.
- "Retry" takes everything out.
- Every star is a row of frames, three, five and seven, and each star brings something new:
  - One star: only shapes, with three to five pieces.
  - Two stars: he also turns the pieces, and later one is too many. Some squares are clear, and one has to go behind each plant. A plant in the dark droops at once. This is a clue, not a trick: with one plant, a player who fits pieces and looks at the light wins a frame of four pieces about four times as often.
  - Three stars: tapping also flips the pieces over, so he has to think of each one as a mirror picture, too. A tap skips every turn or flip that would look the same. No frame can be done without a flip. Later there are one or two pieces too many.
- Frames are made at random. They are only used if there are few ways to fill them, no two pieces are the same, and most places for the first piece are wrong (`shelterDeal.ts`). A hard one takes thousands of tries, so the next one is made a little at a time while he plays (`DealAhead`).

`shelter.test.ts` plays them. How often each player gets through a whole run, without help, if they give up on a frame after putting down as many pieces as it takes, or five or ten times as many (20 frames for each shield, 10 games on each):

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Thinks it through, at once | 100% | 100% | 100% |
| Puts each piece where it fits best, at once | 7.5% | 0.02% | 0% |
| The same, five times as many | 13% | 0.6% | under 0.001% |
| The same, ten times as many | 16% | 0.8% | under 0.001% |
| Puts pieces anywhere they fit, at once | 0.003% | 0% | 0% |
| The same, five times as many | 5% | under 0.001% | under 0.001% |
| The same, ten times as many | 13% | 0.03% | under 0.001% |

The first frame on its own is easier: putting pieces anywhere wins it about 1 time in 7 at once, and 3 times in 4 with ten times as many pieces.

**Planet drums** (`kind: 'drums'` in the stop's file, `src/minigames/drums.ts`): a wheel of twelve beats goes around the star. White circles on its rim show how many planets pass in front of the star on each beat. He puts planets on the wheel and turns them until their dots fill every circle, and no dot is anywhere else. Then he presses "Play!".

- Four planets can play. Each has its own shape, color, drum and animal: every 2 beats (six dots, a bell), 3 (four dots, a clap), 4 (three dots, bongos) and 6 (two dots, a boom). Those are nearly the real years of e, f, g and h.
- Tapping a planet plays only its own drum, once around. As soon as it is on the wheel, its animal hops onto the empty plate and drums along.
- He has three tries for each song. After the third one the ship shows how it goes. Then there is a new song with one planet on the wheel already, and with two or three stars he also goes back one song. Every song keeps its own help, also when he comes back to it later.
- Every star is a row of songs, three, five and seven:
  - One star: circles light up at once when a dot fits, and he hears the whole song. The first song has only one planet, to show how dots and circles line up. Then there are two that meet on some beat, and then one more that is not playing.
  - Two stars: he only hears the star get darker, and not who it is, and nothing shows what fits before "Play!". There are three planets after the first song. In the last two songs, flares hide two or three beats: nobody can see how dark it gets there. Turning any planet until it fits works often enough (`fair` in the stop's file). After his second miss, the ship tells him a trick: start with the planet that has the most dots, because it fits in the fewest places.
  - Three stars: one circle is a trick. It is only a dark spot on the star, so it stays empty. The band stops at the first wrong beat, so a wrong try tells him little. Some songs have all four planets.
- Songs are made at random (`drumDeal.ts`), and only used if exactly one way is right, and if someone who thinks one step ahead can't be sure to find it (`luck` in the stop's file).

`drums.test.ts` plays them. How often each pretend player gets a song right within three tries, on the first and the last song of each star, and how often a whole row without losing once (1,500 songs each):

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Thinks to the end | 100% | 100% | 100% |
| Starts with the planet that has the fewest places left | 100%, 100%, row 100% | 100%, 84%, row 74% | 85%, 14%, row 0.4% |
| Starts with the planet that has the most dots | 100%, 100%, row 100% | 100%, 79%, row 68% | 83%, 22%, row 0.5% |
| Turns any planet until it fits | 100%, 100%, row 100% | 97%, 60%, row 34% | 48%, 23%, row 0.02% |
| Guesses | 58%, 6%, row 1% | 7%, 1%, row 0% | 2%, 2%, row 0% |

No child has tried it yet.

**The floor is lava** (`kind: 'lava'` in the stop's file, `src/minigames/lava.ts`): a glasshopper, a made-up animal, hops from stone to stone in a sea of lava. It picks up all its little ones and goes home. Each stone sinks when it hops off, so the way must never cross itself.

- He taps a stone right next to it. White rings show the ones it can reach. Home only opens when everybody is there.
- He has three tries for each field. When somebody can't be reached any more, or there is no stone left, the ship beams everybody back to the start. After the third time, the glasshopper shows a way. Then there is a new field, and with two or three stars he also goes back one. "Retry" costs a try, too.
- Help gets smaller with every star, and grows again when he loses. Every field keeps its own help, also when he comes back to it later. Before, any win took the help away, and a simulated child who does not plan went back and forth between the first fields forever.
  - One star: a red cross marks every stone that would leave somebody behind, before he hops.
  - Two stars: he hears it right after a wrong hop, and the second time he also hears a trick: lonely stones first. Crosses come after he loses a field.
  - Three stars: he only finds out when he is stuck. After one lost field he hears it right after a wrong hop, and after two he sees the crosses.
  - A yellow ring shows a good stone: with one star after one lost field, with two stars after two, and with three after three.
- Every star is a row of fields, three, five and seven, and each star brings something new:
  - One star: every stone holds once. Hopping to the nearest little one always works, if he stays away from the crosses.
  - Two stars: some stones have a white top and hold twice. Hopping to the nearest little one still works about half the time at first, and a third of the time at the end (`fair` and `luck`).
  - Three stars: little volcanoes throw it one stone further, and never sink.
- Fields are made at random (`lavaDeal.ts`), and only used if the pretend players win them rarely enough. White tops and volcanoes are always needed.

`lava.test.ts` plays them. How often each player wins one try, worked out exactly, on the first and the last field of each star (20 fields each):

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Thinks to the end | 100% | 100% | 100% |
| Goes to the nearest little one, and to the lonelier stone if two are as good, but never on a red cross | 100%, 100% | 74%, 51% | 16%, 0.1% |
| Goes to the nearest little one, but never on a red cross | 100%, 100% | 52%, 32% | 8%, 0.1% |
| Hops anywhere, but never on a red cross | 75%, 39% | 26%, 9% | 26%, 4% |
| Goes to the nearest little one | 30%, 28% | 37%, 25% | 8%, 0.1% |
| Hops anywhere | 16%, 9% | 10%, 2% | 10%, 1% |

**Two shadows** (`kind: 'shadows'` in the stop's file, `src/minigames/shadows.ts`): two suns shine on one floor, and each throws a shadow on its own wall. Glimmers sleep on both walls and need shade. He drags pieces onto the floor and turns them, until the two shadows fill both pictures exactly.

- **Why pieces, and not loose blocks:** the first demo had single blocks. A simulation showed that the obvious way (highest first, where it fills the most) wins 80 to 100% of those, however big they are. With posts, walls, stairs and corners, turning matters: stairs look like stairs from one sun, and like a plain tower from the other.
- A glimmer in a shadow opens and glows. A shadow outside of a picture is red. Lanes on the floor show which row belongs to which part of a wall. The gold sun and the gold wall belong together, and so do the red ones.
- **One star, three towers:** he sees the shadows all the time, and wins as soon as both fit. Every piece he puts down makes both suns sink a bit. He has four times as many as it takes. Taking a piece off and turning it are free. When they are used up, he sees two sunsets, and the next day the same tower starts over with one piece in its place.
- **Two stars, five towers:** clouds hide the suns, so he has to picture the shadows. "Shine!" opens the clouds, three times for each tower. After the third miss come the sunsets. He loses the last tower he finished, and gets a new one. Every tower keeps its own help: one piece is in its place already when he comes back to it. Later there are puddles where nothing can stand.
- After his second miss at a tower with two stars, the ship tells him a trick: start with the tallest piece, and put it where both pictures are the highest. That is always right, because its shadow would get out of the picture anywhere else. In a simulation it helped a child who often gets the shadows wrong more than easier towers did.
- **Three stars, seven towers:** the same with corners, a bigger floor, and later one piece too many.
- He always does the last piece himself, or the last two if it takes more than two.
- Towers are made at random, from something that was built (`shadowDeal.ts`). They are only used if there are few ways to do it, none of them with fewer pieces, and no two pieces are the same. `luck` keeps out the ones where the obvious way works too often. A hard one takes about 0.1 seconds on a fast computer, so the next one is made while he plays.
- The walls draw their shadows themselves (`ShadowWall`), so a shadow always covers exactly the squares it should.
- **The place around it:** a sandy hill on the same moon that he visits, with its black trees, its land and its planet behind (`shadowHill.ts`, `shadowValley.ts`). The camera looks almost level, so that he sees the horizon and both suns above it. The hill with the puzzle leans toward him instead (`TILT`), so that he sees the floor from above. When both suns are down, the wild glimmers on the rocks glow too, and the trees shake when he wins.

`shadow.test.ts` plays them. How often each player gets through a whole run without a sunset (20 towers for each level, 25 games on each):

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Thinks it through | 100% | 100% | 100% |
| Sees the shadows and looks one step ahead | 95% | | |
| Puts the biggest piece first, where it fits best, three tries | | 12% | 0.001% |
| The same, one try | | 0.8% | under 0.001% |
| Puts the tallest piece first, where it fits best, three tries | | 51% | 8% |
| Puts pieces anywhere | 0.02% | under 0.001% | 0% |

**The star furnace** (`kind: 'furnace'` in the stop's file, `src/minigames/furnace.ts`): he sees a star cut open, with four lanes from the middle to the edge. Only the outermost piece of a lane can move, to the outside end of another lane. Two of the same get squeezed into the next heavier one, and on and on if that fits the one below. When everything is one piece, he wins. Every move costs one flame, and a squeeze gives it back. Without flames he can still squeeze. The star falls in as soon as that can't win anymore, or he would drag pieces that all jump back. If it still can, a drag that needs a flame shakes the flames, and the ship says why.

- **Why not like 2048:** in a simulation, swiping the whole board at random won 13 to 72% of the boards, even with a move limit.
- **The first star of all is a lesson.** The user did not see at first that only the outermost piece moves. So a hand takes it off and carries it to another lane, again and again, until he does it himself (`furnaceHand.ts`), and then it shows the squeeze. Nothing can be squeezed at the start there (`covered`), or he would miss the other half. In every star, the pieces that he can take are bigger than the ones under them, and move a little.
- **One star, three stars to squeeze:** when he takes a piece, he sees what it would turn into, and a red cross where he would get stuck.
- **Two stars, five:** he only sees what it would turn into. Lumps of iron are in the way, and nobody can squeeze those. After the first loss with every star, the ship tells him a trick: keep the heavy ones deep inside, and the light ones outside. Real stars have their heaviest stuff in the middle, too. The trick is not much use for three stars.
- **Three stars, seven:** no help. Some have one piece too many, and he has to burp the right one out. Later he makes iron, which gives no flame back. After the last one the star falls in and explodes, as real ones do when they are full of iron.
- After a loss he gets the same star again with one more kind of help. The first time the flames run out, he also gets one more flame, but never a second one for the same star. After the third loss he gets another star, and in a long run he goes back one. "Retry" counts as a loss, but gives no flame.
- The big ones take too long to find on a tablet, so they are ready-made (`made` in `src/content/furnaceCores.ts`).

`furnace.test.ts` plays them. How often each player gets through a whole run without a loss (worked out exactly, for up to 24 boards of each):

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Looks one step ahead, and never where he would get stuck | 100% | 100% | 100% |
| Looks one step ahead, and knows the trick | 100% | 54% | 0.001% |
| Looks one step ahead | 72% | 0.06% | under 0.001% |
| Moves things anywhere | 0.5% | under 0.001% | 0% |

For one star he sees where he would get stuck, so the first row is the one that counts. On its own, a hard star for three stars is won by the second player 2 to 9% of the time.

**The lighthouse** (`kind: 'lighthouse'` in the stop's file, `src/minigames/lighthouse.ts`): a round deck lies around the pulsar. A flumbrella hops from plate to plate to the green door. Each time it moves, the beam turns one notch. In the light it gets blown back to the start. Behind a wall it is always dark.

- **The rules** (`lighthouseBoard.ts`): 12 slices and 3 or 4 rings. First it moves, then the beam turns. It is caught if it is in the light at either moment. The door is safe. Waiting is a step, too.
- Light goes over gaps, but nobody can walk there. Gaps stay dark under the beam: the plates light up by themselves (`LIT_PLATE` in `lighthouseBeam.ts`), and the glow in the air is thin over the deck. In the first demo the beam was painted on top, and the user could not see the gaps.
- The only shadows on the deck are the ones from the pulsar. Shadows from any other lamp would look like places to hide.
- **One star, three decks:** one beam. Stripes show where it goes next, and a red cross is on every plate where it would get him. Going toward the door always works if he stays off the crosses (`gentle`).
- **Two stars, five decks:** two beams, so one comes around twice as often. He only sees the stripes. Going toward the door still works almost half the time, if he looks where the light goes next (`fair` and `luck`). It used to work never, although it always does with one star. After his second miss, the ship reminds him that he can wait.
- **Three stars, seven decks:** there are walls on wheels, and the shade moves with them. There are no stripes. He needs the shade of every one of them where he pushed it to. If a wall could vanish as soon as he pushes it and there were still a way, the deck is not used. At first the only rule was that he had to push, and the user found that he just shoved walls aside, and that three stars was easier than two. Then almost every deck was solved with the same move, so now each of the seven has an idea of its own (`FIND` in `lighthouseFind.ts`). After the first deck there is no way without it: roll a wall against the beam, push it inward, use one wall twice, roll it along with the beam, inward and then along, two walls, and two walls with one along.
- **Three tries for each deck.** After the third he sees a way that works and gets a new deck with more help: stripes, then crosses, then a yellow ring on a good plate. For two and three stars he also goes back one deck. Every deck keeps its own help, also when he comes back to it later. Starting over costs a try.
- Decks are made at random (`lighthouseDeal.ts`), and only used if the shortest way is as long as it should be and running to the door does not work. `luck` keeps out the ones where looking one step ahead is enough. The hardest take about 0.2 seconds on a fast computer, so the next one is made while he plays. Good decks with walls on wheels take up to 20 seconds to find, so `node tools/decks.mjs` finds 20 of each kind before (`lighthouseFind.ts`) and stores them in `src/content/crabDecks.json`. He never gets the same one twice in a row.
- **Never quick:** a notch takes almost half a second, however fast he taps.

`lighthouse.test.ts` plays them. How often each player gets through a whole run with three tries for each deck, worked out exactly for 10 decks of each kind, or all 20 stored ones:

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Goes toward the door, and never where the light is or comes next | 100% | 41% | under 0.1% |
| Thinks three steps ahead, and pushes walls | 100% | 97% | under 0.1% |
| Goes anywhere, but never where the light is or comes next | 6% | under 0.1% | under 0.1% |
| Taps anywhere | under 0.1% | 0% | 0% |
| Runs straight to the door | 0% | 0% | 0% |

**Echo helpers** (`kind: 'echo'` in the stop's file, `src/minigames/echo.ts`): he walks over the tiles of a station to a crystal. A golden echo of him does the same, always a few steps behind. A gate is only open while somebody stands on the button that belongs to it. So he steps on a button, walks on, and is at the gate when his echo gets to the button.

- He taps the tile next to him, or one farther away in a straight line, which also takes one step that way. White rings show where he can go, and yellow dots where his echo goes next. "Wait" also counts as a step. Tapping himself does nothing.
- **He can't just try things:** his lamp has light for a fixed number of steps. When it is empty, he is beamed back to the start. After three times he sees a way that works, and gets a new station. With two or three stars he also loses the last one he finished. "Retry" costs a try too.
- **One star, three stations:** one gate, then two. On the first one the gate opens by itself if he keeps walking. On the third one that never happens, so he has to notice his echo (`byItself` in `echoLevels.ts`). A number over a gate says in how many steps it opens (at a gate with two buttons, when he waits on the one beside it), and after he loses, a yellow ring shows a good step.
- **Two stars, five stations:** two kinds of buttons and gates, with a different color and shape. Later, gates that need him and his echo at the same time. Before his last try at a station, the ship tells him a trick (`tricky` in `echoPlayers.ts`). For a gate with two buttons: first the far one, then the one beside the gate, and wait there. For two gates: first both buttons, in the order of the gates. The hard stations are picked so that the trick works.
- **Help stays where he lost.** A station he lost still has its numbers or its yellow ring when he comes back to it. When winning the one before it took the help away, somebody who doesn't plan could never finish.
- **Three stars, seven stations:** less light to spare, echoes that are farther behind, and stations with two echoes. All of them have two colors of gates. He goes back one when he loses, and that station should not be a lot easier.
- **A button is never beside a gate that it opens alone.** He could step straight through, without his echo.
- **Stations are picked ahead of time,** because good hard ones take long to find: 24 for every place, and each can also be mirrored (`echoStations.ts`). `npm run echo-stations` picks new ones after a change to `echoLevels.ts`. A test checks every one of them.

`echo.test.ts` plays them. The numbers are exact, not tried out: how likely each player is to finish a whole run without using up three tries on any station.

| Pretend player | One star | Two stars | Three stars |
|---|---|---|---|
| Steps anywhere | 0.001% | under 0.001% | 0% |
| Hurries to the crystal, and doesn't think about his echo | 0% | 0% | 0% |
| Only thinks about the next gate | 100% | 0% | 0% |
| Follows the ship's trick from the start | 100% | 100% | 0% |

### Two maps

- **Easy map:** big planets, close together. Used for play. Moons stay hidden until he taps their planet, and the asteroid belt is one thing to tap that opens up to show Vesta and Ceres. New small worlds should join a group like that instead of getting a spot of their own. While he still has to win Jupiter's prize, Jupiter bounces up close too, and tapping it there leads straight back to it.
- **Progress:** under the name of each world he has visited are the stars he has won there, or a check mark if its puzzle has no stars. Up close, each moon shows whether he has found its piece (`src/travel/progress.ts`).
- **Real map:** true sizes and distances. One button smoothly morphs between them, and the planets shrink to specks.

The real map slides sideways, from the Sun to past Pluto, by dragging, scrolling or tapping the arrows. The planets are too tiny to see there, so each gets a circle with a zoomed-in picture of it (`src/travel/closeUps.ts`) and a name with a line to it. Names move out of each other's way (`src/travel/spread.ts`). Under each name is how long a real robot took to fly there, such as 7 months to Mars. Past Pluto, Heart says that the next star is over 70,000 years away at Voyager 1's speed. That is the reason he needs a warp drive. With the giant dish from Pluto the map goes on, past New Horizons and Voyager 2 to Voyager 1 (`src/travel/farRobots.ts`). Tapping a robot makes it beep and say something true about itself. How far they are is from December 2026. Our Moon only shows up after zooming in on Earth.

## Real or made up

| Level | Badge | Voice |
|---|---|---|
| **We know** | Green check | Just says it |
| **Scientists think** | Yellow question mark | Starts with "Scientists think..." |
| **Made up** (the star map, and from the ruins onward) | Pink star, once for the whole place | Heart says it once, when it is new. At other stars, the warp ship tells it |

Never rely on color alone: the icon, the word and what is said all differ. At other stars, where most is made up, that is not enough. There, he flips between two views of the same planets: the real one, where a planet that nobody has seen is a gray ball with lines, and the imagined one, where the warp ship has painted it. The imagined one is behind a curtain, has a pink edge the whole time, and is told by another voice.

**Where each one belongs:**

- **Solar system:** real things only, except the pieces of the star map. There is plenty that is amazing and true. Guesses are welcome when scientists make them too, but must sound like guesses: "scientists think there *could be* life under Europa's ice."
- **The ruins, in the Kuiper Belt:** the first made-up place in the game. The belt itself is real, and what we say about it has a source.
- **Other stars:** say what we really know first, then invent something wild that still fits the science. A planet locked to one side of its star could have creatures living in the sunset ring. No Moon cheese.

Exoplanets need care. We often know a planet's size, year length and rough temperature, but not its appearance. The planet gets **We know** facts, and its scenery is labeled **Made up**.

Each *We know* and *Scientists think* fact must have a source link in its data. Parents can see sources; he does not have to.

## Art style

One planet generator makes both real and invented worlds, so they look like they belong together. A world is described by rules (bands, oceans, craters, colors), and the style decides how to draw it. For real places the rules are matched to NASA images so key features are recognizable.

The style is **Space model**: a finely made model under studio lights. Painted metal with panel lines, real-looking grass, sea and rock, planets with raised mountains and craters, and glowing nebulae behind. Colors stay bright. (Glossy toy, comic ink and all-cubes versions were tried and dropped.)

Fine detail is painted once into textures when the game loads, not every frame. A **light mode** keeps the same look with less grass, no glow and a smaller picture. Android tablets start in it, and any device that cannot keep up switches by itself. Add `?light` or `?full` to the address to choose by hand.

**Full screen:** a button beside the sound button, on the title screen and the map. The other screens have no room for it, and the game stays full there. On a touchscreen it also happens when he taps Play, and again on the map if a swipe closed it, unless somebody turned it off with the button (`src/core/fullScreen.ts`). An iPhone does not allow it, so the button is not there.

**As an app:** on a tablet, Chrome's "Add to Home screen" can install the game (`public/app.webmanifest`). Then it has a button of its own and opens full screen, without anything from Chrome. It still needs internet to start. The manifest has no `id`, or it would be the same app as any other game on aaronkluck.github.io. Android crops `icon-crop.png`, so everything in it stays in the middle.

All shapes are built in code. Generated images are only for flat things: characters, collection cards, icons. They are a poor fit for planet surfaces, which need to wrap around a ball without a visible seam.

## Voice and sound

- **Heart** (Kokoro `af_heart`, its best-graded voice) says everything. Emma and George were tried first and had odd quirks.
- **The warp ship** (`am_santa`, a bit faster and lower) is a silly character. It says everything that is made up at other stars, in a pink bubble. Heart never says those things there, and the ship never tells a fact.
- What she says is also in a speech bubble. Tapping the bubble puts it away, and she goes on talking. The next thing she says gets its own bubble.
- Lines are recorded ahead of time and shipped as files, so the game costs nothing to play and works offline. `npm run voices` records whatever is new or changed. The browser's own voice fills in for anything missing.
- To use Dad's voice for a line, replace its file in `src/narration/voice/`. The tool leaves it alone until that line's text changes.

## Tech

- Three.js, TypeScript, Vite. A static site with no server.
- Progress is saved in the browser, on that one device. Next to it is a copy of the furthest he has come, so an erased game can be brought back from the title screen. "Start over" has to be held down for three seconds. A window that is older than what is saved never saves over it, but opens the game again. See `src/save/save.ts`.
- For grown-ups: five taps on the game's name on the title screen, on its left end, right end, left, right, left, open a card that skips ahead to Pluto, Alpha Centauri or Sagittarius A*, with as little progress as that needs. The game from before is kept on the same card. See `src/travel/skipAhead.ts`.
- Touch works from day one: big targets, nothing that needs hover or a right click.
- Tablet target: Amazon Fire. Aim for 30 frames per second, under 150 draw calls and under 300,000 triangles per scene. Amazon says parents can add approved web addresses for a child, so a hosted site should be reachable. **Untested:** whether the kids' browser runs 3D well. Check this early with the first playable version.

Suggested layout:

```
src/
  content/     places, facts, parts, mini-game settings (data only)
  world/       planet generator and style
  builder/     rocket builder and flight rules
  travel/      maps and flight animation
  minigames/   one folder per type
  narration/   speech, captions, badges
  photos/      real pictures, one per fact
  save/        progress
```

Content is plain data checked by a schema, so new places can be added in parallel without touching game code. Flight rules are plain functions with unit tests and no 3D in them.

## First playable version

Done when he can do all of this without help from an adult reading the screen:

- Build a rocket from 6 to 8 parts, with at least three funny ways to fail
- Launch, and fly to the Moon
- Land on the Moon, then dig for ice to earn new fuel
- Use that to reach Mars, and explore it
- Hear every fact spoken, with truth badges
- Morph to the real map and back
- Close the browser and find his progress still there

Not in this version: anything past Mars, the alien, generated art, accounts, sharing.

**Then we stop and watch him play before building stage 3.** Things to look for: where he gets stuck, what he repeats for fun, what he skips.

## How the work splits

Each piece can be its own session, on its own branch:

- **Planets:** the globe, the place file, facts with sources, its spot on the map. Merge these last, since they add to shared lists.
- **Each minigame:** its rules, feel and twists, tried out on whichever planets are already merged.
- **Rocket building and launch.**

A minigame that needs something new from every planet adds it to `src/content/place.ts`, and the type checker lists every planet that has to fill it in.

## Open questions

- What is the game called, and does his character have a name?
- Should Dad record some of the lines?
