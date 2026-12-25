# Spaceploration: design

A browser-based 3D space game for a curious 6-year-old who loves Lego, Minecraft, explosions and space facts.

Status: stages 1 to 3 have places to visit (Moon, Mars, Vesta, Ceres, Venus, Mercury), and so does half of stage 4 (Jupiter and its four big moons), in the final look. Next: watch him play, then decide what to build.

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
| 6 | Alien ruins at the edge of the solar system | Warp drive | Made up |
| 7 | Nearby stars with known planets | Star map, alien friends | Real stars and planets, imagined scenery |
| 8 | Black holes, pulsars, nebulae | The weird stuff | Real objects, made-up visit |

The ruins stay out past Pluto on purpose. They mark the point where the story turns from science to science fiction. The alien who narrates made-up things is met there.

The way splits in two after the Moon, and he can switch between the halves whenever he likes. The map names every place he can go next. Both halves are needed for Jupiter:

- Moon → Mars → Vesta → Ceres (ends with the fuel stop)
- Moon → Venus → Mercury (ends with the giant solar wings)

`requires` in a place file lists everything he must have earned. `sun` says whether it is `hot` there (a rocket needs the Sun shield) or `dim` (an ion engine needs the solar wings). A place marked `sideTrip` is never on the way to anywhere.

Venus is hidden under clouds, so he has to switch on radar before he can find anything (`veiled` in `src/world/worlds.ts`, which would suit Titan too). A small robot lands and digs there, because no person could survive (`explorer: 'robot'` in the place file). It earns the Sun shield, and its balloon floats around Venus on the map afterwards.

Mercury earns the solar wings, and a small Messenger robot stands beside it on the map afterwards. Once he has the Sun shield, tapping the Sun tells a story about the Parker probe.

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

- Every tray has one oxygen tank for each fuel tank. An odd one out looks like a mistake.
- **A lighter rocket wins more stars.** Every piece counts by its real weight in the flight rules, so a booster costs a lot and a splitter hardly anything. He never sees numbers. While he builds, a star empties when the rocket gets too heavy for it, and fills again when he takes something off. The right idea with a pair of boosters it didn't need still wins two. After a heavy win, Heart names what was too heavy: the boosters, or all those tanks.
- A crash blows a star out for this try, and so does "Show me". The last one always stays lit.
- "Help me" says the idea, for free. Then it turns into "Show me", which points out one step at a time and always leads to a rocket that works.
- The distance meter shows what each piece does while he builds, so he can try things before he launches. Its top is a bit past the place he is flying to.
- Each place keeps its own rocket, ready on the pad when he comes back.
- `puzzle.test.ts` plays every tray with pretend players: tapping at random has to fail nearly always, watching only the distance meter must never win three stars, and following the hints has to work every time.

The ion engine is a deliberate puzzle: it cannot lift off from Earth, but it goes very far once in space. The answer is to put it on top of a chemical stage, above a splitter.

- It is one piece with its own xenon gas inside, so it needs no tanks. The real one on NASA's [Dawn](https://science.nasa.gov/mission/dawn/technology/ion-propulsion/) carried its own xenon too, pushed about as hard as a sheet of paper weighs, and ran on sunlight. In space, the solar wings open.
- On the pad it glows and nothing moves. A bird lands on the nose.
- It only works after a normal engine has burned. Boosters alone burn out too low.
- Without a splitter under it, it is only extra weight.

Failed launches never destroy a design. He gets it back immediately.

## Exploring

- Tap a destination. The camera follows the rocket there in 5 to 10 seconds, skippable.
- At the planet: drag to spin, tap glowing hotspots. Three to five per place, chosen for wow.
- Each place has one activity that earns something.
- A planet with no ground, such as Jupiter, has everything except landing and digging. Its big button leads to its moons.
- Moons skip the hangar: he hops over from their planet. One moon is on the main path (Europa), and the others are side trips.
- A visit adds a card to his collection. For real places, the card shows an actual photo.

### Mini-games

A few reusable types, dressed differently per place. Not every world has the same ones: each world gets the puzzle that fits something true about it, and any other world may use it later.

