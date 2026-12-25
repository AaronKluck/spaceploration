// Records every line in the game with Kokoro, which runs on this computer.
// Only new or changed lines are recorded. Run it from the project folder: npm run voices
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import { KokoroTTS } from 'kokoro-js'

const OUT = 'src/narration/voice'
const LOG = join(OUT, 'recorded.json')
const RATE = 24000
const PAUSE = `aevalsrc=0:s=${RATE}:d=0.32`
/** Kokoro leaves silence around every clip. Cut it from the front, then flip and cut the back. */
const CUT = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse'
const TRIM = `${CUT},${CUT}`

/** Who says what. `pitch` above 1 sounds smaller and sillier. */
const CAST = {
  guide: { voice: 'bf_emma', speed: 0.95, pitch: 1 },
  scientist: { voice: 'bm_george', speed: 0.95, pitch: 1 },
  alien: { voice: 'bf_emma', speed: 0.9, pitch: 1.4 },
}
const castFor = ({ level }) => (!level ? 'guide' : level === 'madeUp' ? 'alien' : 'scientist')

const work = mkdtempSync(join(tmpdir(), 'voices-'))
const { everyLine, TRUTH } = await loadScript()
const recorded = existsSync(LOG) ? JSON.parse(readFileSync(LOG, 'utf8')) : {}
const jobs = everyLine().map((line) => ({ line, entry: { text: line.text, ...CAST[castFor(line)] } }))
const todo = jobs.filter(
  ({ line, entry }) => JSON.stringify(recorded[line.id]) !== JSON.stringify(entry) || !existsSync(join(OUT, `${line.id}.mp3`)),
)
console.log(`${todo.length} of ${jobs.length} lines to record`)

if (todo.length) {
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })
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

/** One sentence at a time, because Kokoro cuts long text off, then joined with short pauses. */
async function record(tts, line, { voice, speed, pitch }) {
  const words = `${line.level ? TRUTH[line.level].spoken : ''} ${line.text}`.trim()
  const clips = []
  for (const sentence of words.match(/[^.!?]+[.!?]+/g)) {
    const file = join(work, `${line.id}-${clips.length}.wav`)
    const audio = await tts.generate(sentence.trim(), { voice, speed })
    await audio.save(file)
    clips.push(file)
  }
  joinClips(clips, pitch, join(OUT, `${line.id}.mp3`))
}

function joinClips(clips, pitch, out) {
  const inputs = clips.flatMap((file) => ['-i', file])
  const gaps = clips.slice(1).map((_, i) => `${PAUSE}[gap${i}]`)
  const trims = clips.map((_, i) => `[${i}:a]${TRIM}[clip${i}]`)
  const order = clips.map((_, i) => `[clip${i}]${i < clips.length - 1 ? `[gap${i}]` : ''}`).join('')
  const pieces = clips.length * 2 - 1
  const squeak = pitch === 1 ? '' : `,asetrate=${RATE * pitch},aresample=${RATE}`
  const graph = [...trims, ...gaps, `${order}concat=n=${pieces}:v=0:a=1${squeak},loudnorm=I=-17:TP=-2[out]`].join(';')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', graph, '-map', '[out]', '-ar', `${RATE}`, '-ac', '1', '-b:a', '64k', out])
}
