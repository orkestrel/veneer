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
	createVeneerForm,
	createTimePlugin,
	createVeneerTable,
	TIME_EVENTS,
} from '@src/browser'
import { isFunction, isObject } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import { createTable } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'
import { DISPATCH_SCHEMA, WAKE_STATUS } from './constants.js'
import { buildElement, describeWakeRefusal, renderWakeReading } from './helpers.js'

/** Composes the retained reference specimens through their production controllers. */
export class Reference {
	readonly #lifetime = new AbortController()

	/** Binds the reference within its owned page scope.
	 * @param root - The mounted showcase page.
	 */
	constructor(root: HTMLElement) {
		const document = root.ownerDocument
		const lifetime = this.#lifetime
		for (const section of root.querySelectorAll<HTMLElement>('#relative-time')) {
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
		createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createTooltipPlugin({ boot: true }),
				createPopoverPlugin({ boot: true }),
				createCopierPlugin(),
				createDragPlugin(),
				createFullscreenPlugin(),
				createTimePlugin(),
				createWakePlugin(),
			],
		})
		for (const host of root.querySelectorAll<HTMLElement>('#dispatch-checklist')) {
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
		for (const host of root.querySelectorAll<HTMLElement>('#fullscreen-preview')) {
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
		for (const host of root.querySelectorAll<HTMLFormElement>(
			'#unsaved-changes form[data-vn-form]',
		)) {
			const model = createForm(DISPATCH_SCHEMA)
			const form = createVeneerForm(host, model, {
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
			form.binding.emitter.on('submit', (submission) => model.accept(submission))
			lifetime.signal.addEventListener(
				'abort',
				() => {
					form.destroy()
					model.destroy()
				},
				{ once: true },
			)
		}
		for (const host of root.querySelectorAll<HTMLTableElement>(
			'#column-sort table[data-vn-table]',
		)) {
			const projection = readTable(host)
			const model = createTable(projection.schema, {
				rows: projection.rows,
				on: {
					sort: (orders) => {
						const output = host.closest('section')?.querySelector('output')
						const order = orders[0]
						const column = projection.schema.columns.find(
							(item) => item.key === order?.column,
						)?.label
						if (output !== null && output !== undefined)
							output.value =
								order === undefined ? 'Unsorted' : `Sorted by ${column}, ${order.direction}`
					},
				},
			})
			const table = createVeneerTable(host, model)
			lifetime.signal.addEventListener(
				'abort',
				() => {
					table.destroy()
					model.destroy()
				},
				{ once: true },
			)
		}
		lifetime.signal.addEventListener('abort', () => createVeneer(root).destroy(), {
			once: true,
		})
		window.addEventListener(
			'pagehide',
			(event) => {
				if (!event.persisted) lifetime.abort()
			},
			{ signal: lifetime.signal },
		)
	}

	/** Releases every reference controller and listener. */
	destroy(): void {
		this.#lifetime.abort()
	}
}
