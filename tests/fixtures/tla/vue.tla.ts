// Traces: src/vue/helpers.ts:44-69
interface VueState {
	phase: 'created' | 'mounted' | 'unmounted'
	active: boolean
	host: 'none' | 'first' | 'second'
	queued: boolean
	watched: 'none' | 'first' | 'second'
	live: { first: boolean; second: boolean }
	ref: 'none' | 'first' | 'second'
}

const state: VueState = {
	phase: 'created',
	active: false,
	host: 'none',
	queued: false,
	watched: 'none',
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
	state.queued = true
}

export function mount(): void {
	if (state.phase !== 'created') return
	state.phase = 'mounted'
	state.active = true
	state.queued = true
}

export function toggle(active: boolean): void {
	if (state.phase !== 'mounted') return
	state.active = active
	state.queued = true
}

export function flush(create: 'returns' | 'throws'): void {
	if (!state.queued) return
	state.queued = false
	if (state.phase === 'unmounted') return
	const next = state.active ? state.host : 'none'
	if (next === state.watched) return
	state.watched = next
	end()
	if (next === 'none' || create === 'throws') return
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
		state.queued ||
		state.phase !== 'mounted' ||
		state.ref === 'none' ||
		(state.active && state.ref === state.host)
	)
}

export function namesLiveEngine(): boolean {
	return state.ref === 'none' || state.live[state.ref]
}
