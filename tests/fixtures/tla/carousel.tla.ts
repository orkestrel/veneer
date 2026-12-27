// Traces: src/browser/bootstrap/BootstrapCarousel.ts:153-225, src/browser/bootstrap/BootstrapCarousel.ts:259-343
// Contract boundary: tests/src/browser/bootstrap/BootstrapCarousel.test.ts:645
interface CarouselState {
	index: 0 | 1 | 2
	asked: 'none' | 0 | 1 | 2
	target: 'none' | 0 | 1 | 2
	dispatching: boolean
	chosen: 0 | 1 | 2
	selections: Array<0 | 1 | 2>
	request: 'cycle' | 'pause'
	resumed: boolean
	cycling: boolean
	destroyed: boolean
}

const state: CarouselState = {
	index: 0,
	asked: 'none',
	target: 'none',
	dispatching: false,
	chosen: 0,
	selections: [],
	request: 'pause',
	resumed: false,
	cycling: false,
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
	if (state.asked !== 'none') return
	state.asked = state.index === 0 ? 1 : state.index === 1 ? 2 : 0
	state.chosen = state.asked
}

export function commit(): void {
	const item = state.asked
	if (item === 'none') return
	state.asked = 'none'
	if (state.target !== 'none') return
	state.target = item
}

export function select(item: 0 | 1 | 2): void {
	if (state.destroyed || state.dispatching || state.selections.length === 2) return
	if (state.asked !== 'none' && state.target === 'none' && state.index === item) return
	state.chosen = item
	choose(item)
}

export function land(): void {
	if (state.target === 'none' || state.asked !== 'none') return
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
	if (state.target === 'none') state.cycling = true
	else state.resumed = true
}

export function pause(): void {
	if (state.destroyed) return
	state.request = 'pause'
	state.resumed = false
	state.cycling = false
}

export function destroy(): void {
	if (state.destroyed || state.dispatching) return
	state.destroyed = true
	state.index = 0
	state.asked = 'none'
	state.target = 'none'
	state.selections = []
	state.resumed = false
	state.cycling = false
}

export function settlesNewestSelection(): boolean {
	return (
		state.destroyed ||
		state.dispatching ||
		state.asked !== 'none' ||
		state.target !== 'none' ||
		state.index === state.chosen
	)
}

export function keepsPaused(): boolean {
	return state.request === 'cycle' || !state.cycling
}

export function cyclesAfterResume(): boolean {
	return state.destroyed || state.request === 'pause' || state.cycling || state.resumed
}

export function releasesOnDestroy(): boolean {
	return (
		!state.destroyed ||
		(state.index === 0 &&
			state.asked === 'none' &&
			state.target === 'none' &&
			state.selections.length === 0 &&
			!state.resumed &&
			!state.cycling)
	)
}
