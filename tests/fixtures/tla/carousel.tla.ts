// Traces: src/browser/bootstrap/BootstrapCarousel.ts:152-232, src/browser/bootstrap/BootstrapCarousel.ts:261-343
// Contract boundary: tests/src/browser/bootstrap/BootstrapCarousel.test.ts:648
interface CarouselState {
	index: 0 | 1 | 2
	target: 'none' | 0 | 1 | 2
	dispatching: boolean
	chosen: 0 | 1 | 2
	selections: Array<0 | 1 | 2>
	request: 'cycle' | 'pause'
	resumed: boolean
	cycling: boolean
	yieldedAt: boolean
	destroyed: boolean
}

const state: CarouselState = {
	index: 0,
	target: 'none',
	dispatching: false,
	chosen: 0,
	selections: [],
	request: 'pause',
	resumed: false,
	cycling: false,
	yieldedAt: false,
	destroyed: false,
}

function choose(item: 0 | 1 | 2): void {
	if (state.target !== 'none') {
		state.selections.push(item)
		return
	}
	if (state.index !== item) state.target = item
}

export function next(): void {
	if (state.destroyed || state.dispatching || state.target !== 'none') return
	state.target = state.index === 0 ? 1 : state.index === 1 ? 2 : 0
	state.chosen = state.target
}

export function select(item: 0 | 1 | 2): void {
	if (state.destroyed || state.dispatching || state.selections.length === 2) return
	state.chosen = item
	choose(item)
}

export function land(): void {
	if (state.target === 'none') return
	state.index = state.target
	state.target = 'none'
	state.dispatching = true
}

export function dispatch(): void {
	if (!state.dispatching) return
	state.dispatching = false
	const [first, second] = state.selections
	state.selections = []
	if (first !== undefined) choose(first)
	if (second !== undefined) choose(second)
	if (state.resumed) state.cycling = true
	state.resumed = false
}

export function resume(): void {
	if (state.destroyed || state.dispatching) return
	state.request = 'cycle'
	state.yieldedAt = false
	if (state.target === 'none') state.cycling = true
	else state.resumed = true
}

export function pause(): void {
	if (state.destroyed) return
	state.request = 'pause'
	state.yieldedAt = state.dispatching && state.resumed
	if (state.target !== 'none') state.resumed = false
	state.cycling = false
}

export function destroy(): void {
	if (state.destroyed || state.dispatching) return
	state.destroyed = true
	state.index = 0
	state.target = 'none'
	state.selections = []
	state.resumed = false
	state.cycling = false
}

export function settlesNewestSelection(): boolean {
	return (
		state.destroyed || state.dispatching || state.target !== 'none' || state.index === state.chosen
	)
}

export function keepsPaused(): boolean {
	return state.request === 'cycle' || !state.cycling || state.yieldedAt
}

export function cyclesAfterResume(): boolean {
	return state.destroyed || state.request === 'pause' || state.cycling || state.resumed
}

export function releasesOnDestroy(): boolean {
	return (
		!state.destroyed ||
		(state.index === 0 &&
			state.target === 'none' &&
			state.selections.length === 0 &&
			!state.resumed &&
			!state.cycling)
	)
}
