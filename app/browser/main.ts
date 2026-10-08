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

{
	const lifetime = new AbortController()
	new Showcase(document).start()
	for (const section of document.querySelectorAll<HTMLElement>('#relative-time')) {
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
		lifetime.signal.addEventListener('abort', () => wake.destroy(), { once: true })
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
		lifetime.signal.addEventListener('abort', () => fullscreen.destroy(), { once: true })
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
		lifetime.signal.addEventListener('abort', () => sentinel.destroy(), { once: true })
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
		lifetime.signal.addEventListener('abort', () => sorter.destroy(), { once: true })
	}
	lifetime.signal.addEventListener('abort', () => createVeneer(document).destroy(), { once: true })
	window.addEventListener(
		'pagehide',
		(event) => {
			if (!event.persisted) lifetime.abort()
		},
		{ signal: lifetime.signal },
	)
}
