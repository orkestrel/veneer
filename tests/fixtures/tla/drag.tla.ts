// Traces: src/browser/VeneerDrag.ts:214-219, src/browser/VeneerDrag.ts:256-288, src/browser/VeneerDrag.ts:500-523, src/browser/VeneerDrag.ts:662-681, src/browser/VeneerDrag.ts:683-693, src/browser/VeneerDrag.ts:695-703, src/browser/VeneerDrag.ts:706-711, src/browser/VeneerDrag.ts:740-749, src/browser/VeneerDrag.ts:780-790, src/browser/VeneerDrag.ts:1216-1221, src/browser/VeneerDrag.ts:1227-1385, src/browser/VeneerDrag.ts:1432-1444, src/browser/VeneerDrag.ts:1466-1493, src/browser/VeneerDrag.ts:1503-1593, src/browser/VeneerDrag.ts:1595-1621

// The source holds a touch that can cross into the peer, and each host takes key steps of its own.
// Every action between a begin and its report is a call a listener makes inside the event.
interface DragState {
	phase: Record<'source' | 'peer', 'idle' | 'active' | 'deferred' | 'final'>
	step: Record<'source' | 'peer', boolean>
	touch: 'none' | 'armed' | 'held'
	over: boolean
	asking: boolean
	painted: boolean
	taken: boolean
	movedAt: 'none' | 'live' | 'ended'
	focus: 'anchor' | 'page' | 'field'
	restoredFrom: 'none' | 'page' | 'field'
	destroyed: Record<'source' | 'peer', boolean>
}

const state: DragState = {
	phase: { source: 'idle', peer: 'idle' },
	step: { source: false, peer: false },
	touch: 'none',
	over: false,
	asking: false,
	painted: false,
	taken: false,
	movedAt: 'none',
	focus: 'anchor',
	restoredFrom: 'none',
	destroyed: { source: false, peer: false },
}

function release(host: 'source' | 'peer'): void {
	state.step[host] = false
	if (host === 'peer') return
	state.touch = 'none'
	state.over = false
	state.painted = false
}

function take(): void {
	if (!state.over || state.phase.peer !== 'idle') return
	state.taken = true
	state.phase.peer = 'active'
}

export function press(): void {
	if (state.destroyed.source || state.phase.source !== 'idle' || state.touch !== 'none') return
	if (state.asking) return
	state.touch = 'armed'
}

export function travel(): void {
	if (state.phase.source === 'idle' && state.touch === 'armed') state.touch = 'held'
}

export function cross(): void {
	if (state.phase.source !== 'idle' || state.touch !== 'held' || state.destroyed.peer) return
	state.over = true
	state.asking = true
}

// The peer's refusal handler returns, whatever it called, and the peer draws what it answered.
export function answer(): void {
	if (!state.asking) return
	state.asking = false
	if (state.touch !== 'held' || state.destroyed.peer) return
	state.painted = true
}

export function divert(): void {
	if (state.phase.source === 'active') state.focus = 'field'
}

export function leave(): void {
	if (state.phase.source !== 'idle' || state.asking) return
	state.over = false
	state.painted = false
}

export function chord(host: 'source' | 'peer'): void {
	if (state.destroyed[host] || state.phase[host] !== 'idle') return
	if (host === 'source' && state.touch !== 'none') return
	state.step[host] = true
	state.phase[host] = 'active'
}

export function lift(): void {
	if (state.phase.source !== 'idle' || state.touch !== 'held' || state.asking) return
	take()
	state.phase.source = 'active'
}

export function commit(host: 'source' | 'peer'): void {
	if (state.phase[host] !== 'active' || state.destroyed[host]) return
	if (!state.step[host] && (host === 'peer' || !state.taken)) return
	if (host === 'source' && state.taken && state.destroyed.peer) return
	if (host === 'source' && state.taken && state.phase.peer === 'deferred') return
	state.movedAt = state.taken && state.phase.peer === 'deferred' ? 'ended' : 'live'
	if (host === 'source' && state.focus === 'anchor') state.focus = 'page'
}

export function finish(host: 'source' | 'peer'): void {
	if (host === 'peer' && state.taken) return
	if (state.phase[host] !== 'active' && state.phase[host] !== 'deferred') return
	state.phase[host] = 'final'
	release(host)
	if (host === 'peer' || state.destroyed.source || state.focus === 'anchor') return
	if (state.focus === 'field') return
	state.restoredFrom = state.focus
	state.focus = 'anchor'
}

export function report(host: 'source' | 'peer'): void {
	if (state.phase[host] !== 'final') return
	state.phase[host] = 'idle'
	if (host === 'peer' || !state.taken) return
	if (state.phase.peer === 'deferred') release('peer')
	state.phase.peer = 'idle'
	state.taken = false
}

export function end(host: 'source' | 'peer'): void {
	if (state.destroyed[host] || state.phase[host] === 'final') return
	if (state.phase[host] !== 'idle') {
		state.phase[host] = 'deferred'
		return
	}
	if (host === 'peer' || state.touch === 'none') return
	take()
	state.phase.source = 'final'
	release('source')
}

export function destroy(host: 'source' | 'peer'): void {
	state.destroyed[host] = true
	release(host)
	state.over = false
	state.painted = false
}

export function freesTakenPeer(): boolean {
	return (
		(!state.taken || state.phase.source !== 'idle') &&
		(state.phase.peer === 'idle' ||
			state.phase.peer === 'final' ||
			state.taken ||
			state.step.peer ||
			state.destroyed.peer)
	)
}

export function holdsOneGesture(): boolean {
	return state.touch === 'none' || !state.step.source
}

export function paintsUnderTouch(): boolean {
	return !state.painted || (state.over && state.touch === 'held')
}

export function movesOnlyLiveHosts(): boolean {
	return state.movedAt !== 'ended'
}

export function returnsFocus(): boolean {
	return state.phase.source !== 'idle' || state.focus !== 'page' || state.destroyed.source
}

export function keepsDivertedFocus(): boolean {
	return state.restoredFrom !== 'field'
}

export function releasesOnDestroy(): boolean {
	return (
		(!state.destroyed.source || (state.touch === 'none' && !state.step.source)) &&
		(!state.destroyed.peer || (!state.painted && !state.step.peer))
	)
}
