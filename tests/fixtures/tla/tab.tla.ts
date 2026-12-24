// Traces: src/browser/bootstrap/BootstrapTab.ts:115-146, src/browser/bootstrap/BootstrapTab.ts:169-229
interface TabState {
	selected: 'first' | 'second'
	shown: Record<'first' | 'second', boolean>
	arriving: Record<'first' | 'second', boolean>
	leaving: Record<'first' | 'second', boolean>
	destroyed: Record<'first' | 'second', boolean>
}

const state: TabState = {
	selected: 'first',
	shown: { first: true, second: false },
	arriving: { first: false, second: false },
	leaving: { first: false, second: false },
	destroyed: { first: false, second: false },
}

function settle(pane: 'first' | 'second'): void {
	state.shown[pane] = state.selected === pane
}

export function select(pane: 'first' | 'second'): void {
	if (state.destroyed[pane] || state.selected === pane) return
	const other = pane === 'first' ? 'second' : 'first'
	state.leaving[other] = true
	state.arriving[pane] = true
	state.selected = pane
}

export function arrive(pane: 'first' | 'second'): void {
	if (!state.arriving[pane]) return
	state.arriving[pane] = false
	if (state.selected !== pane) return
	state.shown[pane] = true
}

export function leave(pane: 'first' | 'second'): void {
	if (!state.leaving[pane]) return
	state.leaving[pane] = false
	if (state.selected === pane) return
	state.shown[pane] = false
}

export function destroy(pane: 'first' | 'second'): void {
	if (state.destroyed[pane]) return
	state.destroyed[pane] = true
	const other = pane === 'first' ? 'second' : 'first'
	const arriving = state.arriving[pane]
	const leaving = state.leaving[other]
	state.arriving[pane] = false
	state.leaving[other] = false
	if (state.destroyed[other]) {
		state.selected = 'first'
		state.shown.first = true
		state.shown.second = false
		return
	}
	if (arriving) settle(pane)
	if (leaving) settle(other)
}

export function keepsSelectedPane(): boolean {
	return state.shown[state.selected] || state.arriving[state.selected]
}

export function hidesDeselectedPane(): boolean {
	const other = state.selected === 'first' ? 'second' : 'first'
	return !state.shown[other] || state.leaving[other]
}

export function releasesOnDestroy(): boolean {
	return (
		(!state.destroyed.first || (!state.arriving.first && !state.leaving.second)) &&
		(!state.destroyed.second || (!state.arriving.second && !state.leaving.first))
	)
}
