import {
	createVeneer,
	createBootstrapPlugins,
	createTooltipPlugin,
	createPopoverPlugin,
	createCopierPlugin,
} from '@src/browser'
import { Showcase } from './Showcase.js'

new Showcase(document).start()
createVeneer(document, {
	plugins: [
		...createBootstrapPlugins(),
		createTooltipPlugin({ boot: true }),
		createPopoverPlugin({ boot: true }),
		createCopierPlugin(),
	],
})
window.addEventListener('pagehide', () => createVeneer(document).destroy(), { once: true })
