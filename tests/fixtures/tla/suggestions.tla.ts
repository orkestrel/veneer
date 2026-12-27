// Traces: src/browser/VeneerCombobox.ts:304-310, src/browser/VeneerCombobox.ts:317-356, src/browser/VeneerCombobox.ts:552-574, src/browser/VeneerCombobox.ts:615-637, src/browser/VeneerListbox.ts:265-304, src/browser/VeneerListbox.ts:386-420, src/browser/VeneerListbox.ts:1028-1202
interface SuggestionsState {
	text: 'committed' | 'typed'
	slot: 'none' | 'committed' | 'typed'
	debounce: 'none' | 'committed' | 'typed'
	request: Record<'committed' | 'typed', 'none' | 'waiting' | 'asked' | 'aborted'>
	asked: 'none' | 'committed' | 'typed'
	sent: boolean
	rows: 'committed' | 'typed'
	busy: boolean
	expanded: boolean
	reset: Record<'first' | 'second', 'none' | 'native' | 'prevented'>
	stale: boolean
	destroyed: boolean
}

// The rows the select wrote answer the committed text until a source answers another.
const state: SuggestionsState = {
	text: 'committed',
	slot: 'none',
	debounce: 'none',
	request: { committed: 'none', typed: 'none' },
	asked: 'none',
	sent: false,
	rows: 'committed',
	busy: false,
	expanded: false,
	reset: { first: 'none', second: 'none' },
	stale: false,
	destroyed: false,
}

function live(query: 'committed' | 'typed'): boolean {
	const request = state.request[query]
	return request === 'waiting' || request === 'asked'
}

function abort(): void {
	const query = state.slot
	state.debounce = 'none'
	state.slot = 'none'
	if (query === 'none') return
	if (live(query)) state.asked = 'none'
	state.busy = false
	if (live(query)) state.request[query] = 'aborted'
}

function begin(query: 'committed' | 'typed'): void {
	abort()
	state.slot = query
	state.debounce = query
	state.request[query] = 'waiting'
	state.asked = query
	state.busy = true
}

function answered(): boolean {
	return state.asked === state.text || (!state.sent && state.text === 'committed')
}

function collapse(): void {
	abort()
	state.expanded = false
}

function reread(): void {
	if (state.text !== 'committed') collapse()
	state.text = 'committed'
}

// A person can type the committed text again, so each text supersedes a request for the other.
export function type(query: 'committed' | 'typed'): void {
	if (state.destroyed || state.text === query) return
	begin(query)
	state.text = query
	state.expanded = true
}

export function open(): void {
	if (state.destroyed || state.expanded) return
	if (!answered()) begin(state.text)
	state.expanded = true
}

export function ask(): void {
	const query = state.debounce
	if (query === 'none') return
	state.debounce = 'none'
	state.request[query] = 'asked'
	state.sent = true
}

export function reply(query: 'committed' | 'typed'): void {
	if (state.request[query] !== 'asked') return
	state.request[query] = 'none'
	state.rows = query
	state.busy = false
	state.expanded = true
}

export function dismiss(): void {
	if (state.destroyed) return
	collapse()
}

export function refresh(): void {
	if (state.destroyed) return
	reread()
}

export function reset(turn: 'first' | 'second', outcome: 'native' | 'prevented'): void {
	if (state.destroyed || state.reset[turn] !== 'none') return
	collapse()
	state.reset[turn] = outcome
	if (outcome === 'native') state.stale = true
}

export function settle(turn: 'first' | 'second'): void {
	const outcome = state.reset[turn]
	if (outcome === 'none') return
	state.reset[turn] = 'none'
	if (outcome === 'prevented') return
	state.stale = false
	reread()
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	collapse()
	state.reset.first = 'none'
	state.reset.second = 'none'
}

export function asksForFieldText(): boolean {
	return state.slot === 'none' || state.slot === state.text
}

export function abortsSuperseded(): boolean {
	return (
		(!live('committed') || state.slot === 'committed') && (!live('typed') || state.slot === 'typed')
	)
}

export function marksBusyWhilePending(): boolean {
	return state.busy === (live('committed') || live('typed'))
}

export function opensForTypedText(): boolean {
	return !state.expanded || state.busy || state.rows === state.text
}

export function rereadsEveryReset(): boolean {
	return (
		state.destroyed ||
		!state.stale ||
		state.reset.first === 'native' ||
		state.reset.second === 'native'
	)
}

export function releasesOnDestroy(): boolean {
	return (
		!state.destroyed ||
		(state.slot === 'none' &&
			state.debounce === 'none' &&
			!state.expanded &&
			state.reset.first === 'none' &&
			state.reset.second === 'none')
	)
}
