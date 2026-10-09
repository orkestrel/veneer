import type { WakeReading } from './types.js'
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
import { WAKE_STATUS } from './constants.js'
import { buildElement, describeWakeRefusal, renderWakeReading } from './helpers.js'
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
						output.value = event.detail.active ? WAKE_STATUS.active : WAKE_STATUS.idle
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
						output.value = WAKE_STATUS.release
						return
					}
					const policy: unknown = 'featurePolicy' in document ? document.featurePolicy : undefined
					const answer: unknown =
						isObject(policy) && 'allowsFeature' in policy && isFunction(policy.allowsFeature)
							? policy.allowsFeature('screen-wake-lock')
							: undefined
					const reading: WakeReading = {
						error: event.detail.error,
						protocol: location.protocol,
						secure: isSecureContext,
						missing: navigator.wakeLock === undefined,
						framed: self !== top,
						allowed: typeof answer === 'boolean' ? answer : undefined,
						visibility: started,
						agent: navigator.userAgent,
						permission: undefined,
					}
					output.value = describeWakeRefusal(reading)
					const token = {}
					refusal = token
					detail.replaceChildren(
						...renderWakeReading(reading).map((line) => buildElement(document, 'li', '', line)),
					)
					detail.classList.add('mt-2')
					if (navigator.permissions === undefined) return
					void navigator.permissions.query({ name: 'screen-wake-lock' }).then(
						(status) => {
							if (refusal === token)
								detail.replaceChildren(
									...renderWakeReading({ ...reading, permission: status.state }).map((line) =>
										buildElement(document, 'li', '', line),
									),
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
