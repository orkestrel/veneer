// Traces: app/browser/Playground.ts:103-116, app/browser/Playground.ts:408-416, app/browser/Playground.ts:428-454, app/browser/Playground.ts:456-527, app/browser/Playground.ts:547-567
type Slot = 'first' | 'second'

interface PlaygroundState {
	current: 'none' | Slot
	timer: 'none' | Slot
	check: Record<Slot, 'idle' | 'active' | 'stale'>
	blob: Record<Slot, boolean>
	run: 'none' | Slot
	stage: 'authored' | Slot
	scopes: Record<Slot, boolean>
	custom: boolean
	script: 'authored' | 'markup' | 'custom'
	reset: boolean
	destroyed: boolean
}

const state: PlaygroundState = {
	current: 'none',
	timer: 'none',
	check: { first: 'idle', second: 'idle' },
	blob: { first: false, second: false },
	run: 'none',
	stage: 'authored',
	scopes: { first: false, second: false },
	custom: false,
	script: 'authored',
	reset: false,
	destroyed: false,
}

function abortChecks(): void {
	if (state.check.first === 'active') state.check.first = 'stale'
	if (state.check.second === 'active') state.check.second = 'stale'
	state.blob.first = false
	state.blob.second = false
}

export function editScript(slot: Slot): void {
	if (state.destroyed || state.run !== 'none' || state.check[slot] !== 'idle') return
	abortChecks()
	state.current = slot
	state.timer = slot
	state.custom = true
	state.script = 'custom'
	state.reset = true
}

export function editMarkup(slot: Slot): void {
	if (state.destroyed || state.run !== 'none' || state.check[slot] !== 'idle') return
	abortChecks()
	state.current = slot
	state.timer = slot
	if (!state.custom) state.script = 'markup'
	state.reset = true
}

export function elapse(): void {
	if (state.destroyed || state.timer === 'none') return
	const slot = state.timer
	state.timer = 'none'
	if (state.current !== slot) return
	state.check[slot] = 'active'
	state.blob[slot] = true
}

export function answer(slot: Slot, ok: boolean): void {
	if (state.check[slot] === 'idle') return
	state.check[slot] = 'idle'
	state.blob[slot] = false
	if (state.destroyed || state.current !== slot) return
	if (!ok) return
	state.scopes.first = false
	state.scopes.second = false
	state.run = slot
}

export function finish(slot: Slot): void {
	if (state.run !== slot) return
	state.run = 'none'
	state.scopes[slot] = true
	if (state.destroyed || state.current !== slot) {
		state.scopes[slot] = false
		return
	}
	state.stage = slot
}

export function restore(): void {
	if (state.destroyed || !state.reset) return
	state.timer = 'none'
	abortChecks()
	state.current = 'none'
	state.scopes.first = false
	state.scopes.second = false
	state.stage = 'authored'
	state.custom = false
	state.script = 'authored'
	state.reset = false
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	state.timer = 'none'
	abortChecks()
	state.current = 'none'
	state.scopes.first = false
	state.scopes.second = false
	state.stage = 'authored'
}

export function resetsWhatRuns(): boolean {
	return state.stage === 'authored' || state.reset
}

export function revokesEveryBlob(): boolean {
	return (
		(!state.blob.first || (state.check.first === 'active' && !state.destroyed)) &&
		(!state.blob.second || (state.check.second === 'active' && !state.destroyed))
	)
}

export function checksOnlyCurrent(): boolean {
	return (
		(state.check.first !== 'active' || state.current === 'first') &&
		(state.check.second !== 'active' || state.current === 'second')
	)
}

export function runsOnlyCurrent(): boolean {
	return state.run === 'none' || state.run === state.current || state.current === 'none'
}

export function keepsAuthoredOnReset(): boolean {
	return (
		state.current !== 'none' ||
		(state.stage === 'authored' && !state.scopes.first && !state.scopes.second)
	)
}

export function keepsCustomScript(): boolean {
	return state.destroyed || !state.custom || state.script === 'custom'
}

export function endsEveryScope(): boolean {
	return (
		!state.destroyed ||
		(state.timer === 'none' &&
			!state.blob.first &&
			!state.blob.second &&
			!state.scopes.first &&
			!state.scopes.second)
	)
}
