// Records every line in the game with Kokoro, which runs on this computer.
// Only new or changed lines are recorded. Run it from the project folder: npm run voices
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import { KokoroTTS } from 'kokoro-js'

const OUT = 'src/narration/voice'
const LOG = join(OUT, 'recorded.json')
const RATE = 24000
/** Kokoro leaves silence around every clip. Cut it from the front, then flip and cut the back. */
const CUT = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse'

/** How loud every line should be, in LUFS. */
const LOUDNESS = -18

const VOICE = 'af_heart'
const SPEED = 0.87
/** Made-up things are told by the alien: the same voice, but smaller and sillier. */
const ALIEN_PITCH = 1.4
/** The warp ship: a deep, jolly voice. Changing it here records all its lines again. */
const SHIP = { voice: 'am_santa', speed: 1.1, pitch: 0.88 }

/** Words Kokoro reads wrong, spelled the way they sound. To record a line again after a change here, take it out of recorded.json. */
const SOUNDS_LIKE = {
  Io: 'Ioh',
  Pele: 'Pellay',
  Hooray: 'Hurray',
  Mimas: 'Mymus',
  Iapetus: 'Eye-appitus',
  Helios: 'Heelios',
  Uranus: 'Yurunus',
  Ariel: 'Airiel',
  Oberon: 'Ohberon',
  Charon: 'Sharon',
  Kuiper: 'Kyper',
  Kerberos: 'Curberoce',
  // It spells Shh out, letter by letter. Twice makes one long sound.
  Shh: 'Schh schh',
}
const MISREAD = new RegExp(`\\b(${Object.keys(SOUNDS_LIKE).join('|')})\\b`, 'g')

/**
 * No spelling fixes "Ta-da", which came out as two separate words, so these are Kokoro's own sounds.
 * Don't repeat the ɑː to make it longer: that adds a "wuh" at the end.
 * The ship's "Ta-da!" (ship-there.mp3) was joined by hand to get a longer "dah": the "ta" and the rest at speed 1.1,
 * the "dah" from 'tədˈɑːː' at speed 0.7. Recording that line again gives a shorter "dah".
 */
const TA_DA = { wrong: 'tˈɑːdˈɑː', right: 'tədˈɑː' }

const work = mkdtempSync(join(tmpdir(), 'voices-'))
const { everyLine, TRUTH } = await loadScript()
const recorded = existsSync(LOG) ? JSON.parse(readFileSync(LOG, 'utf8')) : {}
const jobs = everyLine().map((line) => ({
  line,
  entry: { text: line.text, ...(line.by === 'ship' ? SHIP : { voice: VOICE, speed: SPEED, pitch: line.level === 'madeUp' ? ALIEN_PITCH : 1 }) },
}))
const todo = jobs.filter(
  ({ line, entry }) => JSON.stringify(recorded[line.id]) !== JSON.stringify(entry) || !existsSync(join(OUT, `${line.id}.mp3`)),
)
console.log(`${todo.length} of ${jobs.length} lines to record`)

if (todo.length) {
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })
  fixTaDa(tts)
  for (const { line, entry } of todo) {
    await record(tts, line, entry)
    recorded[line.id] = entry
    writeFileSync(LOG, JSON.stringify(recorded, null, 2) + '\n')
    console.log(line.id)
  }
}
forgetOldLines()
rmSync(work, { recursive: true })

/** Removes recordings of lines the game no longer has. */
function forgetOldLines() {
  const wanted = new Set(jobs.map(({ line }) => line.id))
  for (const id of Object.keys(recorded).filter((id) => !wanted.has(id))) {
    rmSync(join(OUT, `${id}.mp3`), { force: true })
    delete recorded[id]
  }
  writeFileSync(LOG, JSON.stringify(recorded, null, 2) + '\n')
}

/** The game's lines are TypeScript, so bundle them into something Node can read. */
async function loadScript() {
  const outfile = join(work, 'script.mjs')
  const contents = `export { everyLine } from './src/content/script'; export { TRUTH } from './src/content/truth'`
  await build({ stdin: { contents, resolveDir: process.cwd() }, bundle: true, format: 'esm', outfile })
  return import(outfile)
}

/** Kokoro turns text into sounds, then the sounds into numbers. This steps in between the two. */
function fixTaDa(tts) {
  const toNumbers = tts.tokenizer
  tts.tokenizer = (sounds, options) => toNumbers(sounds.replace(TA_DA.wrong, TA_DA.right), options)
}

/** Says the whole line at once: Kokoro sounds odd on very short pieces. (It cuts off after about 500 sounds.) */
async function record(tts, line, { voice, speed, pitch }) {
  const words = `${line.level ? TRUTH[line.level].spoken : ''} ${line.text}`.trim().replace(MISREAD, (word) => SOUNDS_LIKE[word])
  const raw = join(work, `${line.id}.wav`)
  await (await tts.generate(words, { voice, speed })).save(raw)
  const squeak = pitch === 1 ? [] : [`asetrate=${RATE * pitch}`, `aresample=${RATE}`]
  const shape = [CUT, CUT, ...squeak].join(',')
  const polish = `${shape},volume=${LOUDNESS - loudnessOf(raw, shape)}dB,alimiter=limit=0.8:level=false`
  const out = join(OUT, `${line.id}.mp3`)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', polish, '-ar', `${RATE}`, '-ac', '1', '-b:a', '64k', out])
}

/** Measured first, then corrected, because one-step leveling leaves short lines too quiet. */
function loudnessOf(file, shape) {
  const { stderr } = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', `${shape},apad=pad_dur=0.4,ebur128`, '-f', 'null', '-'], { encoding: 'utf8' })
  return Number(stderr.slice(stderr.lastIndexOf('Summary:')).match(/I:\s+(-?[\d.]+) LUFS/)[1])
}
