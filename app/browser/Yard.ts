import type {
	VeneerClockInterface,
	VeneerTimerInterface,
	VeneerToasterInterface,
	VeneerTone,
	VeneerWakeInterface,
} from '@src/browser'
import type {
	PageInterface,
	YardAssignment,
	YardDeparture,
	YardOptions,
	YardTruck,
} from './types.js'
import {
	createVeneerClock,
	createVeneerTimer,
	createVeneerToaster,
	createVeneerWake,
	returnFocus,
	writeStatus,
} from '@src/browser'
import { YARD_DOCKS, YARD_TRUCKS, YARD_ZONE } from './constants.js'

/**
 * Runs the Helsinki depot gate board: live depot clock, screen wake lock, dock countdowns,
 * queue calls, departures, and toast Undo.
 *
 * @remarks
 * Constructed before the shell's root Veneer scope boots so its clock, timers, wake lock, and
 * toaster own their lifecycle hooks before shared plugin discovery runs. Each slot deadline is
 * computed from the visit instant in the Helsinki time zone and passed straight to `VeneerTimer`.
 *
 * @example
 * ```ts
 * const yard = new Yard(document, stage)
 * yard.reveal()
 * yard.destroy()
 * ```
 */
export class Yard implements PageInterface {
	readonly #owner: Document
	readonly #stage: HTMLElement
	readonly #visit: number
	readonly #offset: HTMLElement
	readonly #wakeLine: HTMLElement
	readonly #statusLine: HTMLElement
	readonly #docksTitle: HTMLElement
	readonly #dockList: HTMLElement
	readonly #queueTitle: HTMLElement
	readonly #queueList: HTMLElement
	readonly #empty: HTMLElement
	readonly #clock: VeneerClockInterface
	readonly #wake: VeneerWakeInterface
	readonly #toaster: VeneerToasterInterface
	readonly #lifetime = new AbortController()
	readonly #slotFormat: Intl.DateTimeFormat
	readonly #listFormat = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' })
	readonly #dockNumbers: readonly number[]
	readonly #assigned = new Map<number, YardAssignment>()
	readonly #timers = new Map<number, VeneerTimerInterface>()
	#queue: readonly YardTruck[]
	#departure: YardDeparture | undefined
	#receipt: HTMLElement | undefined

