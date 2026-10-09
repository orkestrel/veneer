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
import { isFunction, isObject } from '@orkestrel/contract'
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
		// A release clears the visibility read at acquisition, so an error that follows reads as a
		// failed release rather than a refusal.
		let started: DocumentVisibilityState | undefined
		let refusal: object | undefined
		const wake = createWake(host, {
			on: {
				acquire: () => {
					started = document.visibilityState
				},
				release: () => {
					started = undefined
				},
				change: (event) => {
					refusal = undefined
					const output = host.querySelector('output')
					if (output !== null)
						output.value = event.detail.active ? 'Screen stays on' : 'Screen can sleep'
					const detail = host.querySelector('#dispatch-checklist-detail')
					if (detail instanceof HTMLElement) {
						detail.classList.remove('mt-2')
						detail.replaceChildren()
					}
				},
				error: (event) => {
					const output = host.querySelector('output')
					const detail = host.querySelector('#dispatch-checklist-detail')
					if (output === null || !(detail instanceof HTMLElement)) return
					if (started === undefined) {
						output.value = 'Screen lock release failed'
						return
					}
					const error = event.detail.error
					const policy: unknown = 'featurePolicy' in document ? document.featurePolicy : undefined
					const answer: unknown =
						isObject(policy) && 'allowsFeature' in policy && isFunction(policy.allowsFeature)
							? policy.allowsFeature('screen-wake-lock')
							: undefined
					const allowed = typeof answer === 'boolean' ? answer : undefined
					const missing = navigator.wakeLock === undefined
					if (!isSecureContext)
						output.value = "Screen lock refused: this page isn't in a secure context"
					else if ((error instanceof Error && error.name === 'NotSupportedError') || missing)
						output.value = 'Screen lock unavailable: this browser has no screen lock'
					else if (allowed === false && self !== top)
						output.value = 'Screen lock refused: the app showing this page withholds it'
					else if (allowed === false)
						output.value = "Screen lock refused: this page's own policy blocks it"
					else if (started === 'hidden') output.value = 'Screen lock refused: the page was hidden'
					else output.value = 'Screen lock refused'
					const token = {}
					refusal = token
					detail.replaceChildren(
						...[
							error instanceof Error ? `${error.name}: ${error.message}` : String(error),
							`location.protocol: ${location.protocol}`,
							`isSecureContext: ${isSecureContext}`,
							`navigator.wakeLock === undefined: ${missing}`,
							`self === top: ${self === top}`,
							`featurePolicy screen-wake-lock: ${allowed ?? 'unknown'}`,
							`visibilityState at request: ${started}`,
							`navigator.userAgent: ${navigator.userAgent}`,
						].map((line) => Object.assign(document.createElement('li'), { textContent: line })),
					)
					detail.classList.add('mt-2')
					if (navigator.permissions === undefined) return
					void navigator.permissions.query({ name: 'screen-wake-lock' }).then(
						(status) => {
							if (refusal === token)
								detail.append(
									Object.assign(document.createElement('li'), {
										textContent: `permission screen-wake-lock: ${status.state}`,
									}),
								)
						},
						() => undefined,
					)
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
