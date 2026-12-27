// Traces: src/browser/VeneerEditor.ts:217-253, src/browser/VeneerEditor.ts:256-272, src/browser/VeneerEditor.ts:275-287, src/browser/VeneerEditor.ts:297-380, src/browser/VeneerEditor.ts:500-511, src/browser/VeneerEditor.ts:524-543, src/browser/VeneerEditor.ts:546-553, src/browser/VeneerEditor.ts:563-575, src/browser/VeneerEditor.ts:776-791
interface EditorState {
	region: 0 | 1 | 2 | 3
	control: 0 | 1 | 2 | 3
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
}

const state: EditorState = {
	region: 0,
	control: 0,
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
}

function rebuild(): void {
	state.rebuiltAt = state.control === state.region
	state.lostAt = state.composing
	state.region = state.control
}

function draw(): void {
	if (state.destroyed) return
	state.waiting = state.composing && state.control !== state.region
	if (state.composing) return
	if (state.control === state.region) return
	rebuild()
}

function sync(): void {
	if (state.control === state.region) return
	if (state.waiting || state.reset !== 'none') return
	state.revertedAt = state.waiting || state.reset !== 'none'
	state.control = state.region
	// A binding hears the write and asks for a refresh in the same step.
	draw()
}

export function type(turn: 1 | 2): void {
	if (state.destroyed || state.region !== turn - 1) return
	state.region = turn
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

export function read(): void {
	if (state.destroyed) return
	state.missedAt = !state.waiting && state.reset === 'none' && state.control !== state.region
}

export function write(): void {
	if (state.destroyed || state.written || state.reset !== 'none') return
	state.written = true
	state.control = 3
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
	const answer = state.reset
	state.reset = 'none'
	if (answer === 'taken') draw()
	else if (!state.destroyed) sync()
	state.erasedAt = answer === 'prevented' && state.region !== before
}

export function destroy(): void {
	if (state.destroyed) return
	state.missedAt = !state.waiting && state.reset === 'none' && state.control !== state.region
	state.waiting = false
	state.destroyed = true
}

export function holdsTheRegion(): boolean {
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