**One puzzle per place earns its prize.** It is `puzzle` in the place file, and its `kind` picks the game. A new kind needs its rules in `src/content/place.ts`, its button words in `src/content/puzzleWords.ts`, its screen in `src/minigames/puzzles.ts`, and `givePrize` from `src/minigames/prize.ts` at the end. On a world with ground, the puzzle comes after landing. A world without ground can have one too.

**More stars, harder puzzles.** Winning a puzzle once gives one star and the prize, and that is all he needs to go on. He can come back and win a second and a third star, each in a harder version with something new in it. The rest of the game never asks for them.

- A puzzle has stars if its rules have `levels`: one entry for every star. Mirrors is the first one. The others still have one way to play.
- He can play for any star he has, and for the next one. The button at the place shows his stars, and then he picks how tricky it should be. The prize panel offers the next star right away.
- A harder version should ask for more thinking, not faster fingers, and still help after a loss.
- The save keeps his best for each place. A prize from before there were stars counts as one star. See `src/minigames/puzzleStars.ts`.

**The planet supplies, the minigame plays.** Each place has one file in `src/content/` with its ground, sky, air, gravity, soil layers, buried treasure and facts. Minigames read that file and never ask which planet they are on. So a new planet works in every minigame right away, and a better minigame improves every planet.

**Same game, new spice.** The basic moves stay the same everywhere, so he never has to relearn them. Farther places add one twist each, to make it more of a game: something new to dig for, a harder layer, something to avoid. Twists belong to the minigame, and a place picks which ones it uses.

In every dig, lights on some blocks count the treasure touching them, and each tap uses battery. The game only deals boards that the lights solve without guessing. On top of that, digging has three twists, picked with `puzzle.twists` in the place file:

| Twist | What happens | Good for |
|---|---|---|
| `tough` | One layer of hard rock takes two taps | Mars, and anywhere rocky or frozen hard |
| `boom` | Boom boxes blow up everything around them for one tap, and set each other off. Using them well saves battery | Asteroids, Venus |
| `gas` | Puffing blocks drain the battery and blow dirt back into the holes. Dig around them | Only where gas really shoots out, or scientists think it could. Not Venus: its heavy air holds volcano gas in |

| Type | Where | Why it fits |
|---|---|---|
| Land | Every world with ground | Moon (no air), Mars (parachute), Titan (thick air) |
| Dig | Moon, Vesta, Ceres, Europa and the other moons | Ice and rocks are buried there |
| Rover route (being built) | Mars, instead of digging | Radio takes minutes to reach Mars, so drivers send the whole plan at once |
| Mirrors | Mercury, instead of digging | Some craters there never see the Sun, and there is ice in them |
| Balloon ride (being built) | Venus, instead of digging | The wind is much faster high up, and real balloons flew there |
| Slingshot (being built) | Jupiter | There is no ground, and the Voyagers used Jupiter's gravity to fly on |
| Ideas for later | | Catch comet dust or ring ice, sail on light, repair a satellite or an alien gate |

**Mirrors** (`src/minigames/mirrors.ts`): a Sun catcher on the crater wall sends a beam onto the dark floor. He puts down a few mirrors so that one flash touches all the ice.

- One tap puts a mirror on a square, the next one turns it, and the next takes it away. Rocks stop the light. Ice lets it through.
- A thin light always shows the way up to the second mirror. After that he has to work it out himself. Then he presses Shine! and the real light runs along the mirrors.
- There are three flashes for each crater, so the ice stays cold. After a flash the thin light remembers the whole way, until he moves a mirror.
- Every star is three craters (`levels` in the place file), and every mirror is needed:
  - One star: one, two and three mirrors.
  - Two stars: two, three and four mirrors, and some mirrors that are frozen stuck, so he has to plan around them.
  - Three stars: also a half mirror, which lets some light through and bounces the rest. Each of the two beams has its own ice at the end.
- Out of flashes: the ice steams, the mirrors whirl, and he sees a way that works. Then he gets a new crater, and the thin light shows one more bounce for every miss. After as many misses as there are mirrors, a yellow ring marks a square for a mirror.
- The mirrors are our own idea. Never say or suggest that a real robot did this.
- Only for worlds with real ice in craters that are always dark.

