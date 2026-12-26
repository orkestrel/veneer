// Traces: src/browser/VeneerTree.ts:160-172, src/browser/VeneerTree.ts:304-346, src/browser/VeneerTree.ts:436-458, src/browser/VeneerTree.ts:962-1081
interface BranchState {
	slot: 'none' | 'first' | 'second'
	phase: Record<'first' | 'second', 'idle' | 'pending' | 'settled'>
	aborted: Record<'first' | 'second', 'none' | 'caller' | 'load'>
	abortedAt: 'none' | 'caller' | 'load'
	children: 'none' | 'first' | 'second'
	busy: boolean
	enabled: boolean
	destroyed: boolean
	records: boolean
	sentence: 'none' | 'current' | 'stale'
}

const state: BranchState = {
	slot: 'none',
	phase: { first: 'idle', second: 'idle' },
	aborted: { first: 'none', second: 'none' },
	abortedAt: 'none',
	children: 'none',
	busy: false,
	enabled: true,
	destroyed: false,
	records: false,
	sentence: 'none',
}

function abort(source: 'caller' | 'load'): void {
	if (state.slot !== 'none') state.aborted[state.slot] = source
	state.slot = 'none'
	state.busy = false
}

export function expand(request: 'first' | 'second'): void {
	if (state.destroyed || !state.enabled || state.children !== 'none') return
	if (state.slot !== 'none' || state.phase[request] !== 'idle') return
	state.slot = request
	state.phase[request] = 'pending'
	state.busy = true
}

export function fulfill(request: 'first' | 'second'): void {
	if (state.phase[request] !== 'pending') return
	state.phase[request] = 'settled'
	if (state.aborted[request] === 'none' && !state.destroyed && state.enabled) {
		if (state.records) state.sentence = 'none'
		state.records = false
		state.children = request
		state.abortedAt = state.aborted[request]
		state.slot = 'none'
		state.busy = false
	}
	if (state.slot === request) abort('load')
}

export function reject(request: 'first' | 'second'): void {
	if (state.phase[request] !== 'pending') return
	state.phase[request] = 'settled'
	if (state.aborted[request] !== 'none' || state.destroyed) return
	state.abortedAt = state.aborted[request]
	state.slot = 'none'
	state.busy = false
}

export function collapse(): void {
	if (state.destroyed) return
	abort('caller')
}

export function disable(): void {
	state.enabled = false
}

export function move(): void {
	if (state.destroyed || !state.enabled) return
	state.records = false
	state.sentence = 'current'
}

export function append(): void {
	if (state.destroyed) return
	state.records = true
	if (state.sentence === 'current') state.sentence = 'stale'
}

export function observe(): void {
	if (!state.records) return
	state.records = false
	state.sentence = 'none'
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	abort('caller')
	state.children = 'none'
	state.records = false
	state.sentence = 'none'
}

export function settlesOnlyLiveRequest(): boolean {
	return state.abortedAt === 'none'
}

export function abortsOnlyOwnRequest(): boolean {
	return (
		(state.aborted.first !== 'load' || state.phase.first === 'settled') &&
		(state.aborted.second !== 'load' || state.phase.second === 'settled')
	)
}

export function marksBusyWhilePending(): boolean {
	return (
		state.busy === (state.slot !== 'none') &&
		(state.slot === 'none' || state.phase[state.slot] === 'pending')
	)
}

export function clearsStaleSentence(): boolean {
	return state.sentence !== 'stale' || state.records
}

export function releasesOnDestroy(): boolean {
	return !state.destroyed || (state.slot === 'none' && state.children === 'none')
}
