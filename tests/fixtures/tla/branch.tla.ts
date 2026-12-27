// Traces: src/browser/VeneerTree.ts:168-179, src/browser/VeneerTree.ts:309-315, src/browser/VeneerTree.ts:322-343, src/browser/VeneerTree.ts:430-454, src/browser/VeneerTree.ts:998-1005, src/browser/VeneerTree.ts:1009-1018, src/browser/VeneerTree.ts:1020-1042, src/browser/VeneerTree.ts:1044-1114, src/browser/VeneerTree.ts:1116-1121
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
	seat: 'beside' | 'apart'
	queued: boolean
	spokenAt: 'none' | 'beside' | 'apart'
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
	seat: 'beside',
	queued: false,
	spokenAt: 'none',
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
	state.seat = 'beside'
	state.queued = true
}

// The task of the sentence places the output again, and waits one task more, after the host moved.
export function speak(): void {
	if (!state.queued || state.destroyed) return
	if (state.seat === 'apart') {
		state.seat = 'beside'
		return
	}
	state.queued = false
	state.spokenAt = state.seat
}

// The application mounts the host late or gives it another parent, which leaves the output behind.
export function transplant(): void {
	if (!state.destroyed) state.seat = 'apart'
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
	state.queued = false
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

export function speaksBesideHost(): boolean {
	return state.spokenAt !== 'apart'
}

export function releasesOnDestroy(): boolean {
	return !state.destroyed || (state.slot === 'none' && state.children === 'none')
}
