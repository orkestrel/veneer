// Traces: src/browser/VeneerCombobox.ts:292-298, src/browser/VeneerCombobox.ts:305-342, src/browser/VeneerCombobox.ts:529-551, src/browser/VeneerListbox.ts:261-296, src/browser/VeneerListbox.ts:378-412, src/browser/VeneerListbox.ts:1020-1179
interface SuggestionsState {
	text: 'committed' | 'one' | 'two'
	slot: 'none' | 'one' | 'two'
	debounce: 'none' | 'one' | 'two'
	request: Record<'one' | 'two', 'none' | 'waiting' | 'asked' | 'answered' | 'aborted'>
	busy: boolean
	expanded: boolean
	reset: Record<'first' | 'second', 'none' | 'native' | 'prevented'>
	stale: boolean
	destroyed: boolean
}

const state: SuggestionsState = {
	text: 'committed',
	slot: 'none',
	debounce: 'none',
	request: { one: 'none', two: 'none' },
	busy: false,
	expanded: false,
	reset: { first: 'none', second: 'none' },
	stale: false,
	destroyed: false,
}

function live(query: 'one' | 'two'): boolean {
	const request = state.request[query]
	return request === 'waiting' || request === 'asked'
}

function abort(): void {
	const query = state.slot
	state.debounce = 'none'
	state.slot = 'none'
	if (query === 'none') return
	state.busy = false
	if (live(query)) state.request[query] = 'aborted'
}

function collapse(): void {
	abort()
	state.expanded = false
}

function reread(): void {
	if (state.text !== 'committed') collapse()
	state.text = 'committed'
}

export function type(query: 'one' | 'two'): void {
	if (state.destroyed || state.request[query] !== 'none') return
	abort()
	state.text = query
	state.slot = query
	state.debounce = query
	state.request[query] = 'waiting'
	state.busy = true
	state.expanded = true
}

export function ask(): void {
	const query = state.debounce
	if (query === 'none') return
	state.debounce = 'none'
	state.request[query] = 'asked'
}

export function reply(query: 'one' | 'two'): void {
	if (state.request[query] !== 'asked') return
	state.request[query] = 'answered'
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
	return (!live('one') || state.slot === 'one') && (!live('two') || state.slot === 'two')
}

export function marksBusyWhilePending(): boolean {
	return state.busy === (live('one') || live('two'))
}

export function opensForTypedText(): boolean {
	return !state.expanded || state.slot !== 'none'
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
