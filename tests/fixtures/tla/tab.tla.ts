// Traces: src/browser/bootstrap/BootstrapTab.ts:115-146, src/browser/bootstrap/BootstrapTab.ts:174-234
interface TabState {
	active: Record<'first' | 'second' | 'third', boolean>
	asked: 'none' | 'first' | 'second'
	outgoing: 'first' | 'second' | 'third'
	shown: Record<'first' | 'second', boolean>
	arriving: Record<'first' | 'second', boolean>
	leaving: Record<'first' | 'second', boolean>
	destroyed: Record<'first' | 'second', boolean>
}

const state: TabState = {
	active: { first: true, second: false, third: false },
	asked: 'none',
	outgoing: 'first',
	shown: { first: true, second: false },
	arriving: { first: false, second: false },
	leaving: { first: false, second: false },
	destroyed: { first: false, second: false },
}

function settle(pane: 'first' | 'second'): void {
	state.shown[pane] = state.active[pane]
}

function selected(): 'first' | 'second' | 'third' {
	return state.active.first ? 'first' : state.active.second ? 'second' : 'third'
}

function deactivate(tab: 'first' | 'second' | 'third'): void {
	state.active[tab] = false
	if (tab !== 'third') state.leaving[tab] = true
}

export function request(pane: 'first' | 'second'): void {
	if (state.asked !== 'none' || state.destroyed[pane] || state.active[pane]) return
	state.asked = pane
	state.outgoing = selected()
}

export function intervene(): void {
	if (state.asked === 'none' || state.active.third) return
	if (state.destroyed.first || state.destroyed.second) return
	deactivate(selected())
	state.active.third = true
}

export function commit(): void {
	const pane = state.asked
	if (pane === 'none') return
	state.asked = 'none'
	if (state.destroyed[pane]) return
	if (selected() !== state.outgoing) return
	deactivate(state.outgoing)
	state.active[pane] = true
	state.arriving[pane] = true
}

export function arrive(pane: 'first' | 'second'): void {
	if (state.asked !== 'none' || !state.arriving[pane]) return
	state.arriving[pane] = false
	if (!state.active[pane]) return
	state.shown[pane] = true
}

export function leave(pane: 'first' | 'second'): void {
	if (state.asked !== 'none' || !state.leaving[pane]) return
	state.leaving[pane] = false
	if (state.active[pane]) return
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
	if (state.destroyed[other] && !state.active.third) {
		state.active.first = true
		state.active.second = false
		state.shown.first = true
		state.shown.second = false
		return
	}
	if (arriving) settle(pane)
	if (leaving) settle(other)
}

export function selectsOneTab(): boolean {
	const count =
		(state.active.first ? 1 : 0) + (state.active.second ? 1 : 0) + (state.active.third ? 1 : 0)
	return count === 1
}

export function keepsSelectedPane(): boolean {
	return (
		(!state.active.first || state.shown.first || state.arriving.first) &&
		(!state.active.second || state.shown.second || state.arriving.second)
	)
}

export function hidesDeselectedPane(): boolean {
	return (
		(!state.shown.first || state.active.first || state.leaving.first) &&
		(!state.shown.second || state.active.second || state.leaving.second)
	)
}

export function releasesOnDestroy(): boolean {
	return (
		(!state.destroyed.first || (!state.arriving.first && !state.leaving.second)) &&
		(!state.destroyed.second || (!state.arriving.second && !state.leaving.first))
	)
}
