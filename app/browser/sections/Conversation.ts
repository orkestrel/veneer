import type { VeneerComponentInterface, VeneerTimeInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { createVeneerAttach, createVeneerIntake, createVeneerTime } from '@src/browser'
import { describeFileRefusal } from '../helpers.js'

/** Runs the conversation specimens from their own controls; nothing starts on load. */
export class Conversation implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #timers = new Map<HTMLElement, number>()
	// Numbers the folded exchanges after the two that the markup holds.
	#serial = 2
	// Numbers the agent thread turns after the three that the markup holds.
	#turns = 3
	#dated: VeneerTimeInterface | undefined

	/** Binds every specimen inside the host.
	 * @param element - The element that holds the conversation specimens.
	 * @throws Thrown when the fragment lacks a part the script drives.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#thread()
		this.#change()
		this.#work()
		this.#chat()
		this.#comments()
		this.#agent()
	}

	/** Returns the element that holds the conversation specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the conversation has released its listeners and timers. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Stops the work in progress and releases every listener. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const timer of this.#timers.values()) window.clearInterval(timer)
		this.#timers.clear()
		this.#dated?.destroy()
	}

	#part<T extends Element = HTMLElement>(host: ParentNode, selector: string): T {
		const part = host.querySelector<T>(selector)
		if (part === null) throw new Error(`Conversation fragment lacks ${selector}`)
		return part
	}

	#clone(host: ParentNode, name: string): Element {
		const { content } = this.#part<HTMLTemplateElement>(host, `template[data-conversation-${name}]`)
		return document.importNode(this.#part<Element>(content, '*'), true)
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Stands for the application's request: the callback runs after the delay unless destroy ends it.
	#delay(owner: HTMLElement, execute: () => void): void {
		this.#timers.set(
			owner,
			window.setTimeout(() => {
				this.#timers.delete(owner)
				execute()
			}, 600),
		)
	}

	// Writes a state three ways: the tint of its surface, its glyph, and its word. Equal words stay
	// unwritten, so the live region speaks each state one time.
	#state(surface: Element, text: string, tone: SpecimenTone, busy = false): void {
		const [glyph, words] = surface.children
		if (!glyph || !words || !(surface instanceof HTMLElement) || words.textContent === text) return
		this.#paint(surface, glyph, tone, busy)
		words.textContent = text
	}

	// Gives a line no fill in the neutral tone, and a badge one in every tone, because an open row
	// tints the surface behind its badge.
	#paint(surface: HTMLElement, glyph: Element, tone: SpecimenTone, busy = false): void {
		const held = surface.dataset.conversationState
		surface.classList.remove(`bg-${held}-subtle`, `text-${held}-emphasis`)
		glyph.classList.remove(`status-dot-${held}`)
		surface.dataset.conversationState = tone
		surface.classList.toggle(
			`bg-${tone}-subtle`,
			tone !== 'secondary' || surface.classList.contains('badge'),
		)
		surface.classList.add(`text-${tone}-emphasis`)
		glyph.classList.toggle('status-dot', !busy)
		glyph.classList.toggle(`status-dot-${tone}`, !busy)
		glyph.classList.toggle('spinner-border', busy)
		glyph.classList.toggle('spinner-border-sm', busy)
	}

	// Shows one pane of a level swap, whose cell keeps the size of its largest pane.
	#swap(level: Element, index: number): void {
		for (const [position, pane] of [...level.children].entries())
			pane.classList.toggle('active', position === index)
	}

	// Names the current local time as the 24-hour clock reads it.
	#clock(): string {
		return new Date().toTimeString().slice(0, 5)
	}

	#stamp(host: ParentNode): void {
		const time = this.#part<HTMLTimeElement>(host, 'time')
		time.dateTime = new Date().toISOString()
		time.textContent = this.#clock()
	}

	// Draws the time a run has taken. VeneerTime writes the distance from an instant in whole minutes,
	// so a clock that counts seconds stays with the page.
	#elapse(card: HTMLElement, spent: number): void {
		const time = this.#part<HTMLTimeElement>(card, '[data-conversation-clock]')
		const seconds = Math.floor(spent / 1000)
		time.dateTime = `PT${seconds}S`
		time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
	}

	// Brings the end of a log into view and leaves the focus where it is, which Follow's own jump
	// moves to the log.
	#reveal(card: HTMLElement): void {
		const log = this.#part(card, '[data-conversation-log]')
		log.scrollTo({ top: log.scrollHeight, behavior: 'instant' })
	}

	// Sends the form on Enter and leaves Shift and Enter to the field.
	#enter(field: HTMLTextAreaElement, form: HTMLFormElement): void {
		this.#listen(field, 'keydown', (event) => {
			if (!(event instanceof KeyboardEvent) || event.key !== 'Enter') return
			if (event.shiftKey || event.isComposing) return
			event.preventDefault()
			form.querySelector<HTMLButtonElement>('[type="submit"]')?.click()
		})
	}

	#thread(): void {
		const card = this.#part(this.#element, '[data-conversation-thread]')
		const form = this.#part<HTMLFormElement>(card, 'form')
		const field = this.#part<HTMLTextAreaElement>(form, 'textarea')
		const line = this.#part(form, '[data-conversation-state]')
		const refresh = this.#part(card, '[data-conversation-refresh]')
		this.#enter(field, form)
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			if (this.#timers.has(card)) return
			const question = field.value.trim()
			if (question === '') {
				this.#state(line, 'Enter a question', 'warning')
				field.focus()
				return
			}
			field.value = ''
			this.#fold(card)
			const latest = this.#part(card, '[data-conversation-latest]')
			latest.dataset.conversationLatest = this.#clock()
			latest.setAttribute('aria-busy', 'true')
			this.#part(latest, '[data-conversation-question]').textContent = question
			this.#part(latest, '[data-conversation-cut]').classList.add('d-none')
			this.#part(latest, '[data-conversation-dated]').classList.add('d-none')
			this.#part(form, '[type="submit"]').setAttribute('aria-disabled', 'true')
			this.#part(form, '[data-conversation-stop]').classList.remove('invisible')
			const started = performance.now()
			this.#answer(card, 0)
			this.#timers.set(
				card,
				window.setInterval(() => this.#answer(card, performance.now() - started), 100),
			)
			this.#reveal(card)
		})
		this.#listen(this.#part(form, '[data-conversation-stop]'), 'click', () =>
			this.#settle(card, false),
		)
		this.#listen(refresh, 'click', () => {
			if (this.#timers.has(card)) return
			refresh.setAttribute('aria-disabled', 'true')
			this.#state(line, 'Refreshing', 'primary', true)
			this.#delay(card, () => {
				refresh.setAttribute('aria-disabled', 'false')
				this.#date(card)
				this.#state(line, 'Refreshed', 'success')
			})
		})
	}

	// Folds the last exchange to a line of the earlier ones and leaves its answer empty.
	#fold(card: HTMLElement): void {
		const latest = this.#part(card, '[data-conversation-latest]')
		const answer = this.#part(latest, '[data-conversation-answer]')
		const cut = this.#part(latest, '[data-conversation-cut]')
		const item = this.#clone(card, 'fold')
		const toggle = this.#part(item, 'button')
		const panel = this.#part(item, '.accordion-collapse')
		this.#serial += 1
		panel.id = `conversation-earlier-${this.#serial}`
		toggle.dataset.bsTarget = `#${panel.id}`
		toggle.setAttribute('aria-controls', panel.id)
		this.#part(item, '[data-conversation-question]').textContent = this.#part(
			latest,
			'[data-conversation-question]',
		).textContent.trim()
		this.#part(item, '[data-conversation-asked]').textContent =
			latest.dataset.conversationLatest ?? ''
		const kept = this.#part(item, '[data-conversation-answer]')
		kept.append(...answer.childNodes)
		if (!cut.classList.contains('d-none')) kept.append(cut.textContent.trim())
		this.#part(card, '[data-conversation-earlier]').append(item)
	}

	// Draws the answer for the time spent: 500 ms of reading, then one phrase for each 150 ms.
	#answer(card: HTMLElement, spent: number): void {
		const answer = this.#part(card, '[data-conversation-latest] [data-conversation-answer]')
		const { content } = this.#part<HTMLTemplateElement>(card, '[data-conversation-sample]')
		const phrases = [...content.children]
		const due = Math.max(0, Math.floor((spent - 500) / 150))
		for (const phrase of phrases.slice(answer.children.length, due))
			answer.append(document.importNode(phrase, true), ' ')
		this.#elapse(card, spent)
		if (answer.children.length === phrases.length) this.#settle(card, true)
		else
			this.#state(
				this.#part(card, '[data-conversation-state]'),
				answer.children.length === 0 ? 'Reading' : 'Writing',
				'primary',
				true,
			)
	}

	// Ends the answer. Stop leaves with the run, so its focus moves to Ask, which stays.
	#settle(card: HTMLElement, whole: boolean): void {
		const ask = this.#part(card, '[type="submit"]')
		const stop = this.#part(card, '[data-conversation-stop]')
		window.clearInterval(this.#timers.get(card))
		this.#timers.delete(card)
		this.#part(card, '[data-conversation-latest]').setAttribute('aria-busy', 'false')
		this.#part(card, '[data-conversation-cut]').classList.toggle('d-none', whole)
		this.#part(card, '[data-conversation-dated]').classList.toggle('d-none', !whole)
		ask.setAttribute('aria-disabled', 'false')
		if (document.activeElement === stop) ask.focus()
		stop.classList.add('invisible')
		if (whole) this.#date(card)
		this.#state(
			this.#part(card, '[data-conversation-state]'),
			whole ? 'Answered' : 'Stopped',
			whole ? 'success' : 'secondary',
		)
	}

	#date(card: HTMLElement): void {
		const time = this.#part<HTMLTimeElement>(card, '[data-conversation-dated] time')
		time.dateTime = new Date().toISOString()
		this.#dated = createVeneerTime(time)
		this.#dated.refresh()
	}

	#change(): void {
		const card = this.#part(this.#element, '[data-conversation-change]')
		const line = this.#part(card, '[data-conversation-state]')
		const level = this.#part(card, '.level')
		const undo = this.#part(level, '[data-conversation-undo]')
		const answers = level.querySelectorAll<HTMLElement>('[data-conversation-answers]')
		for (const button of answers)
			this.#listen(button, 'click', () => {
				if (this.#timers.has(card)) return
				for (const other of answers) other.setAttribute('aria-disabled', 'true')
				this.#state(line, 'Saving', 'primary')
				this.#delay(card, () => {
					// The answers leave with their pane, so the focus of either one moves to Undo.
					const focused = document.activeElement === button
					for (const other of answers) other.setAttribute('aria-disabled', 'false')
					this.#swap(level, 1)
					if (focused) undo.focus()
					const word = button.dataset.conversationAnswers
					this.#state(
						line,
						`${word} at ${this.#clock()}`,
						word === 'Accepted' ? 'success' : 'secondary',
					)
				})
			})
		this.#listen(undo, 'click', () => {
			this.#swap(level, 0)
			answers[0]?.focus()
			this.#state(line, 'Undone. Waiting again', 'secondary')
		})
	}

	#work(): void {
		const card = this.#part(this.#element, '[data-conversation-work]')
		const run = this.#part(card, '[data-conversation-run]')
		this.#listen(run, 'click', () => {
			if (this.#timers.has(card)) {
				this.#finish(card, false)
				return
			}
			const started = performance.now()
			this.#swap(this.#part(run, '.level'), 1)
			this.#advance(card, 0)
			this.#timers.set(
				card,
				window.setInterval(() => this.#advance(card, performance.now() - started), 100),
			)
		})
	}

	// Draws the check for the time spent; each step takes 400 ms.
	#advance(card: HTMLElement, spent: number): void {
		const steps = [...card.querySelectorAll<HTMLElement>('[data-conversation-step]')]
		const done = Math.min(steps.length, Math.floor(spent / 400))
		this.#elapse(card, spent)
		this.#part(card, '[data-conversation-count]').textContent = `${done} of ${steps.length}`
		for (const [index, step] of steps.entries()) {
			if (index < done) this.#step(step, 'success', 'Done')
			else if (index === done) this.#step(step, 'primary', 'Working')
			else this.#step(step, 'light', 'Waiting')
		}
		this.#gather(card)
		const phase = steps[done]?.dataset.conversationStep
		if (phase === undefined) this.#finish(card, true)
		else this.#state(this.#part(card, '[data-conversation-state]'), phase, 'primary', true)
	}

	// Ends the check: the step in progress reads Stopped, and each step after it reads Skipped.
	#finish(card: HTMLElement, whole: boolean): void {
		window.clearInterval(this.#timers.get(card))
		this.#timers.delete(card)
		const steps = [...card.querySelectorAll<HTMLElement>('[data-conversation-step]')]
		const open = steps.filter((step) => this.#part(step, '.badge').textContent !== 'Done')
		for (const [index, step] of open.entries())
			this.#step(step, 'secondary', index === 0 ? 'Stopped' : 'Skipped')
		this.#gather(card)
		this.#swap(this.#part(card, '[data-conversation-run] .level'), 0)
		this.#state(
			this.#part(card, '[data-conversation-state]'),
			whole
				? `Done. ${steps.length} steps passed.`
				: `Stopped. ${open.length} ${open.length === 1 ? 'step' : 'steps'} not finished.`,
			whole ? 'success' : 'secondary',
		)
	}

	// Writes a step's state on its own line, and what it sent and received in the panel it opens to.
	#step(step: HTMLElement, tone: SpecimenTone, word: string): void {
		this.#mark(step, tone, word)
		const sent = this.#part(step, '[data-conversation-sent]')
		const received = this.#part(step, '[data-conversation-received]')
		const unsent = word === 'Waiting' || word === 'Skipped'
		sent.textContent = (unsent ? undefined : sent.dataset.conversationSent) ?? 'Nothing yet'
		received.textContent =
			(word === 'Done' ? received.dataset.conversationReceived : undefined) ?? 'Nothing yet'
	}

	#mark(step: HTMLElement, tone: SpecimenTone, word: string): void {
		const glyph = this.#part(step, '[data-conversation-mark] > span')
		const badge = this.#part(step, '.badge')
		if (badge.textContent === word) return
		this.#paint(badge, glyph, tone)
		badge.textContent = word
	}

	// Gives the count the state its folded steps read together, so a step at work behind it shows.
	#gather(card: HTMLElement): void {
		const rest = this.#part(card, '[data-conversation-rest]')
		const words = [...rest.querySelectorAll('[data-conversation-step] .badge')].map(
			(badge) => badge.textContent,
		)
		for (const [word, tone] of [
			['Working', 'primary'],
			['Stopped', 'secondary'],
			['Skipped', 'secondary'],
			['Waiting', 'light'],
			['Done', 'success'],
		] as const)
			if (words.includes(word)) {
				this.#mark(rest, tone, word)
				return
			}
	}

	#chat(): void {
		const card = this.#part(this.#element, '[data-conversation-chat]')
		const form = this.#part<HTMLFormElement>(card, 'form')
		const field = this.#part<HTMLTextAreaElement>(form, 'textarea')
		const line = this.#part(form, '[data-conversation-state]')
		const browse = this.#part(form, '[data-conversation-browse]')
		const host = this.#part(form, '[data-conversation-attach]')
		const input = this.#part<HTMLInputElement>(host, 'input')
		const intake = createVeneerIntake(host, {
			on: {
				refuse: (event) => {
					const [issue] = event.detail.issues
					if (issue)
						this.#state(line, `Not attached. ${describeFileRefusal(issue, 'Attach')}`, 'danger')
				},
			},
		})
		const attach = createVeneerAttach(host, {
			limit: Number(host.dataset.vnLimit),
			on: {
				change: (event) => {
					const count = event.detail.files.length
					this.#state(
						line,
						count === 0
							? 'No files attached.'
							: `${count} ${count === 1 ? 'file' : 'files'} attached.`,
						'secondary',
					)
					// The last row leaves with its button, and the file input behind Attach takes no focus.
					if (document.activeElement === document.body) browse.focus()
				},
				refuse: () =>
					this.#state(
						line,
						`Not attached. A message holds up to ${host.dataset.vnLimit} files.`,
						'danger',
					),
			},
		})
		this.#lifetime.signal.addEventListener(
			'abort',
			() => {
				attach.destroy()
				intake.destroy()
			},
			{ once: true },
		)
		this.#enter(field, form)
		this.#listen(browse, 'click', () => input.click())
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			if (this.#timers.has(card)) return
			const text = field.value.trim()
			const names = attach.files.map((file) => file.name)
			if (text === '' && names.length === 0) {
				this.#state(line, 'Write a message or attach a file.', 'warning')
				field.focus()
				return
			}
			field.value = ''
			attach.clear()
			this.#send(card, text, names)
		})
	}

	#send(card: HTMLElement, text: string, names: readonly string[]): void {
		const message = this.#clone(card, 'sent-message')
		const words = this.#part(message, '[data-conversation-words]')
		const papers = this.#part(message, '[data-conversation-papers]')
		const retry = this.#part(message, '[data-conversation-retry]')
		this.#stamp(message)
		if (text === '') words.remove()
		else words.innerText = text
		if (names.length === 0) papers.remove()
		for (const name of names) {
			const paper = this.#clone(card, 'paper')
			this.#part(paper, 'span').textContent = name
			papers.append(paper)
		}
		this.#listen(retry, 'click', () => {
			if (this.#timers.has(card)) return
			// Retry leaves with the refusal, so its focus moves to the field, which stays.
			if (document.activeElement === retry) this.#part(card, 'textarea').focus()
			this.#deliver(card, message)
		})
		this.#part(card, '[data-conversation-messages]').append(message)
		this.#deliver(card, message)
		this.#reveal(card)
	}

	#deliver(card: HTMLElement, message: Element): void {
		const line = this.#part(card, 'form [data-conversation-state]')
		const badge = this.#part(message, '.badge')
		const retry = this.#part(message, '[data-conversation-retry]')
		const send = this.#part(card, '[type="submit"]')
		const list = this.#part(card, '[data-conversation-messages]')
		retry.classList.add('d-none')
		send.setAttribute('aria-disabled', 'true')
		this.#state(badge, 'Sending', 'primary')
		this.#state(line, 'Sending', 'primary')
		this.#delay(card, () => {
			send.setAttribute('aria-disabled', 'false')
			if (this.#part<HTMLInputElement>(card, '[data-conversation-offline]').checked) {
				retry.classList.remove('d-none')
				this.#state(badge, 'Not sent', 'danger')
				this.#state(line, 'Not sent. The connection is offline.', 'danger')
				return
			}
			this.#state(badge, 'Sent', 'success')
			this.#state(line, `Sent at ${this.#clock()}. Marta Lindqvist is writing.`, 'success')
			// One reply answers every message that arrives before it.
			if (this.#timers.has(list)) return
			this.#delay(list, () => {
				const reply = this.#clone(card, 'reply-message')
				this.#stamp(reply)
				list.append(reply)
				if (this.#timers.has(card)) return
				this.#state(line, `Marta Lindqvist replied at ${this.#clock()}.`, 'success')
			})
		})
	}

	#comments(): void {
		const card = this.#part(this.#element, '[data-conversation-comments]')
		const form = this.#part<HTMLFormElement>(card, 'form')
		const field = this.#part<HTMLTextAreaElement>(form, 'textarea')
		const line = this.#part(form, '[data-conversation-state]')
		const clear = this.#part(form, '[data-conversation-clear]')
		const list = this.#part(card, '[data-conversation-list]')
		for (const vote of list.querySelectorAll<HTMLElement>('[data-conversation-vote]'))
			this.#listen(vote, 'click', () => this.#vote(vote, line))
		for (const button of list.querySelectorAll<HTMLElement>('[data-conversation-answer-to]'))
			this.#listen(button, 'click', () => {
				this.#address(form, button.closest<HTMLElement>('[data-conversation-comment]'))
				field.focus()
			})
		this.#listen(clear, 'click', () => {
			field.focus()
			this.#address(form, null)
		})
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			const text = field.value.trim()
			if (text === '') {
				this.#state(line, 'Write a comment first.', 'warning')
				field.focus()
				return
			}
			const post = this.#clone(card, 'post')
			this.#stamp(post)
			this.#part(post, '[data-conversation-words]').innerText = text
			const target = form.dataset.conversationTarget
			const comment = [...list.querySelectorAll<HTMLElement>('[data-conversation-comment]')].find(
				(item) => item.dataset.conversationComment === target,
			)
			if (comment) this.#part(comment, '[data-conversation-replies]').append(post)
			else list.append(post)
			field.value = ''
			this.#address(form, null)
			// The count changes with each post, so two posts in one minute both change the line.
			const count = list.querySelectorAll('.avatar').length
			this.#state(line, `Posted at ${this.#clock()}. ${count} comments.`, 'success')
		})
	}

	// Points the one form at a comment to reply to, or back at the record.
	#address(form: HTMLFormElement, comment: HTMLElement | null): void {
		const author = comment?.dataset.conversationComment
		if (author === undefined) delete form.dataset.conversationTarget
		else form.dataset.conversationTarget = author
		this.#part(form, '[data-conversation-label]').textContent =
			author === undefined ? 'Comment' : `Reply to ${author}`
		this.#part(form, '[data-conversation-clear]').classList.toggle(
			'invisible',
			author === undefined,
		)
	}

	#vote(vote: HTMLElement, line: HTMLElement): void {
		const level = this.#part(vote, '.level')
		const badge = this.#part(vote, '.badge')
		const voted = level.firstElementChild?.classList.contains('active') === true
		const count = Number(vote.dataset.conversationVote) + (voted ? 1 : 0)
		this.#swap(level, voted ? 1 : 0)
		this.#part<SVGUseElement>(vote, 'use').setAttribute(
			'href',
			`#conversation-glyph-hand-thumbs-up${voted ? '-fill' : ''}`,
		)
		badge.classList.toggle('bg-body-secondary', !voted)
		badge.classList.toggle('text-body', !voted)
		badge.classList.toggle('bg-success-subtle', voted)
		badge.classList.toggle('text-success-emphasis', voted)
		badge.textContent = String(count)
		this.#state(
			line,
			`${voted ? 'Vote added' : 'Vote removed'}. ${count} ${count === 1 ? 'vote' : 'votes'}.`,
			voted ? 'success' : 'secondary',
		)
	}

	#agent(): void {
		const host = this.#part(this.#element, '[data-conversation-agent]')
		const list = this.#part(host, '[data-conversation-turns]')
		const anchor = this.#part(list, '[data-conversation-anchor]')
		const level = this.#part(host, '[data-conversation-confirm]')
		const form = this.#part<HTMLFormElement>(level, '[data-conversation-approve]')
		const proposal = this.#part(form, '[data-conversation-proposal]')
		const departure = this.#part<HTMLSelectElement>(form, '[data-conversation-departure]')
		const approve = this.#part(form, '[type="submit"]')
		const decline = this.#part(form, '[data-conversation-decline]')
		const line = this.#part(level, '[data-conversation-state]')
		const undo = this.#part(level, '[data-conversation-undo]')
		this.#listen(departure, 'change', () => {
			const [date = '2027-01-22', port = 'Antwerp'] = departure.value.split('|')
			proposal.textContent = `Move HL-24072 to the sailing of ${date} from ${port}. The customer gets a message.`
		})
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			const [date = '2027-01-22', port = 'Antwerp'] = departure.value.split('|')
			this.#toggleTurn(anchor, false)
			const tool = this.#clone(host, 'agent-tool')
			this.#wireTurn(tool)
			this.#part(tool, '[data-conversation-call]').textContent = 'reschedule_shipment'
			this.#part(tool, '[data-conversation-sent]').textContent = JSON.stringify({
				shipment: 'HL-24072',
				departure: date,
				port,
			})
			this.#part(tool, '[data-conversation-received]').textContent = JSON.stringify({
				status: 'booked',
				departure: date,
				notified: true,
			})
			const summary = `Done. HL-24072 sails on ${date}.`
			const reply = this.#clone(host, 'agent-turn')
			this.#wireTurn(reply)
			this.#part(reply, '[data-conversation-summary]').textContent = summary
			this.#part(reply, '[data-conversation-words]').textContent =
				`${summary} The customer message from ${port} is queued.`
			list.append(tool, reply)
			this.#swap(level, 1)
			this.#state(line, 'Approved.', 'success')
			undo.focus()
		})
		this.#listen(decline, 'click', () => {
			this.#toggleTurn(anchor, false)
			const reply = this.#clone(host, 'agent-turn')
			this.#wireTurn(reply)
			this.#part(reply, '[data-conversation-summary]').textContent = 'No change made.'
			this.#part(reply, '[data-conversation-words]').textContent =
				'No change made. HL-24072 stays on its current schedule.'
			list.append(reply)
			this.#swap(level, 1)
			this.#state(line, 'Declined.', 'secondary')
			undo.focus()
		})
		this.#listen(undo, 'click', () => {
			for (const added of list.querySelectorAll('[data-conversation-added]')) added.remove()
			this.#toggleTurn(anchor, true)
			this.#swap(level, 0)
			this.#state(line, 'Waiting for approval.', 'secondary')
			approve.focus()
		})
	}

	#wireTurn(item: Element): void {
		const toggle = this.#part(item, 'button')
		const panel = this.#part(item, '.accordion-collapse')
		this.#turns += 1
		panel.id = `conversation-agent-${this.#turns}`
		toggle.dataset.bsTarget = `#${panel.id}`
		toggle.setAttribute('aria-controls', panel.id)
	}

	#toggleTurn(item: Element, open: boolean): void {
		const toggle = this.#part(item, 'button')
		const panel = this.#part(item, '.accordion-collapse')
		toggle.classList.toggle('collapsed', !open)
		toggle.setAttribute('aria-expanded', String(open))
		panel.classList.toggle('show', open)
	}
}
