// Traces: app/browser/Playground.ts:72-79, app/browser/Playground.ts:251-262, app/browser/Playground.ts:264-296, app/browser/Playground.ts:298-315
interface PlaygroundState {
	text: 'authored' | 'edited' | 'faulty'
	timer: boolean
	held: boolean
	script: 'authored' | 'edited'
	reset: boolean
	destroyed: boolean
}

const state: PlaygroundState = {
	text: 'authored',
	timer: false,
	held: false,
	script: 'authored',
	reset: false,
	destroyed: false,
}

export function edit(text: 'authored' | 'edited' | 'faulty'): void {
	if (state.destroyed) return
	state.text = text
	state.reset = text !== 'authored' || state.held
	state.timer = true
}

export function elapse(): void {
	if (!state.timer) return
	state.timer = false
	if (state.text === 'authored' && !state.held) return
	if (state.text === 'faulty') return
	state.held = true
	state.script = 'edited'
}

export function restore(): void {
	if (state.destroyed || !state.reset) return
	state.timer = false
	state.held = false
	state.script = 'authored'
	state.text = 'authored'
	state.reset = false
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	state.timer = false
	state.held = false
}

export function resetsWhatRuns(): boolean {
	return !state.held || state.reset
}

export function showsRunningScript(): boolean {
	return state.destroyed || (state.script === 'edited') === state.held
}

export function endsEveryScope(): boolean {
	return !state.destroyed || !state.held
}
