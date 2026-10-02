import { createEngine } from '@src/browser'
import { Showcase } from './Showcase.js'

new Showcase(document).start()
createEngine(document)
window.addEventListener('pagehide', () => createEngine(document).destroy(), { once: true })
