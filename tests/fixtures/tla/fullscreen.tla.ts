// Traces: src/browser/VeneerFullscreen.ts:40-45, src/browser/VeneerFullscreen.ts:75-88, src/browser/VeneerFullscreen.ts:100-106, src/browser/VeneerFullscreen.ts:109-153, src/browser/VeneerFullscreen.ts:156-181
interface FullscreenState {
	outer: boolean
	active: boolean
	pressed: boolean
	destroyed: boolean
	enters: Record<'first' | 'second', boolean>
	events: Array<'entry' | 'page'>
	refusals: number
	unrelayed: number
	exits: Record<'first' | 'second', boolean>
}

const state: FullscreenState = {
	outer: true,
	active: false,
	pressed: false,
	destroyed: false,
	enters: { first: false, second: false },
	events: [],
	refusals: 0,
	unrelayed: 0,
	exits: { first: false, second: false },
}

function change(): void {
	if (state.destroyed) return
	state.pressed = state.active
}

export function enter(caller: 'first' | 'second'): void {
	if (state.destroyed || state.active) return
	if (state.enters.first || state.enters.second) return
	state.enters[caller] = true
}

export function grant(caller: 'first' | 'second'): void {
	if (!state.enters[caller] || !state.outer) return
	state.enters[caller] = false
	state.active = true
	change()
}

export function refuse(caller: 'first' | 'second'): void {
	if (!state.enters[caller] || state.events.length === 2) return
	state.enters[caller] = false
	state.refusals += 1
	state.events.push('entry')
}

export function request(): void {
	if (state.destroyed || state.events.length === 2) return
	state.unrelayed += 1
	state.events.push('page')
}

export function deliver(): void {
	if (state.events.length === 0) return
	state.events.shift()
	if (state.destroyed) return
	if (state.refusals > 0) {
		state.refusals -= 1
		return
	}
	state.unrelayed -= 1
}

export function exit(caller: 'first' | 'second'): void {
	if (state.destroyed || !state.active) return
	if (state.exits.first || state.exits.second) return
	state.exits[caller] = true
}

export function leave(caller: 'first' | 'second'): void {
	if (!state.exits[caller]) return
	state.exits[caller] = false
	if (state.active) state.active = false
	else state.outer = false
	change()
}

export function destroy(): void {
	state.destroyed = true
	state.pressed = false
}

// A replacement controller binds after the old one ends, with no request or native event left between them.
export function replace(): void {
	if (!state.destroyed || state.events.length > 0) return
	if (state.enters.first || state.enters.second || state.exits.first || state.exits.second) return
	state.destroyed = false
	state.refusals = 0
	state.unrelayed = 0
	state.pressed = state.active
}

export function keepsOuterSession(): boolean {
	return state.outer
}

export function relaysPageRefusal(): boolean {
	return state.destroyed || state.events.length > 0 || state.unrelayed <= 0
}

export function reportsOwnRefusalOnce(): boolean {
	return state.unrelayed >= 0
}

export function runsOneEntryAtATime(): boolean {
	return !state.enters.first || !state.enters.second
}

export function projectsActive(): boolean {
	return state.destroyed ? !state.pressed : state.pressed === state.active
}
