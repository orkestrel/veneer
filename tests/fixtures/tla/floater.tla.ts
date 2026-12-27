// Traces: src/browser/VeneerFloater.ts:227-259, src/browser/VeneerFloater.ts:276-294, src/browser/VeneerFloater.ts:392-530
interface FloaterState {
	rest: 'authored' | 'placed'
	dom: 'authored' | 'placed' | 'live'
	gesture: 'none' | 'held' | 'moved'
	captured: boolean
	busy: 'none' | 'start' | 'move' | 'change' | 'end'
	fromGesture: boolean
	aborted: boolean
	pendingTo: 'authored' | 'placed'
	reentrant: boolean
	late: boolean
	destroyed: boolean
}

const state: FloaterState = {
	rest: 'authored',
	dom: 'authored',
	gesture: 'none',
	captured: false,
	busy: 'none',
	fromGesture: false,
	aborted: false,
	pendingTo: 'authored',
	reentrant: false,
	late: false,
	destroyed: false,
}

function startMove(target: 'authored' | 'placed', fromGesture: boolean): void {
	if (state.busy !== 'none') state.reentrant = true
	state.pendingTo = target
	state.fromGesture = fromGesture
	state.busy = 'move'
}

function recordDelivery(): void {
	if (state.destroyed) state.late = true
}

export function grab(): void {
	if (state.destroyed || state.busy !== 'none' || state.gesture !== 'none') return
	state.busy = 'start'
}

export function settleStart(verdict: 'accept' | 'veto' | 'destroy'): void {
	if (state.busy !== 'start') return
	if (verdict === 'destroy') {
		destroy()
		return
	}
	if (verdict === 'veto') {
		state.busy = 'none'
		return
	}
	state.busy = 'none'
	state.gesture = 'held'
	state.captured = true
	state.aborted = false
	state.dom = 'live'
}

export function travel(): void {
	if (state.destroyed || state.busy !== 'none' || state.gesture !== 'held') return
	state.gesture = 'moved'
}

export function interrupt(): void {
	if (state.destroyed || state.busy !== 'none' || state.gesture === 'none') return
	state.gesture = 'none'
	state.captured = false
	state.dom = state.rest
	state.aborted = true
	state.fromGesture = true
	state.busy = 'end'
}

export function release(target: 'same' | 'other'): void {
	if (state.destroyed || state.busy !== 'none' || state.gesture === 'none') return
	const moved = state.gesture === 'moved'
	state.gesture = 'none'
	state.captured = false
	if (!moved || target === 'same') {
		state.dom = state.rest
		state.aborted = false
		state.fromGesture = true
		state.busy = 'end'
		return
	}
	startMove(state.rest === 'authored' ? 'placed' : 'authored', true)
}

export function callMove(target: 'authored' | 'placed'): void {
	if (state.destroyed || state.gesture !== 'none') return
	if (state.busy !== 'none') return
	if (target === state.rest) return
	startMove(target, false)
}

export function settleMove(verdict: 'accept' | 'veto' | 'destroy'): void {
	if (state.busy !== 'move') return
	if (verdict === 'destroy') {
		destroy()
		return
	}
	if (verdict === 'veto') {
		state.dom = state.rest
		if (state.fromGesture) {
			state.aborted = true
			state.busy = 'end'
		} else state.busy = 'none'
		return
	}
	state.rest = state.pendingTo
	state.dom = state.rest
	state.aborted = false
	state.busy = 'change'
}

export function settleChange(ends: boolean): void {
	if (state.busy !== 'change') return
	recordDelivery()
	if (state.destroyed) {
		state.busy = 'none'
		return
	}
	if (ends) {
		destroy()
		return
	}
	if (state.fromGesture) state.busy = 'end'
	else state.busy = 'none'
}

export function settleEnd(ends: boolean): void {
	if (state.busy !== 'end') return
	recordDelivery()
	if (state.destroyed) {
		state.busy = 'none'
		return
	}
	if (ends) {
		destroy()
		return
	}
	state.busy = 'none'
	state.fromGesture = false
}

export function destroy(): void {
	state.destroyed = true
	state.gesture = 'none'
	state.captured = false
	state.fromGesture = false
	state.busy = 'none'
	state.dom = 'authored'
}

export function keepsRestAtIdle(): boolean {
	return (
		state.destroyed ||
		state.gesture !== 'none' ||
		state.busy !== 'none' ||
		(state.dom === state.rest && !state.captured)
	)
}

export function blocksReentrantMove(): boolean {
	return !state.reentrant
}

export function restoresOnInterrupt(): boolean {
	return state.destroyed || !state.aborted || state.dom === state.rest
}

export function staysSilentAfterDestroy(): boolean {
	return !state.late
}

export function releasesOnDestroy(): boolean {
	return (
		!state.destroyed || (!state.captured && state.gesture === 'none' && state.dom === 'authored')
	)
}