| Pretend player (4,000 games), all three craters, none lost | One star | Two stars | Three stars |
|---|---|---|---|
| Thinks all the way (500 games) | 100% | 100% | 100% |
| Plans one mirror at a time | 41% | 11% | 13% |
| Puts mirrors in the light without looking ahead | 0.1% | 0% | 0% |
| Taps at random | 0% | 0% | 0% |

**Every activity is a small puzzle.** If tapping at random works, it is not finished. This covers minigames, rocket building and exploring.

- **He has to work something out.** What to do is clear, but how to win takes looking and thinking. The clues he needs are always on the screen.
- **Careless play costs something:** limited fuel, tries or tools, or losing progress on this round after straying too far.
- **Timing stays light.** A well-timed tap can help, but quick fingers never decide it alone.
- **Borrow from real games** and give the idea a space reason, such as counting clues from Minesweeper or saving fuel from Lunar Lander. Borrow the rules, not names or art.
- **Losing is quick and funny.** It costs the round, never anything he earned or built. The next try starts in one tap and is a bit easier.
- **The first one teaches.** The Moon has the smallest version of each puzzle, and farther places add to it.

Test it with two pretend players: one that follows the clues should always be able to win, and one that taps at random should usually lose.

### Two maps

- **Easy map:** big planets, close together. Used for play.
- **Real map:** true sizes and distances. One button smoothly morphs between them, and the planets shrink to specks.

The real map also shows travel times. The Moon is about 3 days away, Mars about 7 months, and at Voyager 1's speed the nearest star is over 70,000 years away. That is the reason he needs a warp drive.

## Real or made up

| Level | Badge | Voice |
|---|---|---|
| **We know** | Green check | Just says it |
| **Scientists think** | Yellow question mark | Starts with "Scientists think..." |
| **Made up** (from the ruins onward) | Pink star | Goofy alien, and starts with "This one is made up!" |

Never rely on color alone: the icon, the word and what is said all differ.

**Where each one belongs:**

- **Solar system:** real things only. There is plenty that is amazing and true. Guesses are welcome when scientists make them too, but must sound like guesses: "scientists think there *could be* life under Europa's ice."
- **Alien ruins, at the edge of the solar system:** the first made-up thing in the game.
- **Other stars:** say what we really know first, then invent something wild that still fits the science. A planet locked to one side of its star could have creatures living in the sunset ring. No Moon cheese.

Exoplanets need care. We often know a planet's size, year length and rough temperature, but not its appearance. The planet gets **We know** facts, and its scenery is labeled **Made up**.

Each *We know* and *Scientists think* fact must have a source link in its data. Parents can see sources; he does not have to.

## Art style

One planet generator makes both real and invented worlds, so they look like they belong together. A world is described by rules (bands, oceans, craters, colors), and the style decides how to draw it. For real places the rules are matched to NASA images so key features are recognizable.

The style is **Space model**: a finely made model under studio lights. Painted metal with panel lines, real-looking grass, sea and rock, planets with raised mountains and craters, and glowing nebulae behind. Colors stay bright. (Glossy toy, comic ink and all-cubes versions were tried and dropped.)

Fine detail is painted once into textures when the game loads, not every frame. A **light mode** keeps the same look with less grass, no glow and a smaller picture. Android tablets start in it, and any device that cannot keep up switches by itself. Add `?light` or `?full` to the address to choose by hand.

All shapes are built in code. Generated images are only for flat things: characters, collection cards, icons. They are a poor fit for planet surfaces, which need to wrap around a ball without a visible seam.

## Voice and sound

- **Heart** (Kokoro `af_heart`, its best-graded voice) says everything. Emma and George were tried first and had odd quirks.
- **The alien** is Heart, pitched up. It is not heard until the ruins.
- Lines are recorded ahead of time and shipped as files, so the game costs nothing to play and works offline. `npm run voices` records whatever is new or changed. The browser's own voice fills in for anything missing.
- To use Dad's voice for a line, replace its file in `src/narration/voice/`. The tool leaves it alone until that line's text changes.

## Tech

- Three.js, TypeScript, Vite. A static site with no server.
- Progress is saved in the browser.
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
