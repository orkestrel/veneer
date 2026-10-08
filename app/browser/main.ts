import {
	createVeneer,
	createBootstrapPlugins,
	createTooltipPlugin,
	createPopoverPlugin,
	createCopierPlugin,
	createDragPlugin,
	createFullscreen,
	createFullscreenPlugin,
} from '@src/browser'
import { Showcase } from './Showcase.js'

new Showcase(document).start()
createVeneer(document, {
	plugins: [
		...createBootstrapPlugins(),
		createTooltipPlugin({ boot: true }),
		createPopoverPlugin({ boot: true }),
		createCopierPlugin(),
		createDragPlugin(),
		createFullscreenPlugin(),
	],
})
for (const host of document.querySelectorAll<HTMLElement>('#fullscreen-preview')) {
	const fullscreen = createFullscreen(host, {
		on: {
			change: (event) => {
				const output = host.querySelector('output')
				if (output !== null) output.value = event.detail.active ? 'Fullscreen' : 'Windowed'
			},
		},
	})
	window.addEventListener('pagehide', () => fullscreen.destroy(), { once: true })
}
window.addEventListener('pagehide', () => createVeneer(document).destroy(), { once: true })
