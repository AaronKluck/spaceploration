/**
 * Puts the game on GitHub Pages: npm run publish-game
 * The `gh-pages` branch only holds what the game needs to run. Each time, it gets one new commit, made from what is on `main`.
 * Anything after `--` is added to the message of that commit.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'vite'

const root = resolve(import.meta.dirname, '..')
const temp = mkdtempSync(join(tmpdir(), 'spaceploration-'))
const site = join(temp, 'site')

function git(args, options = {}) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', ...options }).trim()
}

/** What people play must be the same as what is on `main`. */
function checkIsMain() {
  git(['fetch', '--quiet', 'origin'])
  if (git(['status', '--porcelain'])) throw new Error('Some changes are not committed yet.')
  if (git(['rev-parse', 'HEAD']) !== git(['rev-parse', 'origin/main'])) throw new Error('This is not what is on main at GitHub. Push main first.')
}

async function buildSite() {
  // The page is in a folder of the site, so its links may not start with a slash.
  await build({ root, base: './', logLevel: 'error', build: { outDir: site } })
  // Without this file, GitHub changes some files and leaves out others.
  writeFileSync(join(site, '.nojekyll'), '')
}

/** Makes the commit without switching branches, so nothing in this folder changes. */
function commitSite() {
  const env = { ...process.env, GIT_DIR: git(['rev-parse', '--absolute-git-dir']), GIT_WORK_TREE: site, GIT_INDEX_FILE: join(temp, 'index') }
  git(['add', '--all', '--force', '.'], { cwd: site, env })
  const tree = git(['write-tree'], { cwd: site, env })
  const before = git(['for-each-ref', '--format=%(objectname)', 'refs/remotes/origin/gh-pages'])
  const messages = [`Publish the game from ${git(['rev-parse', '--short', 'HEAD'])}`, ...process.argv.slice(2)]
  return git(['commit-tree', tree, ...(before ? ['-p', before] : []), ...messages.flatMap((text) => ['-m', text])])
}

checkIsMain()
await buildSite()
git(['push', '--quiet', 'origin', `${commitSite()}:refs/heads/gh-pages`])
console.log('Sent to GitHub. The page changes in a minute or two: https://aaronkluck.github.io/spaceploration/')
