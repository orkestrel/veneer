// Traces: src/browser/VeneerEditor.ts:217-228, src/browser/VeneerEditor.ts:231-240, src/browser/VeneerEditor.ts:269-283, src/browser/VeneerEditor.ts:297-309, src/browser/VeneerEditor.ts:348-357, src/browser/VeneerEditor.ts:370-411
interface EditorState {
	region: 0 | 1 | 2 | 3
	control: 0 | 1 | 2 | 3
	stale: boolean
	composing: boolean
	waiting: boolean
	reset: 'none' | 'taken' | 'prevented'
	written: boolean
	destroyed: boolean
	missedAt: boolean
	lostAt: boolean
	revertedAt: boolean
	erasedAt: boolean
	rebuiltAt: boolean
	leftAt: boolean
}

const state: EditorState = {
	region: 0,
	control: 0,
	stale: false,
	composing: false,
	waiting: false,
	reset: 'none',
	written: false,
	destroyed: false,
	missedAt: false,
	lostAt: false,
	revertedAt: false,
	erasedAt: false,
	rebuiltAt: false,
	leftAt: false,
}

function rebuild(): void {
	state.rebuiltAt = state.control === state.region
	state.lostAt = state.composing
	state.region = state.control
	state.stale = false
}

function draw(): void {
	if (state.destroyed) return
	state.waiting = true
	if (state.composing) return
	state.waiting = false
	if (state.control === state.region) return
	rebuild()
}

function sync(): void {
	if (!state.stale) return
	if (state.waiting || state.reset !== 'none') return
	state.revertedAt = state.waiting || state.reset !== 'none'
	state.control = state.region
	state.stale = false
	// A binding hears the write and asks for a refresh in the same step.
	draw()
}

export function type(turn: 1 | 2): void {
	if (state.destroyed || state.region !== turn - 1) return
	state.region = turn
	state.stale = true
}

export function command(turn: 1 | 2): void {
	if (state.destroyed || state.composing || state.region !== turn - 1) return
	state.region = turn
	state.stale = true
	sync()
}

export function compose(): void {
	if (!state.destroyed) state.composing = true
}

export function commit(): void {
	if (!state.composing) return
	state.composing = false
	if (state.waiting) draw()
}

export function leave(): void {
	if (!state.destroyed) sync()
}

export function read(): void {
	if (state.destroyed) return
	sync()
	state.missedAt = !state.waiting && state.reset === 'none' && state.control !== state.region
}

export function write(): void {
	if (state.destroyed || state.written || state.reset !== 'none') return
	state.written = true
	state.control = 3
	state.stale = false
	draw()
}

export function reset(answer: 'taken' | 'prevented'): void {
	if (state.destroyed || state.reset !== 'none') return
	state.reset = answer
	if (answer === 'taken') state.control = 0
}

export function settle(): void {
	if (state.reset === 'none') return
	const before = state.region
	if (state.reset === 'taken') draw()
	state.erasedAt = state.reset === 'prevented' && state.region !== before
	state.reset = 'none'
}

export function destroy(): void {
	if (state.destroyed) return
	sync()
	state.leftAt = !state.waiting && state.reset === 'none' && state.control !== state.region
	state.waiting = false
	state.destroyed = true
}

export function readsTheRegion(): boolean {
	return !state.missedAt
}

export function keepsTheComposition(): boolean {
	return !state.lostAt
}

export function keepsTheReset(): boolean {
	return !state.revertedAt
}

export function keepsThePrevented(): boolean {
	return !state.erasedAt
}

export function keepsItsOwnWrite(): boolean {
	return !state.rebuiltAt
}

export function writesOnDestroy(): boolean {
	return !state.leftAt
}
