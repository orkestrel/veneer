// Traces: src/browser/VeneerTree.ts:207-290, src/browser/VeneerTree.ts:297-302, src/browser/VeneerTree.ts:309-315, src/browser/VeneerTree.ts:322-343, src/browser/VeneerTree.ts:353-381, src/browser/VeneerTree.ts:520-532, src/browser/VeneerTree.ts:626-665, src/browser/VeneerTree.ts:667-703

// One branch over one item. The person presses rows, keys the focused one, and leaves the tree while
// the page filters, removes the item, or puts it back, which the observer reads on a later turn.
interface OutlineState {
	open: boolean
	attached: boolean
	adopted: boolean
	filter: 'none' | 'match' | 'nothing'
	stop: 'none' | 'branch' | 'item'
	focus: 'branch' | 'item' | 'field' | 'page'
	takenFrom: 'none' | 'tree' | 'field' | 'page'
	destroyed: boolean
}

const state: OutlineState = {
	open: true,
	attached: true,
	adopted: true,
	filter: 'none',
	stop: 'branch',
	focus: 'field',
	takenFrom: 'none',
	destroyed: false,
}

function shown(row: 'branch' | 'item'): boolean {
	if (state.filter === 'nothing') return false
	return row === 'branch' || (state.adopted && (state.open || state.filter === 'match'))
}

function reconcile(moves: boolean): void {
	const inside = state.focus === 'branch' || state.focus === 'item'
	state.adopted = state.attached
	if (state.stop === 'none' || !shown(state.stop)) state.stop = shown('branch') ? 'branch' : 'none'
	if (moves && inside && state.stop !== 'none' && state.focus !== state.stop) {
		state.takenFrom = state.focus === 'field' ? 'field' : state.focus === 'page' ? 'page' : 'tree'
		state.focus = state.stop
	}
	if ((state.focus === 'branch' || state.focus === 'item') && !shown(state.focus))
		state.focus = 'page'
}

function activate(row: 'branch' | 'item'): void {
	if (state.destroyed || !shown(row) || (row === 'item' && !state.attached)) return
	state.stop = row
	state.focus = row
}

export function press(row: 'branch' | 'item'): void {
	activate(row)
}

export function enter(): void {
	if (state.destroyed || state.focus !== 'branch') return
	if (state.open) activate('item')
	else {
		state.open = true
		reconcile(true)
	}
}

export function climb(): void {
	if (state.destroyed || state.focus === 'field' || state.focus === 'page') return
	if (state.focus === 'item') activate('branch')
	else {
		state.open = false
		reconcile(true)
	}
}

export function collapse(): void {
	if (state.destroyed || !state.open) return
	state.open = false
	if (state.stop === 'item') state.stop = 'branch'
	reconcile(true)
}

export function away(): void {
	state.focus = 'field'
}

export function filter(query: 'none' | 'match' | 'nothing'): void {
	if (state.destroyed) return
	state.filter = query
	reconcile(false)
}

export function remove(): void {
	state.attached = false
	if (state.focus === 'item') state.focus = 'page'
}

export function append(): void {
	state.attached = true
}

export function observe(): void {
	if (state.destroyed || state.adopted === state.attached) return
	reconcile(true)
}

export function destroy(): void {
	state.destroyed = true
	state.stop = 'none'
}

export function keepsShownStop(): boolean {
	return (
		state.destroyed ||
		(state.stop === 'none' ? !shown('branch') && !shown('item') : shown(state.stop))
	)
}

export function stopsAtFocus(): boolean {
	return (
		state.destroyed ||
		state.focus === 'field' ||
		state.focus === 'page' ||
		state.focus === state.stop
	)
}

export function takesNoOutsideFocus(): boolean {
	return state.takenFrom !== 'field' && state.takenFrom !== 'page'
}

export function releasesOnDestroy(): boolean {
	return !state.destroyed || state.stop === 'none'
}
