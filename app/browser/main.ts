import {
	createVeneer,
	createWake,
	createWakePlugin,
	createBootstrapPlugins,
	createTooltipPlugin,
	createPopoverPlugin,
	createCopierPlugin,
	createDragPlugin,
	createFullscreen,
	createFullscreenPlugin,
	createSentinel,
	createSentinelPlugin,
	createTimePlugin,
	createSorter,
	createSorterPlugin,
	TIME_EVENTS,
} from '@src/browser'
import { Showcase } from './Showcase.js'

new Showcase(document).start()
for (const section of document.querySelectorAll<HTMLElement>('#relative-time')) {
	const lifetime = new AbortController()
	let count = 0
	section.addEventListener(
		TIME_EVENTS.change,
		() => {
			count += 1
			const output = section.querySelector('output')
			if (output !== null) output.value = `${count} changes`
		},
		{ signal: lifetime.signal },
	)
	window.addEventListener('pagehide', () => lifetime.abort(), { once: true })
}
createVeneer(document, {
	plugins: [
		...createBootstrapPlugins(),
		createTooltipPlugin({ boot: true }),
		createPopoverPlugin({ boot: true }),
		createCopierPlugin(),
		createDragPlugin(),
		createFullscreenPlugin(),
		createTimePlugin(),
		createSentinelPlugin(),
		createSorterPlugin(),
		createWakePlugin(),
	],
})
for (const host of document.querySelectorAll<HTMLElement>('#dispatch-checklist')) {
	const wake = createWake(host, {
		on: {
			change: (event) => {
				const output = host.querySelector('output')
				if (output !== null)
					output.value = event.detail.active ? 'Screen stays on' : 'Screen can sleep'
			},
			error: () => {
				const output = host.querySelector('output')
				if (output !== null) output.value = 'Screen lock refused'
			},
		},
	})
	window.addEventListener('pagehide', () => wake.destroy(), { once: true })
}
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
for (const host of document.querySelectorAll<HTMLFormElement>('form[data-vn-sentinel]')) {
	const sentinel = createSentinel(host, {
		on: {
			dirty: () => {
				const output = host.querySelector('output')
				if (output !== null) output.value = 'Unsaved changes'
			},
			clean: () => {
				const output = host.querySelector('output')
				if (output !== null) output.value = 'All changes saved'
			},
		},
	})
	window.addEventListener('pagehide', () => sentinel.destroy(), { once: true })
}
for (const host of document.querySelectorAll<HTMLTableElement>('table[data-vn-sort]')) {
	const sorter = createSorter(host, {
		on: {
			sort: (event) => {
				const output = host.closest('section')?.querySelector('output')
				const column = host.tHead?.rows[0]?.cells[event.detail.column]?.textContent.trim()
				if (output !== null && output !== undefined)
					output.value =
						event.detail.direction === undefined
							? 'Unsorted'
							: `Sorted by ${column}, ${event.detail.direction}`
			},
		},
	})
	window.addEventListener('pagehide', () => sorter.destroy(), { once: true })
}
window.addEventListener('pagehide', () => createVeneer(document).destroy(), { once: true })
