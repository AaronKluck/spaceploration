import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import '../../src/style.css'
import '../../src/galaxy/galaxy.css'
import './demo.css'
import { el } from '../../src/core/dom'
import { run, show } from '../../src/core/engine'
import { lineup } from './lineup'

/** All the ideas for the glimmers next to each other, as a small page of its own, to choose one. */
const problem = (what: unknown) => document.body.append(el('p', { class: 'problem' }, `Something broke: ${what}`))
addEventListener('error', (e) => problem(e.message))
addEventListener('unhandledrejection', (e) => problem(e.reason))
document.querySelector('#sound')!.remove()
document.querySelector('#full')!.remove()
show(lineup)
run()
