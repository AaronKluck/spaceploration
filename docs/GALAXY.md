# The galaxy: research and proposals

Where the game could go once he has the warp drive from the alien ruins.

The first half is research with sources, checked on 2026-12-26. The second half is the plan. Alpha Centauri, TRAPPIST-1 and 55 Cancri are built, and he has not tried them yet.

## Decided and open

**Decided by the user:**

- The seven main stops, listed below.
- **No landing puzzle and no digging** at these stops. He has done those many times by now.
- **No photo hunt and no sketchbook hunt.** What he would find there is not real. The puzzle itself carries the science.
- **At most one puzzle for each stop**, and a new one each time. Some planets can be visited the way he visits moons now.
- **No aliens at the ruins**, only signs that they were there.
- First what people really know, then the invented half. The three truth levels must look and sound different, not only have different badges.
- **He can flip between two views of the same planets:** what people really know, and the way the warp ship imagines them. There he taps painted planets and hears what is on them. A button flips back. The puzzle can only be reached from the imagined side.
- **Made-up plants and simple animals are fine.**
- **After Alpha Centauri, hardly ever say that something is made up.** He gets the idea by then. See [Real or made up](#real-or-made-up-when-most-is-made-up).
- **The warp ship talks.** It is a silly character and tells the made-up things. Heart only says what is real or what scientists think.
- **Exploring is reason enough to go.** No story, trail or signs for now. A story can come later.
- **One stock warp ship,** the same for every stop. Nothing snaps onto it, and there is no building puzzle. If he loves building rockets, changing the ship can come later.
- **Every warp jump shows two distances:** how far the star is from home, and how long this jump is.
- **Shadows belong to Kepler-16,** where there are two suns.
- **Alpha Centauri's puzzle is the flare shelter.** It is built.
- **The warp ship's voice is "Santa, low"** (Kokoro `am_santa`, speed 1.1, pitch 0.88).
- **He wins a jar of starlight at each stop,** for now. It is only a stand-in, and we can change it later.
- **Stars that are still too far away** have a lock on the map. When he taps one, Heart says where to win the next jar (`nextJarAt` in `src/galaxy/unlock.ts`).
- **The galaxy map shows our side of the disk,** with Sagittarius A* at the top and our Sun near the middle. Distances are squeezed so that every stop fits. See [The galaxy map](#the-galaxy-map).

**Still open:**

| Question | Where |
|---|---|
| What does he do with the jars of starlight? The next stops can ask for them, but there is no shelf yet | `src/content/starlight.ts` |
| Does the galaxy map start at its true scale and then zoom in? | [The galaxy map](#the-galaxy-map) |
| Does the easy map, today's page of stars, use the same picture? | [The galaxy map](#the-galaxy-map) |
| Do we want the side trips? | [Side trips](#side-trips) |

## In short

- **Seven main stops**, each farther than the one before (the second and third are about equally far, and he picks which comes first): Alpha Centauri, TRAPPIST-1, 55 Cancri, Kepler-16, Betelgeuse, the Crab pulsar, and Sagittarius A* at the end.
- **Seven new puzzles**, one for each stop. Which ones is still open.
- **Up to five side trips** with no new puzzle: HD 189733 b, HR 8799, the lemon planet, Wolf-Rayet 140 and Cygnus X-1.
- **Build first:** the ruins, because they give him the warp drive. Then Alpha Centauri, complete, to find out whether the invented half works.

---

# Part 1: Research

## How to read this

- **We know**, **Scientists think** and **Nobody knows** match the game's levels. "Nobody knows" is the room for invention.
- Distances come from the [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) where it has them, turned from parsecs into light-years. It lists 6,488 planets today.
- NASA pages sometimes give an older or rounder number. Where sources disagree a lot, this document says so.
- "Real picture" means light from the thing itself, never an artist's drawing. Nearly every famous exoplanet picture is a drawing.

## All fifteen, by distance

| | Light-years | What it is | Real picture | Proposed as |
|---|---|---|---|---|
| Alpha Centauri and Proxima | 4.2 to 4.4 | Three stars, and the nearest planets | The stars only | Stop 1 |
| TRAPPIST-1 | 40.5 | Seven rocky planets, packed close | No | Stop 2 |
| 55 Cancri | 41 | A planet that is probably covered in lava | No | Stop 3 |
| HD 189733 b | 64 | A deep blue planet, with glass in its wind | No | Side trip |
| HR 8799 | 130 to 135 | Four giant planets | **Yes, of the planets** | Side trip |
| Kepler-16 | 245 | A planet with two suns | No | Stop 4 |
| PDS 70 | 370 | Planets being born | **Yes** | Reserve |
| Betelgeuse | 650 to 700 | A giant star near its end | **Yes, of its surface** | Stop 5 |
| PSR J2322-2650 b | About 750 | A planet shaped like a lemon | No | Side trip |
| WASP-12 b | 600 to 1,400 | A star eating its planet | No | Reserve |
| Wolf-Rayet 140 | Over 5,000 | Two stars that blow dust rings | **Yes** | Side trip |
| Crab pulsar | 6,500 | A dead star that spins 30 times a second | **Yes, and it moves** | Stop 6 |
| Cygnus X-1 | About 7,200 | A black hole pulling gas off a star | Only as a dot | Side trip |
| SS 433 | About 18,000 | Jets that draw a corkscrew | **Yes, in radio** | Reserve |
| Sagittarius A* | About 27,000 | The giant black hole in the middle | **Yes** | Stop 7 |

## The seven main stops

### 1. Alpha Centauri and Proxima

- **We know:** it is the nearest star system. It has [three stars](https://www.jpl.nasa.gov/news/nasas-webb-finds-new-evidence-for-planet-around-closest-solar-twin/): two like our Sun, and a small red one, Proxima. Proxima b goes around in [11 days](https://www.eso.org/public/news/eso1629/), and weighs at least a little more than Earth. Proxima d is even smaller, about a quarter of Earth's weight, and goes around in 5 days ([Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/overview/Proxima%20Cen), which lists it as confirmed). Proxima's flares hit its planets [far harder](https://www.eso.org/public/news/eso1629/) than the Sun's hit us. One in 2019 made the star [14,000 times brighter in ultraviolet light](https://arxiv.org/abs/2104.09519), for a few seconds.
- **Scientists think:** Proxima b could have liquid water, if it has air. One side [probably](https://www.eso.org/public/news/eso1629/) always faces the star, but nobody has proven it. Plants near another kind of star [might not be green](https://www.nasa.gov/news-release/nasa-nasa-predicts-non-green-plants-on-other-planets/). There may be a giant planet around Alpha Centauri A. Webb saw something once in 2024, and [not in two later tries](https://www.jpl.nasa.gov/news/nasas-webb-finds-new-evidence-for-planet-around-closest-solar-twin/). It is a candidate, not a planet.
- **Nobody knows:** if Proxima b has air, water or life, or what it looks like.
- **Wow:** "This is the closest one, and Voyager would still need over 70,000 years!"
- **To visit:** the three stars, Proxima d, and Proxima b. No landing puzzle.
- **The painted planets** show strange things that scientists really wonder about. Two versions before this one did not work: jam rivers and marshmallow volcanoes were too cheesy, and a giant like Saturn and a world of black stone were boring. A planet needs something he has not seen near our Sun, and something that happens.

| Planet | What the ship says | Where the idea comes from |
|---|---|---|
| The maybe-planet | Animals like balloons float in its clouds, each as big as a town | [Sagan and Salpeter](https://ntrs.nasa.gov/citations/19770038871) worked it out for Jupiter in 1976. They could be [perhaps kilometers across](https://www.iflscience.com/sinkers-floaters-and-hunters-carl-sagan-once-proposed-there-could-be-gigantic-life-on-jupiter-stretching-kilometers-across-84821). They did not expect to find any |
| | Its moon has a moon: a moonmoon | [Can moons have moons?](https://arxiv.org/abs/1810.03304) Yes, a small one, if the moon is big and far from its planet. Nobody has found one |
| Proxima d | It is a ball of iron | [GJ 367 b](https://www.dlr.de/en/latest/news/2021/04/20211202_an-eight-hour-year), another small planet near a red star, is probably mostly iron |
| | It has a long, glowing tail | [Mercury has one](https://science.nasa.gov/photojournal/exploring-mercurys-tail/), too dim to see with bare eyes |
| | It zaps its star, and the star shoots a flare back | Proxima's flares [seem to keep time with Proxima d](https://arxiv.org/abs/2605.22925) (2026). HIP 67522 b was the [first planet caught doing it](https://arxiv.org/abs/2507.00791) |
| Proxima b | It looks like an eyeball: a round ocean, and ice around it | [Computer models of its climate](https://arxiv.org/abs/1709.02051), and [eyeball planets](https://www.astronomy.com/science/the-strange-case-of-eyeball-planets/) |
| | Green lights dance over its night side | [About 100 times stronger than on Earth](https://arxiv.org/abs/1609.09075), if it has air and a magnetic field like Earth's |
| | Something in the water glows when a flare comes | [Life could glow to protect itself](https://news.cornell.edu/node/312791), as some corals do |

- **The made-up shore** is on the eyeball planet, where the ocean ends and the ice begins: white ice with blue cracks, floes, and the same green lights and glowing reef as on the painted planet. (Before, it was a red garden that did not fit the planet.) If one side always faces the star, it is hot there and frozen on the other side. In between is a ring where the star is always setting, and [scientists have worked out](https://www.planetary.org/articles/exoplanet-terminator-zones-search-for-life) that life could do well there, on a planet with [little water](https://arxiv.org/abs/2212.06185). Their model was not made for Proxima b. The invented plants and animals live there.
- **Made-up animals** mix parts of several real ones, and have no face like a pet's. (The first ones looked like smiling sheep, and the first floaters like jellyfish.) The **shell walker** has a limpet's shell, legs like a daddy longlegs, a scallop's row of eyes all the way around, and a barnacle's fan. In a flare it clamps down, [as limpets do](https://cob.silverchair.com/jeb/article/205/4/539/8828/Shell-clamping-behaviour-in-the-limpet-Cellana). The giant's **gliders** mix a balloon, a manta ray and a kite, and its **bubble spirals** a violet snail's raft and a siphonophore. Adolf Schaller's paintings of [hunters, floaters and sinkers](https://planetary.org/space-images/hunters-floaters-and-sinkers) for *Cosmos* helped, but nothing is copied from them.
- **Puzzle: the flare shelter.** See [Alpha Centauri's puzzle](#alpha-centauris-puzzle).

### 2. TRAPPIST-1

**Built.** Checked again on 2026-12-28. All its texts and sources are in `src/content/trappist1.ts`.

- **We know:** [seven planets](https://www.jpl.nasa.gov/news/nasa-telescope-reveals-largest-batch-of-earth-size-habitable-zone-planets-around-single-star/), all about as big as Earth, and all closer to their star than Mercury is to the Sun. The star is [only a little bigger than Jupiter](https://science.nasa.gov/mission/webb/science-overview/science-explainers/what-is-webb-revealing-about-the-trappist-1-system/). A year on the nearest planet takes 1.5 days, and on the farthest 19 ([Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1)). Their years [fit together like beats in music](https://arxiv.org/abs/1703.04166), and people [made music out of them](https://www.system-sounds.com/trappist-sounds/). From one planet, the next would sometimes look [bigger than our Moon](https://www.jpl.nasa.gov/news/nasa-telescope-reveals-largest-batch-of-earth-size-habitable-zone-planets-around-single-star/). Planets b and c have [no thick air](https://arxiv.org/abs/2509.02128).
- **Nobody knows:** if planet e has air. After four looks, [both answers fit](https://arxiv.org/abs/2509.05407), and Webb is looking 15 more times. **This could change soon.** The line that says so is the fact `trappist1-air`.
- **What he taps:** the star (two facts) and all seven planets (one fact each, two on e). Seven are a lot, so there is little to hear at each one.
- **To visit:** the dark forest on planet e, in the ring between day and night. Six other worlds hang in its sky. Black leaves like dishes all look at the red sun. When a world passes in front of it, it gets dark, the leaves fold up, and the animals drum.
- **The painted planets:** one wonder each, and two on e:

| Planet | What the ship says | Where the idea comes from |
|---|---|---|
| b | The star is a magnet and cooks it from the inside, like a stove | [Induction heating](https://arxiv.org/abs/1710.08761) could melt rock deep inside the inner planets |
| c | The shadow of the planet next door races over the ground | The planets [pass in front of each other](https://arxiv.org/abs/1711.05739) more than once a day |
| d | Day and night trade places | A planet that is locked to its star [could start to turn now and then](https://arxiv.org/abs/2303.14546) |
| e | Rocks fly to the next planet, with tiny riders | [Life could travel on rocks](https://arxiv.org/abs/1704.01411) much more easily here than near our Sun |
| | A black forest | Plants near red stars [might not be green](https://www.nasa.gov/news-release/nasa-nasa-predicts-non-green-plants-on-other-planets/). That page does not say black. The black is ours |
| f | Lights swim under the ice | There [could be an ocean](https://arxiv.org/abs/2605.26694) under its ice |
| g | A mountain of water follows the planet next door | The planets [could tug on each other](https://arxiv.org/abs/1809.08166), and g would feel it the most. A [later study](https://arxiv.org/abs/1903.04501) says the star's own tug is stronger |
| h | It snows air | Some of its air [could freeze](https://arxiv.org/abs/1707.06927) and cover the whole planet |

- **The planet band:** four made-up animals, and each one drums for its own planet. The **drumbler** (g, bongos) mixes a sea urchin, a cicada's drum skin, a brittle star and an axolotl's gills. The **boomsack** (h, boom) mixes a worm snail's corkscrew shell, a grouse's air sacks, a sea anemone and a sea slug. The **clapperling** (f, clap) mixes a starfish, a sea urchin's pincers, a tree frog's toes and an octopus's suckers. Its first version clapped with shells and looked like clams. The **chimeling** (e, ting) is a living arch: an inchworm, a sea slug's horns, a glass sponge and a gecko's toes.
- **Puzzle: planet drums.** People found these planets because the star gets a tiny bit darker each time one passes in front. He sees and hears the dips as drum beats, and works out who passes when. The rules and numbers are in [DESIGN.md](DESIGN.md#mini-games).
- **Careful:**
  - The star and the worlds in the sky are drawn about six times as big as they would look. At their real size, a world there would be as small as our Moon is for us.
  - From planet e, only b, c and d pass in front of the star. The puzzle's planets are e, f, g and h, because their years fit 2, 3, 4 and 6 beats. That is why the ship flies out first.
  - Never say that one side *always* faces the star. Most scientists think so, but nobody has proven it.
  - Do not say that any of these planets has water, air or life, or that b and c are covered in lava.
  - No real picture shows more than a few dots of light. Every nice picture of these planets is a drawing.

### 3. 55 Cancri

**Built.** Checked again on 2026-12-27. All its texts and sources are in `src/content/cancri.ts`.

- **We know:** [five planets](https://exoplanetarchive.ipac.caltech.edu/overview/55%20Cnc) around a star [almost as big as our Sun, and a little cooler](https://science.nasa.gov/asset/webb/super-earth-exoplanet-55-cancri-e-artists-concept/). They have names: Janssen (e), Galileo (b), Brahe (c), Harriot (f) and Lipperhey (d). Janssen is [almost twice as wide as Earth](https://www.jpl.nasa.gov/news/nasas-webb-hints-at-possible-atmosphere-surrounding-rocky-exoplanet/), and about 1,540 °C hot on its day side. A year there takes less than 18 hours. A red dwarf about 1,065 times as far away as Earth is from the Sun travels along, and has [two planets of its own](https://arxiv.org/abs/2510.11523). In 2003, people sent a [radio message](https://arxiv.org/abs/physics/0610031) there. It arrives in 2044.
- **Scientists think:** Janssen has an ocean of lava, and gas from it makes the air. The lava may [slosh against a shore](https://arxiv.org/abs/2601.07080) where day meets night, there may be [clouds of lava drops](https://science.nasa.gov/asset/webb/super-earth-exoplanet-55-cancri-e-artists-concept/) that don't last, and volcanoes may blow [patchy dust around the star](https://arxiv.org/abs/2407.12898). A moon of Harriot [might have pools of water](https://www.jpl.nasa.gov/news/scientists-discover-record-fifth-planet-orbiting-nearby-star/).
- **Nobody knows:** if there is any solid ground.
- **What he taps:** both stars, and three of the five planets: Janssen, Harriot and Lipperhey. People know little more about Galileo and Brahe than how heavy they are.
- **The ship's planets:** Janssen with its sloshing lava, its clouds and its ring of dust. Harriot, which caught a planet and keeps it as a moon with [purple seas](https://astrobiology.nasa.gov/news/was-life-on-the-early-earth-purple/). Lipperhey, all white clouds, where it hails [mushballs](https://www.jpl.nasa.gov/news/shallow-lightning-and-mushballs-reveal-ammonia-to-nasas-juno-scientists).
- **To visit:** the shore of the lava ocean, between day and night. A sun [more than sixty times as wide as ours](https://science.nasa.gov/asset/webb/super-earth-exoplanet-55-cancri-e-artists-concept/) pulls up a wave of lava, and glass grows there like grass. On Earth, volcanoes really make [threads of glass](https://www.usgs.gov/observatories/hvo/news/volcano-watch-peles-hairs-a-beautiful-hazard-island-hawaii).
- **Puzzle: the floor is lava.** Every stone sinks when the made-up animal hops off. It picks up its little ones and brings them home. The rules and numbers are in [DESIGN.md](DESIGN.md#mini-games).
- **Careful:**
  - "The diamond planet" is an old idea with no current support.
  - "Three turns for every two years, so it rains lava every evening" is not supported by [what Webb saw](https://arxiv.org/abs/2407.12898).
  - A [2026 study](https://arxiv.org/abs/2606.11866) of changing gas light was still not in a journal on 2026-12-27, and its authors ask for no news stories before that. Keep it out of the game until then.
  - Chemists call life in melted rock [not plausible](https://pmc.ncbi.nlm.nih.gov/articles/PMC7345352/), and the game says that nothing like us could live there.

### 4. Kepler-16

- **We know:** the [first planet found](https://www.jpl.nasa.gov/news/nasas-kepler-discovery-confirms-first-planet-orbiting-two-stars/) that clearly goes around two stars. The stars weigh 69% and 20% of our Sun, and the small one is [reddish](https://science.nasa.gov/exoplanets/other-stars-other-worlds/kepler-16-b-almost-a-real-life-tatooine). The planet is about as big as Saturn, cold, and takes 229 days to go around. Two suns set there. It has no ground to stand on.
- **Scientists think:** it is about half rock and half gas.
- **Nobody knows:** if it has moons. Our own giant planets have many, so inventing one is fair.
- **Wow:** two sunsets, and two shadows, one from each sun.
- **To visit:** the painted planet from above, and an invented moon to land on, because the planet has no ground. The moon has no name.
- **The painted planet** (`src/galaxy/pearl.ts`) has pale clouds with blue and rose. It wobbles like a top, as [another planet with two suns](https://arxiv.org/abs/1401.7275) could. A small moon full of volcanoes drags a golden cloud around it ([an idea from WASP-49 b](https://www.jpl.nasa.gov/news/does-distant-planet-host-volcanic-moon-like-jupiters-io/)). A moon [as heavy as Earth](https://arxiv.org/abs/1201.2302) throws two shadows on the clouds.
- **The moon** (`src/galaxy/duskMoon.ts`): everything has two shadows. One sun goes down, and then the other. The trees are [black](https://phys.org/news/2011-04-black-trees-blossom-world-suns.html), with one roof above the other. **Glimmers** live in the shade: they shut in the light, and open and glow in the dark (`src/galaxy/glimmer.ts`).
- **Puzzle: two shadows.** See `DESIGN.md`. A second idea, not used, is under [long shadows](#long-shadows-an-idea-not-used).
- **Left out:** that the planet stopped passing in front of its suns in 2018, seen from Earth, and will start again around 2042. I only found it on Wikipedia and in a newspaper.
- **Built.** It needs the jars from TRAPPIST-1 and 55 Cancri.

### 5. Betelgeuse

**Built.** Checked again on 2026-12-28. All its texts and sources are in `src/content/betelgeuse.ts`. It needs the jar from Kepler-16.

- **We know:** a red star about [700 times as wide as the Sun](https://science.nasa.gov/universe/what-is-betelgeuse-inside-the-strange-volatile-star/). [More than 400 million Suns](https://science.nasa.gov/missions/hubble/nasa-hubble-helps-detect-wake-of-betelgeuses-elusive-companion-star/) would fit inside. It is only about 10 million years old. In 2019 it [burped out a piece of itself](https://science.nasa.gov/universe/what-is-betelgeuse-inside-the-strange-volatile-star/) that weighed several times as much as our Moon. That turned into dust, and the star got 60% darker for some months. It will explode one day, and it is [too far away to hurt anybody](https://earthsky.org/brightest-stars/betelgeuse-will-explode-someday/). He can see it in the winter sky, in Orion.
- **Scientists think:** a smaller star goes around it about every six years. In January 2026 Hubble's team reported [its wake](https://science.nasa.gov/missions/hubble/nasa-hubble-helps-detect-wake-of-betelgeuses-elusive-companion-star/), and in July 2026 ESO showed [a picture of the star itself](https://www.eso.org/public/news/eso2611/), taken in December 2024. The team says there is "very little space left for doubt", but wants to see it once more, on the other side. So it is a `maybe`. If they see it again, it can become a `star`, and then something else has to carry the painted side.
- **Nobody knows:** exactly when it will explode. NASA says in about 100,000 years. One team thinks that it is [much closer to its end](https://arxiv.org/abs/2306.00287), and others [disagree](https://arxiv.org/abs/2306.05600). Nobody knows exactly how far away it is, either: NASA says 650 in one place and 700 in another, and a [2020 study](https://arxiv.org/abs/2006.09837) says about 550. The game uses 650, and Heart says that nobody knows exactly.
- **Careful with Jupiter:** NASA's page says the star would reach past Jupiter's orbit. That does not fit its own number: 700 times as wide as the Sun ends between Mars and Jupiter. Only its outer gas, [in radio light](https://www.eso.org/public/images/potw1726a/), reaches that far. So the game says that it would swallow Mercury to Mars, and that its gas reaches about as far as Jupiter.
- **Real pictures**, four in the game: [ALMA's](https://www.eso.org/public/images/potw1726a/) shows the lumpy hot gas around it, in radio light. ESO's [two from 2019](https://www.eso.org/public/images/eso2003c/) show it before and after the burp. An astronaut's [photo of Orion](https://images.nasa.gov/details/sts054-97-018) shows it as an orange dot. ESO's [picture of the small star](https://www.eso.org/public/images/eso2611b/) has the big one taken out, with a ring where it was.
- **What the ship paints** (`src/galaxy/post.ts`, and `sail.ts` for its golden sail): no planet is known there, so it paints the little star, with an invented watching post beside it. The big star [once ate another one](https://arxiv.org/abs/2005.04172). The post sips gas from it through a straw, as in [star lifting](https://arxiv.org/abs/2210.02338). It hangs on a sail that light holds up, as in [Robert Forward's patent](https://patents.google.com/patent/US5183225A/en).
- **To visit: the watching post** (`src/galaxy/postWorld.ts`, `watchPost.ts`). Nobody is home, and there are only signs of them: three chairs, for somebody with two heads, somebody like a blob, and five little ones. The star fills the sky (`giantStar.ts`). It has the paths of our planets drawn on it, at their true distances for a star 764 times as wide as the Sun. The dots for the planets are much too big.
- **The later-machine** shows the star explode, and then everything runs backward. Heart has said just before that the real star is still there.
- **Twistles** (`src/galaxy/twistle.ts`) swim in the star. Two physicists wrote that [threads with beads on them](https://www.lehman.cuny.edu/news/2020/Intelligent-Life-in-Stars.php) could be alive in there.
- **Puzzle: the star furnace.** See `DESIGN.md`. Big stars really do squeeze [light stuff into heavier stuff](https://science.nasa.gov/universe/stars/): hydrogen into helium, then carbon, oxygen, silicon, and at last iron. **Not true:** two of a kind always make the next one here. Real stars need more than two for some steps, and there are other kinds in between.

### 6. The Crab pulsar

**Built.** All its texts and sources are in `src/content/crab.ts`, checked on 2026-12-28.

- **We know:** people in China saw this star explode in 1054, [by day for almost a month](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/). What is left in the middle [spins 30 times a second](https://science.nasa.gov/missions/hubble/hubble-captures-the-beating-heart-of-the-crab-nebula), weighs as much as the Sun and is as small as a city. A sugar cube of it would weigh [as much as a mountain](https://imagine.gsfc.nasa.gov/science/objects/neutron_stars1.html). Its beams sweep around like a lighthouse. He can see the cloud with a small telescope, best in January. NASA [found its way with pulsars](https://www.nasa.gov/universe/nasa-team-first-to-demonstrate-x-ray-navigation-in-space/) in 2017, though not with this one.
- **Scientists think:** the bright ripples come from a wind that crashes into the gas. They race away at half the speed of light.
- **Maybe a planet:** something seems to tug on the pulsar about every 568 days. If it is a planet, it is [more than three times as heavy as Earth](https://arxiv.org/abs/astro-ph/0303582). The authors themselves want proof first, and planets at pulsars have been claimed before and then were not there. So all its facts are only "Scientists think", and it is drawn as an empty yellow ball. This is what makes the stop fit the pattern: the ship has something to paint. At another pulsar, people really found [the first planets outside our solar system](https://www.jpl.nasa.gov/news/nasas-spitzer-finds-hints-of-planet-birth-around-dead-star/).
- **Real pictures, four in the game:** the pulsar between its ripples (`crab-left`) and the cloud (`crab-gas`), both from Hubble; the same ripples eight weeks apart (`crab-ripples`), two dated pictures from [Hubble's movie](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/); and the cloud among the stars, taken from Earth (`crab-telescope`). That last one is infrared (2MASS) and brightened: in a small telescope, the cloud is a much fainter gray smudge. The maybe-planet has none, because nobody has seen it.
- **Wow:** the pulsar itself (`src/galaxy/pulsar.ts`, `crabModels.ts`): cracks of light, the lines of its magnet, two sweeping beams, two crooked jets, and ripples that roll outward. He is inside the cloud, so it is all around him (`crabSky.ts`).
- **Safe light:** the real one would flash far too quickly. Here one turn takes 11 seconds, 18 on the station, and a notch of the puzzle's beam almost half a second. Brightness changes softly, never on the whole screen, and everything slows down for anyone who wants less motion. Heart says out loud that it is slowed down.
- **The painted planet** (`src/galaxy/diamond.ts`) has air [a million times thicker than ours](https://www.cam.ac.uk/research/news/habitable-planets-could-exist-around-pulsars), which would keep it warm. Its moon is one diamond, like the [planet at another pulsar](https://www.mpg.de/4406441/diamond-planet), and throws rainbows on the clouds. A round station floats behind it.
- **The old station** (`src/galaxy/oldStation.ts`): somebody built it and left long ago. There are only signs of them: doors that are too low and wide for us, writing that nobody can read, and a star compass that still works. A beam comes by every nine seconds. **Beamcaps** open up for it: they eat light, as [some black molds might](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0000457). **Flumbrellas** fold up until it is gone. They mix a frilled lizard, a cuttlefish, a sea urchin and a mantis shrimp. The real half asks whether an animal can live out in space, and answers with water bears, which [lived through 12 days in open space](https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Research/Tiny_animals_survive_exposure_to_space).
- **Puzzle: the lighthouse.** See `DESIGN.md`.
- **Needs** the jar from Betelgeuse.

### 7. Sagittarius A*

- **We know:** it weighs as much as [four million Suns](https://www.eso.org/public/news/eso2208-eht-mw/). It is dark, and the famous picture shows its shadow with glowing gas around it. The star S2 goes around it every [16 years, and got up to almost 3% of the speed of light](https://www.eso.org/public/news/eso1825/). Gas around it [flares up five or six times a day](https://science.nasa.gov/missions/webb/webb-reveals-rapid-fire-light-show-from-milky-ways-central-black-hole/). Time runs slower close to a black hole: in [NASA's calculation](https://science.nasa.gov/universe/black-holes/new-nasa-black-hole-visualization-takes-viewers-beyond-the-brink/), someone who flies close for 6 hours comes back 36 minutes younger than her friends. Black holes [do not suck everything in](https://science.nasa.gov/universe/black-holes/).
- **Scientists think:** the strange "G objects" near it, which look like clouds and move like stars, [could be pairs of stars](https://www.eso.org/public/news/eso2418/) that are merging.
- **Nobody knows:** what is inside.
- **Real picture:** from [eight telescopes](https://www.eso.org/public/news/eso2208-eht-mw/) that worked together as one as big as Earth.
- **Real pictures, four in the game:** the black hole itself, from the [Event Horizon Telescope](https://www.eso.org/public/images/eso2208-eht-mwa/) (`sagittariusA-picture`), the glowing middle of our galaxy from [Spitzer](https://science.nasa.gov/photojournal/the-milky-way-center-aglow-with-dust/) (`sagittariusA-heavy`), the stars around the black hole from [Webb](https://esawebb.org/images/weic2617f/) (`sagittariusA-tracks`), and two moments from [Webb's nine-hour recording](https://science.nasa.gov/asset/webb/infrared-flickers-and-flares-from-sagittarius-a/), before and during a flash (`sagittariusA-flash`). The star S2 (`sagittariusA-race`) has none: no allowed source has a picture that points it out.
- **Wow:** time itself slows down. Also, everything in our galaxy goes around this.
- **Planets:** none are known. Scientists [found a young pair of stars](https://www.eso.org/public/news/eso2418/) near it, and think that planets could be there too. So the real side shows one planet as a "maybe", and the ship paints something else in its place.
- **The painted side** (`src/galaxy/farStation.ts`) is a golden station that somebody left. Three ideas, each with a source: the glowing gas [could warm a planet like a sun](https://www.technologyreview.com/2019/10/09/132702/could-a-habitable-planet-orbit-a-supermassive-black-hole/) (only if it were much calmer than around the black holes we see), dropping things in [could give energy](https://www.gla.ac.uk/news/headline_727690_en.html) (Roger Penrose's idea), and old, clever beings [could be asleep](https://arxiv.org/abs/1705.03394) until space is colder.
- **The deck** (`src/galaxy/goldenStation.ts`) is built from the same parts (`goldenParts.ts`), so it matches the station he saw from space. Nobody is there, only signs of them: a door with three handles, steps that are too tall, and a glove with seven fingers. One of two clocks goes down on a rope and ticks slower. A lamp sends light once around the black hole, and it comes back as his golden echo. The glove throws a ball around it and catches it again.
- **The black hole** (`src/galaxy/blackHole.ts`) bends light the way a real one does. Every way the light can take is worked out once and looked up later, so it is one flat picture and cheap to draw. The colors follow NASA's pictures.
- **It is not scary:** Heart says that it does not suck everything in, and that he could fly around it.
- **Puzzle: echo helpers.** Light can [go around a black hole](https://science.nasa.gov/universe/black-holes/anatomy/) before it flies on. So here he sees himself from a moment ago, and holds gates open for himself. See `DESIGN.md`. An echo of light from a black hole [has not been caught yet](https://arxiv.org/abs/2406.04176), and Heart says so at the end.
- **After the jar: the duck** (`src/finale/`). He drops a rubber duck with a clock and a camera into the black hole. It starts by itself after the first win, and "Drop the duck!" at the black hole plays it again. It takes about two minutes, and he only taps once. Heart says that this part is worked out with math, because no picture can get out.
  - From the ship, the duck gets slower, redder and darker, and never seems to get in. Through its camera, nothing stops: it goes through the edge without a bump, and has [12.8 seconds left](https://science.nasa.gov/universe/black-holes/new-nasa-black-hole-visualization-takes-viewers-beyond-the-brink/), shown in slow motion.
  - The clock stops to explain why its feet are pulled harder. Everything big pulls harder up close, Earth too, but there [the difference is much too small to feel](https://daily.jstor.org/spaghettification-how-black-holes-stretch-objects-into-oblivion).
  - The bent light (`bentLight.ts`, `closeHole.ts`) is real math for any distance, even inside. Not to scale: how early the duck gets long, how slowly it gets dark, the arrows, and Earth.
  - The cues in `duckCues.ts` fit the recordings. A test complains if a new recording is too long for its place.
  - **The flight home** (`src/finale/flightHome.ts`, route `flightHome`): after the duck he taps "Fly home!", or stays. Once around the black hole, past the stars he visited, the farthest first, while his jars light up one after another. Then our Sun, Earth, and a hill at night. He taps, and a light flies out of each jar to its star, and Heart tells how old their light is. No clocks: the duck has shown slow time already, and the warp drive is made up, so realistic times would mean nothing. What is said is in `src/content/homeLines.ts`, and when, in `homeCues.ts`. A test checks that the recordings fit.
  - **Then the map of the planets** (`src/travel/puzzleTour.ts`, `isHome` on the route `map`): Heart says that every puzzle can be played again, for two or three stars, and shows the little stars under the names. Then she shows the button to the other stars, because their puzzles can be played again, too.
- **Left out:** "almost 3% of the speed of light" for S2. ESO's own speed in the same text gives a bit over 2%, so he hears that it could fly around the Earth in six seconds (our own calculation from 25 million kilometers per hour).
- **Built.** It needs the jar from the Crab.

## Side trips

These reuse a puzzle the game has, or have none. Nobody has decided if we want them.

### HD 189733 b, the glass storm

- **We know:** it is [deep blue](https://www.nasa.gov/news-release/nasa-hubble-finds-a-true-blue-planet/), but not from water. Hubble measured the color. It smells of [rotten eggs](https://hub.jhu.edu/2024/07/08/rotten-egg-exoplanet-hydrogen-sulfide/): Webb found that gas.
- **Scientists think:** the blue comes from tiny drops of glass, which may rain sideways in a wind of 4,500 miles per hour.
- **Nobody knows:** what is under the clouds.
- **Wow:** sideways glass rain. **Picture:** none.
- **What he does:** the balloon ride from Venus, with glass gusts.

### HR 8799, the real family photo

- **We know:** four giant planets, each bigger than Jupiter, around a [young star](https://science.nasa.gov/missions/webb/nasas-webb-images-young-giant-exoplanets-detects-carbon-dioxide/) of about 30 million years. Webb found carbon dioxide on them.
- **Scientists think:** they formed the way Jupiter did.
- **Nobody knows:** if they have moons, or what their clouds look like close up.
- **Picture:** the best there is. [Webb's](https://www.esa.int/ESA_Multimedia/Images/2025/03/HR_8799_System_NIRCam_image) shows all four (colors added), and a [short movie](https://news.northwestern.edu/stories/2023/01/watch-distant-worlds-dance-around-their-sun/) shows them move over 12 years. The computer filled in the frames between the real pictures.
- **Wow:** those dots are real planets around another star.
- **What he does:** covers the star so that the planets show up, as the telescope did. A small thing to try, not a puzzle.

### PSR J2322-2650 b, the lemon planet

- **We know:** it weighs about as much as Jupiter and goes around a tiny dead star in [7.8 hours](https://science.nasa.gov/missions/webb/nasas-webb-observes-exoplanet-whose-composition-defies-explanation/). The star's pull stretches it like a lemon. Webb found carbon in its air, which nobody expected.
- **Scientists think:** it has clouds of soot, which may turn into diamonds deep down.
- **Nobody knows:** how it formed. The scientists were baffled.
- **Wow:** a lemon in space. **Picture:** none.
- **What he does:** the diamond wheel from Uranus, inside a lemon.

### Wolf-Rayet 140, the tree rings

- **We know:** two huge stars pass close to each other [every eight years](https://science.nasa.gov/missions/webb/webb-watches-carbon-rich-dust-shells-form-expand-in-star-system/), and each time they puff out a shell of dust. Webb saw 17, one inside the other. They fly out at 1,600 miles per second.
- **Scientists think:** one star will explode or turn into a black hole. Nobody can say which.
- **Nobody knows:** how many faint shells there are farther out.
- **Picture:** [a real one](https://science.nasa.gov/asset/webb/wolf-rayet-140-miri/), in heat light with colors added.
- **Wow:** he can count the rings, and work out how old they are. **What he does:** exactly that.

### Cygnus X-1, the hungry black hole

- **We know:** a black hole that weighs [21 Suns](https://arxiv.org/abs/2102.09091) goes around a huge blue star every 5.6 days, and [pulls gas off it](https://chandra.harvard.edu/photo/2011/cygx1/). It spins almost as fast as anything can.
- **Scientists think:** big stars must blow less stuff away over their lives than they had expected, or this hole could not be so heavy.
- **Nobody knows:** what is inside.
- **Picture:** only a dot, in X-rays. **Wow:** Stephen Hawking [lost a bet](https://www.astronomy.com/science/cygnus-x-1-the-black-hole-that-started-it-all/) about it.
- **What he does:** if we want a puzzle here one day, **slow clocks**: the closer to the hole, the slower a robot's clock ticks, and three robots must arrive together.

## In reserve

- **PDS 70:** baby planets, still growing. One has a ring of dust with enough in it for [up to three moons](https://www.eso.org/public/news/eso2111/) like ours, and the picture is real. A third planet, PDS 70 e, was [announced in December 2026](https://www.cosmos.esa.int/web/gaia/dr4-exoplanets). An earlier claim, PDS 70 d, may only be [a clump of dust](https://arxiv.org/abs/2606.26381). Good for a "build a planet" idea. Puzzle: sweep up dust in the right order.
- **WASP-12 b:** pulled into the [shape of a football](https://science.nasa.gov/missions/hubble/hubble-finds-star-eating-a-planet), with gas spilling onto its star. NASA said in 2010 that it had 10 million years left. A later team says [3 million](https://www.princeton.edu/news/2020/01/07/planet-wasp-12b-death-spiral-say-scientists). Its shape is too much like the lemon's. Puzzle: catch the gas before the star does.
- **SS 433:** two jets at a [quarter of the speed of light](https://spaceflightnow.com/news/n0410/28corkscrew/). They wobble like a spinning top every 162 days and draw a corkscrew, which shows in a real radio picture. Hard to visit. Puzzle: aim a wobbling sprinkler.

Looked at and left out: Sirius, Algol, Eta Carinae, Kepler-90, Kepler-51, TOI-178, HD 110067, PSR B1257+12, WASP-76, K2-141, SIMP 0136 and T Coronae Borealis. Each is good, but something above does the same thing better. Two to remember:

- **T Coronae Borealis** is due to [flare up](https://science.nasa.gov/svs/t-coronae-borealis-nova-animations/) as a nova, about once every 80 years. As far as I could find, it had not by December 2026. When it does, he can see it in the real sky for a few days. That is worth a surprise in the game.
- **SIMP 0136** is a world [without any star](https://science.nasa.gov/missions/webb/nasas-webb-exposes-complex-atmosphere-of-starless-super-jupiter/), only 20 light-years away. It may not be a planet, though.

## Claims to stay away from

| Claim | Why |
|---|---|
| A planet around Alpha Centauri A | Seen once. I found no result from the 2026 tries |
| Proxima c | Disputed since 2022. The newest Gaia data shows [a hint](https://arxiv.org/abs/2612.03619), not proof. (One NASA page says that Proxima has three confirmed planets. The archive has two) |
| Air or water on TRAPPIST-1 e | Not known either way |
| Life on K2-18 b | The signal is weak, and [other teams disagree](https://arxiv.org/abs/2501.18477) |
| Iron rain on WASP-76 b | The first team only [suspected](https://www.eso.org/public/news/eso2005/) it, and [others could not reproduce](https://arxiv.org/abs/2109.00163) it that way |
| A diamond planet at 55 Cancri | No current support found |

**Facts here go out of date faster than for our own planets.** Two planets in this list were announced in 2026 alone. Each fact needs a `checked` date in its place file, and somebody has to look again about once a year.

---

# Part 2: The plan

The stops and the rules at the top are decided. Everything else here is a proposal.

## The way through

| Stop | New puzzle |
|---|---|
| Ruins | A session of its own. He earns the warp drive |
| 1. Alpha Centauri | Flare shelter. Built |
| 2. TRAPPIST-1 | Planet drums. Built |
| 3. 55 Cancri | The floor is lava. Built |
| 4. Kepler-16 | Two shadows. Built |
| 5. Betelgeuse | Star furnace. Built |
| 6. Crab pulsar | The lighthouse. Built |
| 7. Sagittarius A* | Echo helpers. Built |

**What he wins (proposed):** a jar of that star's light. It is made up, looks different for every star, and stands on a shelf in the ship. The ship drinks some of it to jump to the next stars. It is the same small thing to build at every stop, and he can collect all seven.

- **Always farther.** 4, 40, 41, 245, 650, 6,500 and 27,000 light-years. The order teaches the distances by itself.
- **From home, and for each jump.** All other distances in this document are from Earth. The jumps are our own calculation, from where each star is in the sky and how far away it is. The game works them out by itself (`src/galaxy/distance.ts`):

| Stop | Light-years from home | This jump | Direction | Up or down |
|---|---|---|---|---|
| 1. Alpha Centauri | 4 | 4 | 316° | -1° |
| 2. TRAPPIST-1 | 40 | 42 | 70° | -57° |
| 3. 55 Cancri | 41 | 77 | 197° | 38° |
| 4. Kepler-16 | 245 | 250 | 83° | 17° |
| 5. Betelgeuse | 650 | 800 | 200° | -9° |
| 6. Crab pulsar | 6,500 | 5,900 | 185° | -6° |
| 7. Sagittarius A* | 27,000 | 33,000 | 0° | 0° |

Direction is for a map seen from above, with our Sun in the middle: 0° points at the center of the galaxy, and it counts counterclockwise. If he goes to 55 Cancri before TRAPPIST-1, that first jump is 43, and Kepler-16 is then 240 away. Betelgeuse's distance is uncertain: at 550 light-years, the jump is only 700, and at 700 it is 850. The Crab is almost exactly the opposite way from Sagittarius A*, so the last jump goes back past our Sun.

- **It splits once.** After Alpha Centauri he can go to TRAPPIST-1 or 55 Cancri first, and needs both for Kepler-16, as with Mars and Venus.
- **Side trips open** as soon as he can jump that far. They are never needed.

**Weak spot:** the jars are only keys. They do not help him anywhere else, as the super-cold camera does.

## The puzzles, next to the ones there are

| New puzzle | What he has to think about | Closest one now, and the difference | Borrowed from |
|---|---|---|---|
| Flare shelter | How odd shapes fit together | None. The first one where he builds a whole thing out of pieces. **Built** | Packing puzzles |
| Star mobile | Heavy and light, near and far | None | Seesaws and hanging mobiles |
| Flare ferry | What to carry first, and who can't be left alone together | Rover route: he plans steps there too, but about places | River-crossing riddles |
| Planet drums | Patterns in numbers, by ear and eye | Be a detective: that one is about lines and places. **Built** | Mastermind |
| The floor is lava | A way that never crosses itself | Rover route: there the ground stays, and he plans moves blind. **Built** | One-line puzzles, melting-ice games |
| Two shadows | Shapes in 3D | Flare shelter: he builds there too, but flat | Shadow puzzles, building blocks |
| Star furnace | Keeping space free while pieces join | Diamond wheel: things slide there too, but never join | 2048 and Threes |
| The lighthouse | Where to be at which moment | Flyby: there he plans pictures, and nothing can catch him | Turn-based sneaking games |
| Echo helpers | Working together with himself | None. **Built** | Games with recorded helpers |

What each star could add:

| Puzzle | One star | Two stars, five levels | Three stars, seven levels |
|---|---|---|---|
| Flare shelter | Fit the pieces | He turns them, and one is too many | He also flips them over |
| Star mobile | One bar | A bar that hangs from another bar | Things he has to weigh first |
| Flare ferry | Three passengers | Bigger ones that need two seats | A guard who keeps the peace |
| Planet drums | One planet, then two | Three, and flares that hide some beats | A circle that is only a spot on the star, and four planets |
| The floor is lava | Single stones | Stones that hold twice | Jets that push him one stone on |
| Two shadows | Few blocks, simple pictures | Fewer blocks than he would like | One sun moves, so three pictures |
| Star furnace | Make carbon | Make silicon, with iron in the way | Make iron at the right place, then boom |
| The lighthouse | One beam | Two beams | Walls that he pushes, to hide behind |
| Echo helpers | One echo and one gate, then two | Gates that need him and his echo at the same time | Two echoes, one behind the other |

**Risks:**

- **Star furnace is the riskiest for "random clicking must fail".** Swiping at random gets surprisingly far in games like it. It needs a move limit, and the pretend players have to prove it.
- **Planet drums** works without sound too, because every beat is also a circle on the wheel. It is the most like schoolwork (it is really counting in twos and threes), so it has animals that drum, and a party after every song.
- **Echo helpers** is the hardest to explain to a child who doesn't read. Try it on him early.
- **Two shadows** needs fingers on 3D blocks on a tablet. Try that first.

### Alpha Centauri's puzzle

**Flare shelter.** The shell walkers, made-up animals on Proxima b, stand between him and the red star. Before the star flares up, he fills a frame with odd-shaped pieces, so that no hole is left. Every piece he puts in brings the flare closer, and taking one off sends it back. Its rules and numbers are in [DESIGN.md](DESIGN.md#mini-games).

- In the game it is called a shield, not a roof. On the edge between day and night the light comes from the side.
- Real: Proxima has big flares. The team that watched it says its planets get hit [at least once a day](https://www.colorado.edu/today/2021/04/21/proxima-flare). That is an estimate from 40 hours, so it starts with "Scientists think".
- Weak: it teaches less than the star mobile would.

Two ideas were not picked, and could fit another stop. In a rough simulation, not in the repo, pretend players had three tries for each board of the mobile:

- **Star mobile.** He hangs stars and planets on a bar so that it stays level. Two stars really do go around a balance point like that. It is close to schoolwork. Someone who learns from every tilt won 86% of the first boards and 42% of the last ones, and guessing won 37% and 0.5%.
- **Flare ferry.** He carries animals to the dark side, and some can't be left alone together. A lot to remember, and little science. Guessing, but never making a mistake that he can see, won 19% of the first boards and 0.5% of the last.

### Long shadows, an idea not used

First meant for Alpha Centauri, and then for Kepler-16, where the user picked two shadows after trying a demo of each. He plants seeds on a small board: flowers need light, shy animals need shade, and trees throw long shadows but need light themselves. He has to picture the shadows before he presses "Grow!". Later, ice melts only in the light, for thirsty plants.

- With two suns, every tree would throw two shadows, and only where they cross is it really dark.
- On the harder gardens of a rough simulation with one sun, random planting won about 13% of the first ones, 2% of the third, and 0.1% of the hardest, for each try.
- Weak: it looks a bit like the mirrors. Kepler-16 has two shadows now, so don't use this one as well.

## Real or made up, when most is made up

Badges alone will not do it. A six-year-old remembers the picture and the story, and forgets the badge. The proposal is to make the two halves look, sound and feel different:

1. **First the telescope, then the curtain.** When he arrives he sees what people really have: a dot, a dimming line or a real picture. Heart tells him what we know. Then he taps "Let's imagine!", a pink curtain closes and opens, and the gray planets are painted. A pink edge stays on the screen as long as he imagines. "What we know" flips back, behind a green curtain.
2. **Two halves on every card** in the made-up world. (The painted planets only have the imagined half, because the real one is a flip away.) "We know: one side always faces the star" on top, and "Made up: shadow mice live where the Sun always sets" below. Every invention has to hang on a real fact, and a test can check that each made-up fact names one.
3. **Two voices.** Heart for real, the warp ship for made up, never swapped. He can hear the difference without reading. The ship's voice is deep and jolly.
4. **Say once that it is imagined.** The curtain, the pink edge, the badge in the title and the ship's voice do that. After that, the ship just says how it is, without "what if" or "maybe", and the cards of the planets have no badge. Every one of these things comes from an idea that scientists really have. He can ask "Could it be?", and then Heart tells him about that idea, with the "Scientists think" badge. A test checks both. In the made-up world itself, invent plants, creatures and machines. Nowhere invent plain things that sound true, such as a mountain with a height, or a moon with a name.
5. **Real or made up?** At Alpha Centauri, before he leaves, he sorts three cards into two boxes. Nothing to lose. It is the only way we find out whether the rest works.

**After Alpha Centauri, go easy on it.** The user wants it said much less often from then on, because he gets the idea. Later stops keep the curtain, the pink edge, the ship's voice, “Let's imagine!” on the button that flips, and one badge above the painted planets. They leave out `cards`, and then the made-up world has no badges and no sorting. Nobody says “made up”, “imagine” or “pretend” there, not even the ship (`stops.test.ts` checks). “Warp is made up” only shows on the first jump. What is real still has its badge, and “Scientists think” is still said out loud.

**Photos at a stop show only what we know.** The user decided this on 2026-12-28. A `photo` shows the real thing itself, or the telescope or dish that the fact is about, so most facts have none, and that is fine. Nothing behind the curtain has a picture, not even at "Could it be?", and `photos.test.ts` checks that. No stand-ins from closer to home either, such as a lava lake in Hawaii for a planet that nobody has seen. Alpha Centauri has its two big stars and Proxima. Webb's picture of the maybe-planet is left out on purpose: it is a blurry red ring that says nothing without its labels. 55 Cancri has its two stars in one infrared picture, and a radio dish like the one that sent the message. TRAPPIST-1 has its star as one orange dot, and the Webb telescope, which felt how warm planet c is. Kepler-16 has both suns in one dot, and the Kepler telescope that found the planet.

**A moving drawing can show how people found out.** `drawing` on a fact pops up where a photo would, and it says "Drawing". There are two (`src/places/drawing.ts`): the star `dims` when a planet goes past it (Janssen, and the seven of TRAPPIST-1), and it `wobbles` when a planet tugs on it (Proxima b). Both show far more than really happens, so the `note` says so. The fact itself has to explain it out loud. With reduced motion they stand still at the moment that matters.

**Real pictures** exist for HR 8799, Betelgeuse, Wolf-Rayet 140, the Crab, Sagittarius A* and PDS 70. They belong before the curtain. Two things need care:

- The photo rules in `DESIGN.md` allow NASA, ESA, USGS and JAXA. Betelgeuse and Sagittarius A* need ESO, which allows [use in games with a visible credit](https://www.eso.org/public/outreach/copyright/). Its page does not mention the black hole picture by name, so check that one's own credit line first.
- Nearly all have colors that were added, so each needs a `note`.

## The galaxy map

**The problem:** Betelgeuse is less than 1% of the galaxy's width away from us. On a true map, the first five stops and the Sun are one single dot.

### Decided: how it looks

![The chosen map, with Sagittarius A* at the top and our Sun near the middle](galaxy-map.svg)

The user picked this drawing. It shows our side of the disk from above. The way winds around our Sun, goes out to the Crab, and then comes back past the Sun to Sagittarius A*. Every jump shows both distances, as the warp does. No game code draws it yet.

The picture is 390 wide and 590 tall, and y goes down:

| Stop | x, y |
|---|---|
| Our Sun | 195, 338 |
| 1. Alpha Centauri | 212, 321 |
| 2. TRAPPIST-1 | 138, 317 |
| 3. 55 Cancri | 213, 397 |
| 4. Kepler-16 | 104, 326 |
| 5. Betelgeuse | 232, 442 |
| 6. Crab pulsar | 208, 506 |
| 7. Sagittarius A* | 195, 70 |

- **Where they come from:** a star that is d light-years from home is `38 * log10(d) + 0.0037 * d` away from our Sun on the picture. Its direction is the one in the table under [The way through](#the-way-through), counted counterclockwise from straight up. So stars close to us are spread out, and far ones are nearly to scale.
- **The way bends** because each jump is a straight line in space, put through the same formula.
- **Real:** the directions, which stop is nearer or farther, and the arms. Stops 1 to 5 are in our own Orion Arm, and the [Crab](https://en.wikipedia.org/wiki/Crab_Nebula) is in the next one out, the Perseus Arm.
- **Not real:** the spacing, and the shapes and widths of the arms, which are drawn by hand. Height above or below the disk is left out, and TRAPPIST-1 is mostly below it.
- **"Scientists think":** nobody has seen the galaxy from outside. The map also has to say that it is not to scale.

Not decided yet:

- **Start at the true scale, then zoom in?** There, the Sun and stops 1 to 5 are one dot. Without that, he may think the first five stops cover half the galaxy.
- **Only on the real map, or on the easy one too?** One suggestion: only on the real map, and the easy map stays a simple page of stops.

### How the two maps could work

**Older proposal: keep the two maps, and give each a galaxy half.** The drawing above replaces step 5 here. The rest is still only a proposal.

- **Easy map:** a button flies out from our solar system to a new page of stars, close together, with a line showing the way. It works as the map does now: tap to go, stars and check marks under the names.
- **Real map:** a **zoom out** button. Each press shows ten times as much, or a bit more:

| Step | Shows | What he notices |
|---|---|---|
| 1 | The Sun to Voyager 1 | The map he knows |
| 2 | Alpha Centauri | All our planets are now one dot |
| 3 | TRAPPIST-1, 55 Cancri, Kepler-16 | Alpha Centauri has moved right next to us |
| 4 | Betelgeuse to the Crab | The nearest stars are one dot |
| 5 | The whole galaxy, 100,000 light-years | Almost everywhere he has been is one dot |

- **Something he can picture:** if the solar system out to Neptune were as small as a **quarter**, the next star would be a **football field** away, and Sagittarius A* about **430 miles**. (Our own calculation: 25.5 meters for each light-year.)
- **Light as a messenger:** "The light you see from there left 245 years ago." That is true, and more fun than a number of miles.
- **The galaxy picture is a drawing too.** Nobody has been outside to take a photo, so scientists [draw it](https://www.jpl.nasa.gov/images/pia10748-our-milky-way-gets-a-makeover-artist-concept) from what they measure. It gets "Scientists think", and Heart says why.

A single map with one long zoom from the Moon to the galaxy would be more beautiful, but it means rebuilding both maps. Not worth it now.

## A reason to go

Exploring is enough to start with. If a story comes later, these were the ideas: follow a trail of signs that somebody left, bring lost aliens home, or relight dark beacons across the galaxy. The first fits best with ruins where nobody is left.

## How a stop is built

He goes through the same steps at every star:

1. **The page of stars** (`starsPage.ts`), and the **warp** (`warp.ts`) with both distances.
2. **What is real** (`stopScreen.ts`). He taps every star and planet and hears one true thing after the other. Then the pink "Let's imagine!" button shows up.
3. **The same planets, painted** (`stopScreen.ts` with `isPainted`), behind the pink curtain. Every planet that nobody has seen gets a look, and two or three things about it from the ship. The stars stay as they are. "What we know" flips back. One planet has a made-up world on it, and a button that goes there.
4. **The made-up world** (`imaginedScreen.ts`). There are three things to tap. Each card starts with a real half, told by Heart, and "Let's imagine!" adds the made-up half, told by the ship.
5. **The puzzle,** and the jar of starlight. It can only be reached from the made-up world.
6. **Real or made up?** (`sortCards.ts`), only at Alpha Centauri. After his first win he sorts three cards. A wrong answer only gets the right one read out. Then "Where next?" lights up, and he can come back for more stars.

To add a stop:

1. Write `src/content/<stop>.ts` like `alphaCentauri.ts`, and add it to `StopId` and `stops` in `src/content/stops.ts`. The type checker then lists what else is missing. Every fact is `known` or `think`, with a source and the date somebody checked it. A planet that nobody has seen looks gray with lines (`unseen`). One that nobody is sure of can be seen through (`maybe`).
2. Give its star on the page of stars its own id (`ON_THE_PAGE` in `src/galaxy/starsPage.ts`). It is a locked "???" until then.
3. `lightYears` and `direction` say where it is (from the table under [The way through](#the-way-through)), and the warp shows both distances from them. `requires` lists the prizes he needs besides the warp drive, such as `starlight('alphaCentauri').reward`.
4. Fill in `imagined.planets`: one painted planet for every planet that nobody has seen, with the same id. Its look is a model in `src/galaxy/paintedPlanets.ts`. Give it two or three `wonders`. The ship says each one as if it were so, and each has an `idea` with a source: what scientists really think, and what they are not sure of. Look the ideas up, do not make them up. `on` names the planet with the made-up world.
5. Fill in the rest of `imagined`: the ship's words, three things with a `real` and a `pretend` half, and the puzzle's rules. Leave out `cards`. Build the world for it like `shoreWorld` in `shore.ts`, and add it to `WORLDS` in `imaginedScreen.ts`. The ids of the things are the same in both.
6. Give the puzzle a kind in `src/content/stops.ts` and a line in `stopPuzzle` (`src/minigames/puzzles.ts`). Its screen gets the stop, the rules and the number of stars. Stars, long runs and the prize panel work as they do for planets.
7. Pick the color of its jar in `src/content/starlight.ts`.
8. Run `npm run voices`. What the ship says always comes from `ship(...)` in `src/content/galaxyLines.ts`, so its bubble is pink and its voice is the right one. `stops.test.ts` checks sources, "Scientists think", and that Heart never tells anything made up.

`src/galaxy/unlock.ts` has the one check for the warp drive. `realStars.ts` has the first two steps of the real distances. Try a stop without playing the whole game: `tools/page/start.ts` has a choice for it.

## What to build first

1. **The ruins.** Without them there is no warp drive. Built.
2. **Alpha Centauri, complete,** with the easy star map and zoom steps 1 and 2. It is the test for everything: telescope, curtain, two voices. Built.
3. **Watch him play it.** Which puzzles he goes back to should decide which ones come next.
4. **Two small demos for the phone: two shadows, and the floor is lava.** If one is no fun, we find out before building a world around it.
5. **Then one at a time:** TRAPPIST-1, 55 Cancri, Kepler-16, Betelgeuse, the Crab, Sagittarius A*.

## Weak spots in the plan as a whole

- **It is big.** Each new puzzle in our solar system took a session of its own and many rounds of fixing. Seven more is as much again.
- **Real facts are thin.** Saturn has seven good facts with pictures. For Kepler-16 there are seven from good sources, and no picture of the planet. Without the photo hunt, landing and digging, a stop is also shorter than a planet, and more depends on its one puzzle.
- **Only three of the seven main stops have a known planet with ground.** Kepler-16, Betelgeuse, the Crab and Sagittarius A* need an invented place for the puzzle.
- **He is six and a half now.** The last stops may come a year or more from now, so their puzzles can be harder than today's, and should not be designed yet.

## Not checked

- No child has tried a puzzle yet. The flare shelter, the planet drums, the floor is lava, the two shadows and the lighthouse have pretend players in their tests. Long shadows, the star mobile and the flare ferry only had rough simulations that are not in the repo.
- Webb was going to look for the planet at Alpha Centauri A [again in August 2026](https://en.wikipedia.org/wiki/Alpha_Centauri_Ab). I found no result.
- The pictures were found through their official pages. Nobody has looked at each one to see if it is clear enough for a photo card.
- Some sources are news pages or preprints and not the final papers: SS 433 (a reprint of the observatory's own release), 55 Cancri in 2026, and Proxima c. Hawking's bet and the sunset-ring idea come from magazine and society pages.
- The Johns Hopkins page about rotten eggs on HD 189733 b blocks automatic readers. Only its search summary was read.
- Cygnus X-1's 21 Suns are from the paper's own summary. Its distance, 7,200 light-years, is that paper's 2.22 kiloparsecs turned into light-years.
