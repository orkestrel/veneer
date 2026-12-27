// Traces: src/browser/VeneerDrag.ts:213-218, src/browser/VeneerDrag.ts:256-284, src/browser/VeneerDrag.ts:496-519, src/browser/VeneerDrag.ts:657-676, src/browser/VeneerDrag.ts:678-688, src/browser/VeneerDrag.ts:690-698, src/browser/VeneerDrag.ts:701-706, src/browser/VeneerDrag.ts:735-744, src/browser/VeneerDrag.ts:775-785, src/browser/VeneerDrag.ts:1195-1200, src/browser/VeneerDrag.ts:1204-1369, src/browser/VeneerDrag.ts:1416-1428, src/browser/VeneerDrag.ts:1450-1477, src/browser/VeneerDrag.ts:1487-1577, src/browser/VeneerDrag.ts:1579-1603

// The source holds a touch that can cross into the peer, and each host takes key steps of its own.
// Every action between a begin and its report is a call a listener makes inside the event.
interface DragState {
	phase: Record<'source' | 'peer', 'idle' | 'moving' | 'ending' | 'finishing'>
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
	state.phase.peer = 'moving'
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
	if (state.phase.source === 'moving') state.focus = 'field'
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
	state.phase[host] = 'moving'
}

export function lift(): void {
	if (state.phase.source !== 'idle' || state.touch !== 'held' || state.asking) return
	take()
	state.phase.source = 'moving'
}

export function commit(host: 'source' | 'peer'): void {
	if (state.phase[host] !== 'moving' || state.destroyed[host]) return
	if (!state.step[host] && (host === 'peer' || !state.taken)) return
	if (host === 'source' && state.taken && state.destroyed.peer) return
	if (host === 'source' && state.taken && state.phase.peer === 'ending') return
	state.movedAt = state.taken && state.phase.peer === 'ending' ? 'ended' : 'live'
	if (host === 'source' && state.focus === 'anchor') state.focus = 'page'
}

export function finish(host: 'source' | 'peer'): void {
	if (host === 'peer' && state.taken) return
	if (state.phase[host] !== 'moving' && state.phase[host] !== 'ending') return
	state.phase[host] = 'finishing'
	release(host)
	if (host === 'peer' || state.destroyed.source || state.focus === 'anchor') return
	if (state.focus === 'field') return
	state.restoredFrom = state.focus
	state.focus = 'anchor'
}

export function report(host: 'source' | 'peer'): void {
	if (state.phase[host] !== 'finishing') return
	state.phase[host] = 'idle'
	if (host === 'peer' || !state.taken) return
	if (state.phase.peer === 'ending') release('peer')
	state.phase.peer = 'idle'
	state.taken = false
}

export function end(host: 'source' | 'peer'): void {
	if (state.destroyed[host] || state.phase[host] === 'finishing') return
	if (state.phase[host] !== 'idle') {
		state.phase[host] = 'ending'
		return
	}
	if (host === 'peer' || state.touch === 'none') return
	take()
	state.phase.source = 'finishing'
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
			state.phase.peer === 'finishing' ||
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
