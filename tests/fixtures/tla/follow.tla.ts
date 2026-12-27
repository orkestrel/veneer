// Traces: src/browser/VeneerFollow.ts:70-84, src/browser/VeneerFollow.ts:110-136, src/browser/VeneerFollow.ts:138-161, src/browser/VeneerFollow.ts:171-194
interface FollowState {
	end: 'in' | 'out'
	seen: 'none' | 'in' | 'out'
	measured: 'in' | 'out'
	following: 'in' | 'out'
	dirty: boolean
	notice: boolean
	scrolling: boolean
	observing: boolean
	destroyed: boolean
}

const state: FollowState = {
	end: 'in',
	seen: 'none',
	measured: 'in',
	following: 'in',
	dirty: true,
	notice: false,
	scrolling: false,
	observing: true,
	destroyed: false,
}

function renew(): void {
	if (state.destroyed) return
	state.observing = true
	state.seen = 'none'
	state.dirty = true
}

export function scroll(end: 'in' | 'out'): void {
	state.end = end
	state.scrolling = true
	state.dirty = true
}

export function reshape(end: 'in' | 'out'): void {
	state.end = end
	state.dirty = true
}

export function measure(): void {
	if (!state.dirty || !state.observing) return
	state.dirty = false
	if (state.seen === state.end) return
	state.seen = state.end
	state.measured = state.end
	state.notice = true
}

export function deliver(ends: boolean): void {
	if (!state.notice || state.destroyed) return
	state.notice = false
	state.following = state.end
	if (ends) destroy()
	if (state.measured !== state.end) renew()
}

export function settle(): void {
	if (!state.scrolling) return
	state.scrolling = false
	if (state.destroyed) return
	state.following = state.end
	renew()
}

export function jump(): void {
	if (state.destroyed || state.end === 'out') return
	state.following = 'in'
	renew()
}

export function destroy(): void {
	state.destroyed = true
	state.observing = false
}

export function followsTheEnd(): boolean {
	return (
		state.destroyed ||
		state.dirty ||
		state.notice ||
		state.scrolling ||
		state.following === state.end
	)
}

export function observesWhileLive(): boolean {
	return !state.destroyed || !state.observing
}