	/**
	 * Mounts the Yard gate board on the page stage before shared engine discovery.
	 *
	 * @param document - The owning document.
	 * @param stage - The mounted page stage holding the Yard fragment.
	 * @param options - Optional initial docks or queue overrides.
	 * @throws An `Error` when the fragment lacks a required host or template part.
	 */
	constructor(document: Document, stage: HTMLElement, options: YardOptions = {}) {
		this.#owner = document
		this.#stage = stage
		this.#visit = Date.now()
		const board = stage.querySelector<HTMLElement>('#yard-board')
		const clockHost = stage.querySelector<HTMLElement>('[data-vn-clock]')
		const offset = stage.querySelector<HTMLElement>('[data-yard-offset]')
		const wakeLine = stage.querySelector<HTMLElement>('[data-yard-wake-line]')
		const statusLine = stage.querySelector<HTMLElement>('[data-yard-status-line]')
		const docksTitle = stage.querySelector<HTMLElement>('[data-yard-docks]')
		const dockList = stage.querySelector<HTMLElement>('[data-yard-dock-list]')
		const queueTitle = stage.querySelector<HTMLElement>('[data-yard-queue]')
		const queueList = stage.querySelector<HTMLElement>('[data-yard-queue-list]')
		const empty = stage.querySelector<HTMLElement>('[data-yard-empty]')
		const notifications = stage.querySelector<HTMLElement>('[data-yard-notifications]')
		if (
			board === null ||
			clockHost === null ||
			offset === null ||
			wakeLine === null ||
			statusLine === null ||
			docksTitle === null ||
			dockList === null ||
			queueTitle === null ||
			queueList === null ||
			empty === null ||
			notifications === null
		)
			throw new Error('Yard fragment is incomplete')
		this.#offset = offset
		this.#wakeLine = wakeLine
		this.#statusLine = statusLine
		this.#docksTitle = docksTitle
		this.#dockList = dockList
		this.#queueTitle = queueTitle
		this.#queueList = queueList
		this.#empty = empty
		const language =
			clockHost.closest('[lang]')?.getAttribute('lang') ||
			(document.defaultView ?? window).navigator.language
		this.#slotFormat = new Intl.DateTimeFormat(language, {
			hour: '2-digit',
			minute: '2-digit',
			timeZone: YARD_ZONE,
		})
		const initialDocks = options.docks ?? YARD_DOCKS
		this.#dockNumbers = Object.freeze(initialDocks.map((dock) => dock.number))
		for (const dock of initialDocks) {
			if (dock.truck === undefined) continue
			this.#assigned.set(
				dock.number,
				Object.freeze({
					truck: dock.truck,
					deadline: this.#visit + dock.truck.minutes * 60_000,
					late: false,
				}),
			)
		}
		this.#queue = Object.freeze([...(options.queue ?? YARD_TRUCKS)])
		this.#clock = createVeneerClock(clockHost, {
			on: { tick: ({ detail }) => this.#writeOffset(detail.offset) },
		})
		this.#wake = createVeneerWake(board, {
			on: {
				change: ({ detail }) => this.#writeWake(detail.active),
				error: () => this.#writeWakeError(),
			},
		})
		this.#toaster = createVeneerToaster(notifications, {
			overlay: true,
			on: {
				release: ({ detail }) => {
					if (detail.toast !== this.#receipt) return
					this.#receipt = undefined
					this.#departure = undefined
				},
			},
		})
		this.#writeWake(false)
		this.#announce(this.#describeYard(), 'secondary')
		this.#renderDocks()
		this.#renderQueue()
		stage.addEventListener('click', (event) => this.#act(event), {
			signal: this.#lifetime.signal,
		})
	}

	/** Refreshes the depot clock when the page becomes visible. */
	reveal(): void {
		if (!this.#lifetime.signal.aborted) this.#clock.refresh()
	}

	/** Releases listeners, dock timers, clock, wake lock, toaster, and any open toast. */
	destroy(): void {
		this.#lifetime.abort()
		for (const timer of this.#timers.values()) timer.destroy()
		this.#timers.clear()
		this.#clock.destroy()
		this.#wake.destroy()
		this.#receipt?.remove()
		this.#receipt = undefined
		this.#departure = undefined
		this.#toaster.destroy()
	}

	#act(event: Event): void {
		if (!(event.target instanceof Element)) return
		const button = event.target.closest('button')
		if (button === null || button.disabled || !this.#stage.contains(button)) return
		if (button.hasAttribute('data-yard-call')) this.#call(button.value, button)
		else if (button.hasAttribute('data-yard-depart')) this.#depart(Number(button.value), button)
		else if (button.hasAttribute('data-yard-undo')) this.#undo(button)
	}

	#call(plate: string, button: HTMLButtonElement): void {
		const freeDock = this.#dockNumbers.find((number) => !this.#assigned.has(number))
		if (freeDock === undefined) {
			this.#announce('No dock is free. Send a truck off first.', 'warning')
			return
		}
		const index = this.#queue.findIndex((entry) => entry.plate === plate)
		const truck = this.#queue[index]
		if (truck === undefined) return
		this.#queue = Object.freeze(this.#queue.filter((_, position) => position !== index))
		this.#assigned.set(
			freeDock,
			Object.freeze({
				truck,
				deadline: this.#visit + truck.minutes * 60_000,
				late: false,
			}),
		)
		const row = button.closest<HTMLElement>('[data-yard-truck]')
		const nextCall =
			row?.nextElementSibling?.querySelector<HTMLElement>('[data-yard-call]') ?? undefined
		const prevCall =
			row?.previousElementSibling?.querySelector<HTMLElement>('[data-yard-call]') ?? undefined
		const heirs = [nextCall, prevCall, this.#queueTitle].filter(
			(candidate): candidate is HTMLElement => candidate !== undefined,
		)
		returnFocus(button, undefined, { fallback: heirs })
		row?.remove()
		this.#syncQueueVisibility()
		this.#renderDock(freeDock)
		this.#announce(`${truck.plate} called to dock ${freeDock}.`, 'success')
	}

	#depart(dockNumber: number, button: HTMLButtonElement): void {
		const assignment = this.#assigned.get(dockNumber)
		if (assignment === undefined) return
		const laterDeparts = this.#dockNumbers
			.filter((number) => number > dockNumber)
			.map((number) => this.#findDockItem(number)?.querySelector<HTMLElement>('[data-yard-depart]'))
			.filter(
				(candidate): candidate is HTMLElement => candidate !== null && candidate !== undefined,
			)
		const firstCall = this.#queueList.querySelector<HTMLElement>('[data-yard-call]') ?? undefined
		const heirs = [...laterDeparts, firstCall, this.#docksTitle].filter(
			(candidate): candidate is HTMLElement => candidate !== undefined,
		)
		this.#stopTimer(dockNumber)
		this.#assigned.delete(dockNumber)
		this.#departure = Object.freeze({
			dock: dockNumber,
			assignment,
		})
		returnFocus(button, undefined, { fallback: heirs })
		this.#renderDock(dockNumber)
		const message = `${assignment.truck.plate} left dock ${dockNumber}.`
		this.#receipt?.remove()
		this.#receipt = this.#toaster.push({ text: message })
		this.#announce(this.#describeYard(), 'secondary')
	}

	#undo(button: HTMLButtonElement): void {
		const departure = this.#departure
		if (departure === undefined) return
		const toast = this.#receipt ?? button.closest<HTMLElement>('[data-yard-toast]') ?? button
		this.#departure = undefined
		this.#receipt = undefined
		const { assignment, dock } = departure
		if (!this.#assigned.has(dock)) {
			this.#assigned.set(dock, assignment)
			this.#renderDock(dock)
			const restored =
				this.#findDockItem(dock)?.querySelector<HTMLElement>('[data-yard-depart]') ?? undefined
			const heirs = restored === undefined ? [this.#docksTitle] : [restored, this.#docksTitle]
			returnFocus(toast, undefined, { fallback: heirs })
			toast.remove()
			this.#announce(`${assignment.truck.plate} is back at dock ${dock}.`, 'success')
			return
		}
		this.#queue = Object.freeze([assignment.truck, ...this.#queue])
		this.#renderQueue()
		const returned = this.#queueList.querySelector<HTMLElement>('[data-yard-call]') ?? undefined
		const heirs = returned === undefined ? [this.#queueTitle] : [returned, this.#queueTitle]
		returnFocus(toast, undefined, { fallback: heirs })
		toast.remove()
		this.#announce(`Dock ${dock} is taken. ${assignment.truck.plate} waits again.`, 'warning')
	}

	#renderDocks(): void {
		for (const timer of this.#timers.values()) timer.destroy()
		this.#timers.clear()
		this.#dockList.replaceChildren()
		for (const dockNumber of this.#dockNumbers) this.#renderDock(dockNumber)
	}

	#renderDock(dockNumber: number): void {
		this.#stopTimer(dockNumber)
		const assignment = this.#assigned.get(dockNumber)
		const item =
			assignment === undefined
				? this.#buildFreeDock(dockNumber)
				: this.#buildTakenDock(dockNumber, assignment)
		const prior = this.#findDockItem(dockNumber)
		if (prior === undefined) this.#dockList.append(item)
		else prior.replaceWith(item)
		if (assignment === undefined || assignment.late) return
		const timerHost = item.querySelector<HTMLElement>('[data-yard-timer]')
		if (timerHost !== null) this.#startTimer(dockNumber, timerHost, assignment.deadline)
	}

	#buildFreeDock(dockNumber: number): HTMLElement {
		const fragment = this.#clone('template[data-yard-dock-free]')
		const item = fragment.querySelector<HTMLElement>('[data-yard-dock]')
		if (item === null) throw new Error('Yard free dock template is incomplete')
		item.dataset.yardDock = String(dockNumber)
		const label = item.querySelector('[data-yard-dock-label]')
		if (label !== null) label.textContent = `Dock ${dockNumber}`
		return item
	}

	#buildTakenDock(dockNumber: number, assignment: YardAssignment): HTMLElement {
		const fragment = this.#clone('template[data-yard-dock-taken]')
		const item = fragment.querySelector<HTMLElement>('[data-yard-dock]')
		if (item === null) throw new Error('Yard taken dock template is incomplete')
		item.dataset.yardDock = String(dockNumber)
		const dot = item.querySelector<HTMLElement>('[data-yard-dot]')
		if (dot !== null)
			dot.className = `status-dot status-dot-${assignment.late ? 'danger' : 'primary'} flex-shrink-0`
		const label = item.querySelector('[data-yard-dock-label]')
		if (label !== null) label.textContent = `Dock ${dockNumber}`
		const plate = item.querySelector('[data-yard-plate]')
		if (plate !== null) plate.textContent = assignment.truck.plate
		const lateBadge = item.querySelector<HTMLElement>('[data-yard-late]')
		if (lateBadge !== null) lateBadge.hidden = !assignment.late
		const countdown = item.querySelector<HTMLElement>('[data-yard-countdown]')
		if (countdown !== null) countdown.hidden = assignment.late
		const carrier = item.querySelector('[data-yard-carrier]')
		if (carrier !== null) carrier.textContent = assignment.truck.carrier
		const slot = item.querySelector('[data-yard-slot]')
		if (slot !== null) slot.textContent = `Slot ${this.#formatSlot(assignment.deadline)}`
		const depart = item.querySelector<HTMLButtonElement>('[data-yard-depart]')
		if (depart !== null) depart.value = String(dockNumber)
		const subject = item.querySelector('[data-yard-subject]')
		if (subject !== null) subject.textContent = ` ${assignment.truck.plate}`
		return item
	}

	#renderQueue(): void {
		this.#queueList.replaceChildren()
		for (const truck of this.#queue) {
			const fragment = this.#clone('template[data-yard-queue-item]')
			const item = fragment.querySelector<HTMLElement>('[data-yard-truck]')
			if (item === null) throw new Error('Yard queue template is incomplete')
			item.dataset.yardTruck = truck.plate
			const plate = item.querySelector('[data-yard-plate]')
			if (plate !== null) plate.textContent = truck.plate
			const carrier = item.querySelector('[data-yard-carrier]')
			if (carrier !== null) carrier.textContent = truck.carrier
			const slot = item.querySelector('[data-yard-slot]')
			if (slot !== null)
				slot.textContent = `Slot ${this.#formatSlot(this.#visit + truck.minutes * 60_000)}`
			const call = item.querySelector<HTMLButtonElement>('[data-yard-call]')
			if (call !== null) call.value = truck.plate
			const subject = item.querySelector('[data-yard-subject]')
			if (subject !== null) subject.textContent = ` ${truck.plate}`
			this.#queueList.append(item)
		}
		this.#syncQueueVisibility()
	}

	#syncQueueVisibility(): void {
		const none = this.#queue.length === 0
		this.#queueList.hidden = none
		this.#empty.hidden = !none
	}

	#startTimer(dockNumber: number, timerHost: HTMLElement, deadline: number): void {
		this.#stopTimer(dockNumber)
		const target = new Date(deadline)
		timerHost.setAttribute('data-vn-timer-deadline', target.toISOString())
		const timer = createVeneerTimer(timerHost, {
			deadline: target,
			on: { end: () => this.#markLate(dockNumber) },
		})
		this.#timers.set(dockNumber, timer)
	}

	#stopTimer(dockNumber: number): void {
		this.#timers.get(dockNumber)?.destroy()
		this.#timers.delete(dockNumber)
	}

	#markLate(dockNumber: number): void {
		const assignment = this.#assigned.get(dockNumber)
		if (assignment === undefined || assignment.late) return
		this.#assigned.set(dockNumber, Object.freeze({ ...assignment, late: true }))
		const item = this.#findDockItem(dockNumber)
		const badge = item?.querySelector<HTMLElement>('[data-yard-late]')
		if (badge !== null && badge !== undefined) badge.hidden = false
		const countdown = item?.querySelector<HTMLElement>('[data-yard-countdown]')
		if (countdown !== null && countdown !== undefined) countdown.hidden = true
		const dot = item?.querySelector<HTMLElement>('[data-yard-dot]')
		if (dot !== null && dot !== undefined)
			dot.className = 'status-dot status-dot-danger flex-shrink-0'
		const late = this.#dockNumbers.filter((number) => this.#assigned.get(number)?.late === true)
		if (late.length === 1) {
			this.#announce(`${assignment.truck.plate} is late at dock ${dockNumber}.`, 'danger')
			return
		}
		if (late.length > 1)
			this.#announce(`Docks ${this.#listFormat.format(late.map(String))} are late.`, 'danger')
	}

	#describeYard(): string {
		const queued = this.#queue.length
		const queueText =
			queued === 0 ? 'No truck waits.' : queued === 1 ? '1 truck waits.' : `${queued} trucks wait.`
		const free = this.#dockNumbers.filter((number) => !this.#assigned.has(number))
		const dockText =
			free.length === 0
				? 'No dock is free.'
				: free.length === 1
					? `Dock ${free[0]} is free.`
					: `${free.length} docks are free.`
		return `${queueText} ${dockText}`
	}

	#writeOffset(offset: number): void {
		const parts = [
			this.#countUnit(Math.floor(Math.abs(offset) / 60), 'hour'),
			this.#countUnit(Math.abs(offset) % 60, 'minute'),
		].filter((words) => !words.startsWith('0 '))
		this.#offset.textContent =
			parts.length === 0
				? 'the same time as you'
				: `${parts.join(' ')} ${offset > 0 ? 'ahead of' : 'behind'} you`
	}

	#writeWake(active: boolean): void {
		writeStatus(
			this.#wakeLine,
			active ? 'The screen stays on.' : 'The screen can turn off.',
			active ? 'success' : 'secondary',
		)
	}

	#writeWakeError(): void {
		writeStatus(this.#wakeLine, 'This browser did not keep the screen on.', 'danger')
	}

	#announce(message: string, tone: VeneerTone = 'secondary'): void {
		writeStatus(this.#statusLine, message, tone)
	}

	#formatSlot(instant: number): string {
		return this.#slotFormat.format(instant)
	}

	#countUnit(count: number, unit: 'hour' | 'minute'): string {
		return new Intl.NumberFormat('en', { style: 'unit', unit, unitDisplay: 'long' }).format(count)
	}

	#findDockItem(dockNumber: number): HTMLElement | undefined {
		return (
			this.#dockList.querySelector<HTMLElement>(`[data-yard-dock="${dockNumber}"]`) ?? undefined
		)
	}

	#clone(selector: string): DocumentFragment {
		const template = this.#stage.querySelector<HTMLTemplateElement>(selector)
		if (template === null) throw new Error(`Yard fragment lacks ${selector}`)
		return this.#owner.importNode(template.content, true)
	}
}
