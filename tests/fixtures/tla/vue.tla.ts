// Traces: src/vue/helpers.ts:47-105
interface VueState {
	phase: 'created' | 'mounted' | 'unmounted'
	active: boolean
	node: 'none' | 'first' | 'second'
	host: 'none' | 'first' | 'second'
	refQueued: boolean
	held: 'none' | 'first' | 'second'
	suspense: boolean
	leaveQueued: boolean
	enterQueued: boolean
	live: { first: boolean; second: boolean }
	ref: 'none' | 'first' | 'second'
	calls: number
}

const state: VueState = {
	phase: 'created',
	active: false,
	node: 'none',
	host: 'none',
	refQueued: false,
	held: 'none',
	suspense: false,
	leaveQueued: false,
	enterQueued: false,
	live: { first: false, second: false },
	ref: 'none',
	calls: 0,
}

function end(): void {
	if (state.ref !== 'none') state.live[state.ref] = false
	state.ref = 'none'
}

function drop(): void {
	if (state.held === 'none') return
	state.held = 'none'
	end()
	state.enterQueued = true
}

function liveHost(): 'none' | 'first' | 'second' {
	return state.phase === 'mounted' && state.active ? state.host : 'none'
}

export function render(node: 'none' | 'first' | 'second'): void {
	if (state.phase === 'unmounted' || node === state.node) return
	if (state.node !== 'none') {
		state.host = 'none'
		state.calls = 0
		state.leaveQueued = true
		state.enterQueued = true
	}
	state.node = node
	state.refQueued = node !== 'none'
}

export function flushRef(): void {
	if (!state.refQueued || state.suspense) return
	state.refQueued = false
	if (state.phase === 'unmounted') return
	state.host = state.node
	state.calls = 0
	state.leaveQueued = true
	state.enterQueued = true
}

export function mount(): void {
	if (state.phase !== 'created' || state.refQueued) return
	state.phase = 'mounted'
	state.active = true
	state.calls = 0
	state.leaveQueued = true
	state.enterQueued = true
}

export function toggle(active: boolean): void {
	if (state.phase !== 'mounted' || state.active === active) return
	state.active = active
	state.calls = 0
	state.leaveQueued = true
	state.enterQueued = true
}

export function suspend(held: boolean, discard: boolean): void {
	if (state.phase !== 'mounted') return
	if (held) {
		state.suspense = true
		return
	}
	if (!state.suspense) return
	state.suspense = false
	if (discard) {
		state.refQueued = false
		state.enterQueued = false
	}
}

export function flushLeave(): void {
	if (!state.leaveQueued) return
	state.leaveQueued = false
	if (state.phase === 'unmounted') return
	const next = state.active ? state.host : 'none'
	if (state.held !== 'none' && next !== state.held) drop()
}

export function flushEnter(
	outcome: 'returns' | 'throws' | 'unmounts' | 'leaves' | 'replaces',
): void {
	if (!state.enterQueued || state.suspense || state.refQueued) return
	state.enterQueued = false
	if (state.phase === 'unmounted') return
	const next = state.active ? state.host : 'none'
	if (next === 'none') return
	if (state.held === next) return
	if (state.held !== 'none' && state.held !== next) return
	state.held = next
	state.leaveQueued = true
	state.enterQueued = true
	if (state.calls < 2) state.calls += 1
	if (outcome === 'throws') return
	if (outcome === 'unmounts') {
		state.phase = 'unmounted'
		state.held = 'none'
	}
	if (outcome === 'leaves') {
		state.node = 'none'
		state.host = 'none'
		state.calls = 0
	}
	if (outcome === 'replaces') {
		const other = next === 'first' ? 'second' : 'first'
		state.node = other
		state.host = other
		state.calls = 0
	}
	state.live[next] = true
	if (liveHost() !== next) {
		state.held = 'none'
		state.live[next] = false
		return
	}
	state.ref = next
}

export function unmount(): void {
	if (state.phase !== 'mounted') return
	state.phase = 'unmounted'
	if (state.held !== 'none') end()
	state.held = 'none'
}

export function holdsOneEngine(): boolean {
	return !state.live.first || !state.live.second
}

export function endsWithComponent(): boolean {
	return state.phase !== 'unmounted' || (!state.live.first && !state.live.second)
}

export function servesPresentHost(): boolean {
	return (
		state.leaveQueued ||
		state.phase !== 'mounted' ||
		state.ref === 'none' ||
		(state.active && state.ref === state.host)
	)
}

export function namesLiveEngine(): boolean {
	return state.ref === 'none' || state.live[state.ref]
}

export function callsOneTime(): boolean {
	return state.calls <= 1
}
