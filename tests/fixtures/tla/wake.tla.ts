// Traces: src/browser/VeneerWake.ts:39-46, src/browser/VeneerWake.ts:82-138, src/browser/VeneerWake.ts:144-163, src/browser/VeneerWake.ts:175-191
interface WakeState {
	current: 'none' | 'first' | 'second'
	held: 'none' | 'first' | 'second'
	pressed: boolean
	visible: boolean
	destroyed: boolean
	phase: Record<'first' | 'second', 'idle' | 'pending' | 'dropped'>
	live: Record<'first' | 'second', boolean>
}

const state: WakeState = {
	current: 'none',
	held: 'none',
	pressed: false,
	visible: true,
	destroyed: false,
	phase: { first: 'idle', second: 'idle' },
	live: { first: false, second: false },
}

function request(slot: 'first' | 'second'): void {
	if (state.destroyed || state.held !== 'none') return
	if (state.current !== 'none' || state.phase[slot] !== 'idle') return
	state.current = slot
	state.pressed = true
	state.phase[slot] = 'pending'
}

function drop(): void {
	if (state.phase.first === 'pending') state.phase.first = 'dropped'
	if (state.phase.second === 'pending') state.phase.second = 'dropped'
	state.current = 'none'
	state.pressed = false
}

export function acquire(slot: 'first' | 'second'): void {
	request(slot)
}

export function grant(slot: 'first' | 'second'): void {
	if (state.phase[slot] === 'idle' || !state.visible) return
	state.phase[slot] = 'idle'
	state.live[slot] = true
	if (state.destroyed || state.current !== slot) {
		state.live[slot] = false
		return
	}
	state.current = 'none'
	state.held = slot
}

export function reject(slot: 'first' | 'second'): void {
	if (state.phase[slot] === 'idle') return
	state.phase[slot] = 'idle'
	if (state.destroyed || state.current !== slot) return
	state.current = 'none'
	state.pressed = false
}

export function release(): void {
	if (state.destroyed) return
	drop()
	if (state.held !== 'none') state.live[state.held] = false
	state.held = 'none'
}

export function revoke(): void {
	state.live.first = false
	state.live.second = false
	state.held = 'none'
}

export function hide(): void {
	state.visible = false
	revoke()
}

export function show(slot: 'first' | 'second'): void {
	if (state.visible) return
	state.visible = true
	if (state.pressed) request(slot)
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	if (state.held !== 'none') state.live[state.held] = false
	state.held = 'none'
	drop()
}

export function holdsEveryLock(): boolean {
	return (
		(!state.live.first || state.held === 'first') && (!state.live.second || state.held === 'second')
	)
}

export function locksOnlyWithIntent(): boolean {
	return state.pressed || (!state.live.first && !state.live.second)
}

export function keepsNewestRequest(): boolean {
	return (
		(state.phase.first !== 'pending' || (state.current === 'first' && state.pressed)) &&
		(state.phase.second !== 'pending' || (state.current === 'second' && state.pressed))
	)
}

export function releasesOnDestroy(): boolean {
	return !state.destroyed || (!state.live.first && !state.live.second && !state.pressed)
}
