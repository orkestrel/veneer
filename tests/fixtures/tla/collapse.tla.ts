// Traces: src/browser/bootstrap/BootstrapCollapse.ts:105-111, src/browser/bootstrap/BootstrapCollapse.ts:114-193, src/browser/bootstrap/BootstrapCollapse.ts:217-228, src/browser/bootstrap/BootstrapCollapse.ts:239-257
// Contract boundary: tests/src/browser/bootstrap/BootstrapCollapse.test.ts:57
interface CollapseState {
	phase: Record<'first' | 'second', 'closed' | 'opening' | 'open' | 'closing'>
	pending: Record<'first' | 'second', 'none' | 'opening' | 'closing'>
	destroyed: Record<'first' | 'second', boolean>
	nested: boolean
	overlappedAt: boolean
}

const state: CollapseState = {
	phase: { first: 'open', second: 'closed' },
	pending: { first: 'none', second: 'none' },
	destroyed: { first: false, second: false },
	nested: true,
	overlappedAt: false,
}

function visible(panel: 'first' | 'second'): boolean {
	return state.phase[panel] === 'open' || state.phase[panel] === 'opening'
}

function container(): 'collapse' | 'collapsing' {
	return state.phase.first === 'opening' || state.phase.first === 'closing'
		? 'collapsing'
		: 'collapse'
}

function close(panel: 'first' | 'second'): void {
	state.phase[panel] = 'closing'
	state.pending[panel] = 'closing'
}

export function show(panel: 'first' | 'second'): void {
	if (state.destroyed[panel] || state.phase[panel] !== 'closed') return
	const sibling = panel === 'first' ? 'second' : 'first'
	state.overlappedAt = state.phase[sibling] === 'opening'
	const excluded = container() === 'collapse' || container() === 'collapsing'
	if (panel === 'second' && !excluded) state.nested = false
	if (state.phase[sibling] === 'open') {
		state.destroyed[sibling] = false
		close(sibling)
	}
	state.phase[panel] = 'opening'
	state.pending[panel] = 'opening'
}

export function hide(panel: 'first' | 'second'): void {
	if (state.destroyed[panel] || state.phase[panel] !== 'open') return
	close(panel)
}

export function complete(panel: 'first' | 'second'): void {
	const wait = state.pending[panel]
	if (wait === 'none') return
	state.pending[panel] = 'none'
	if (state.destroyed[panel]) return
	state.phase[panel] = wait === 'opening' ? 'open' : 'closed'
}

export function destroy(panel: 'first' | 'second'): void {
	if (state.destroyed[panel]) return
	state.destroyed[panel] = true
	state.phase[panel] = panel === 'first' ? 'open' : 'closed'
}

export function opensOnePanel(): boolean {
	return (
		!visible('first') ||
		!visible('second') ||
		state.overlappedAt ||
		state.destroyed.first ||
		state.destroyed.second
	)
}

export function keepsNestedPanel(): boolean {
	return state.nested
}

export function releasesOnDestroy(): boolean {
	return (
		(!state.destroyed.first || state.phase.first === 'open') &&
		(!state.destroyed.second || state.phase.second === 'closed')
	)
}
