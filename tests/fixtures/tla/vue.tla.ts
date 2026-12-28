// Traces: src/vue/helpers.ts:45-80
interface VueState {
	phase: 'created' | 'mounted' | 'unmounted'
	active: boolean
	host: 'none' | 'first' | 'second'
	suspense: boolean
	leaveQueued: boolean
	enterQueued: boolean
	live: { first: boolean; second: boolean }
	ref: 'none' | 'first' | 'second'
}

const state: VueState = {
	phase: 'created',
	active: false,
	host: 'none',
	suspense: false,
	leaveQueued: false,
	enterQueued: false,
	live: { first: false, second: false },
	ref: 'none',
}

function end(): void {
	if (state.ref !== 'none') state.live[state.ref] = false
	state.ref = 'none'
}

export function render(host: 'none' | 'first' | 'second'): void {
	if (state.phase === 'unmounted') return
	state.host = host
	state.leaveQueued = true
	state.enterQueued = true
}

export function mount(): void {
	if (state.phase !== 'created') return
	state.phase = 'mounted'
	state.active = true
	state.enterQueued = true
}

export function toggle(active: boolean): void {
	if (state.phase !== 'mounted') return
	state.active = active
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
	if (discard) state.enterQueued = false
}

export function flushLeave(): void {
	if (!state.leaveQueued) return
	state.leaveQueued = false
	if (state.phase === 'unmounted') return
	const next = state.active ? state.host : 'none'
	if (state.ref !== 'none' && next !== state.ref) end()
}

export function flushEnter(create: 'returns' | 'throws'): void {
	if (!state.enterQueued || state.suspense) return
	state.enterQueued = false
	if (state.phase === 'unmounted') return
	const next = state.active ? state.host : 'none'
	if (next === 'none' || state.ref !== 'none' || create === 'throws') return
	state.live[next] = true
	state.ref = next
}

export function unmount(): void {
	if (state.phase !== 'mounted') return
	state.phase = 'unmounted'
	end()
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
