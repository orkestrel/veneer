// Traces: src/browser/VeneerEditor.ts:503-514, src/browser/VeneerEditor.ts:597-610, src/browser/VeneerEditor.ts:613-632, src/browser/VeneerEditor.ts:668-709, src/browser/VeneerEditor.ts:779-794, src/browser/VeneerEditor.ts:810-815, src/browser/VeneerEditor.ts:842-888, src/browser/VeneerEditor.ts:902-920
interface HistoryState {
	first: 0 | 1 | 2
	second: 0 | 1 | 2
	at: 0 | 1 | 2
	depth: 0 | 1 | 2 | 3 | 4
	composing: boolean
	broken: boolean
	stale: boolean
	strayAt: boolean
}

const state: HistoryState = {
	first: 0,
	second: 0,
	at: 0,
	depth: 0,
	composing: false,
	broken: false,
	stale: false,
	strayAt: false,
}

function mend(): void {
	if (state.composing || !state.broken) return
	// The repair is a step of the browser behind the change, and one step of the editor holds both.
	state.depth += 1
	if (state.at === 1) state.first = 2
	else state.second = 2
	state.broken = false
}

export function change(result: 'whole' | 'broken'): void {
	if (state.at === 2 || state.broken) return
	if (state.at === 0) {
		state.first = 1
		state.second = 0
	} else state.second = 1
	state.at += 1
	state.depth += 1
	state.broken = result === 'broken'
	mend()
}

export function compose(): void {
	state.composing = true
}

export function commit(): void {
	if (!state.composing) return
	state.composing = false
	mend()
}

export function undo(): void {
	if (state.composing) return
	if (state.at === 0) return
	if (state.depth === 0) {
		state.strayAt = state.stale
		return
	}
	state.depth -= state.at === 1 ? state.first : state.second
	state.at -= 1
}

export function redo(): void {
	if (state.composing || state.at === 2) return
	const size = state.at === 0 ? state.first : state.second
	if (size === 0) return
	state.depth += size
	state.at += 1
}

export function write(): void {
	if (state.composing) return
	state.first = 0
	state.second = 0
	state.at = 0
	state.depth = 0
	state.stale = true
}

export function takesWholeSteps(): boolean {
	if (state.at === 0) return state.depth === 0
	return state.depth === (state.at === 1 ? state.first : state.first + state.second)
}

export function keepsEachBox(): boolean {
	return state.composing || !state.broken
}

export function keepsTheWrite(): boolean {
	return !state.strayAt
}
