// Traces: src/browser/VeneerFullscreen.ts:38-41, src/browser/VeneerFullscreen.ts:72-88, src/browser/VeneerFullscreen.ts:95-114, src/browser/VeneerFullscreen.ts:126-152, src/browser/VeneerFullscreen.ts:168-181
interface FullscreenState {
	outer: boolean
	active: boolean
	pressed: boolean
	destroyed: boolean
	pending: boolean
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
	pending: false,
	events: [],
	refusals: 0,
	unrelayed: 0,
	exits: { first: false, second: false },
}

function change(): void {
	if (state.destroyed) return
	state.pressed = state.active
}

export function enter(): void {
	if (state.destroyed || state.active || state.pending) return
	state.pending = true
}

export function grant(): void {
	if (!state.pending || !state.outer) return
	state.pending = false
	state.active = true
	change()
}

export function refuse(): void {
	if (!state.pending || state.events.length === 2) return
	state.pending = false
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

export function keepsOuterSession(): boolean {
	return state.outer
}

export function relaysPageRefusal(): boolean {
	return state.destroyed || state.events.length > 0 || state.unrelayed <= 0
}

export function reportsOwnRefusalOnce(): boolean {
	return state.unrelayed >= 0
}

export function projectsActive(): boolean {
	return state.destroyed ? !state.pressed : state.pressed === state.active
}
