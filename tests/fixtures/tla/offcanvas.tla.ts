// Traces: src/browser/bootstrap/BootstrapOffcanvas.ts:144-152, src/browser/bootstrap/BootstrapOffcanvas.ts:164-205, src/browser/bootstrap/BootstrapOffcanvas.ts:217-234, src/browser/bootstrap/BootstrapOffcanvas.ts:236-278, src/browser/bootstrap/BootstrapBackdrop.ts:36-89, src/browser/bootstrap/BootstrapTrap.ts:47-78, src/browser/bootstrap/BootstrapDropdown.ts:309-322, src/browser/bootstrap/BootstrapDropdown.ts:338-340
// Contract boundary: src/browser/bootstrap/BootstrapOffcanvas.ts:175
interface OffcanvasState {
	turn: 0 | 1 | 2 | 3 | 4
	pending: Record<1 | 2 | 3 | 4, boolean>
	settled: 0 | 1 | 2 | 3 | 4
	resting: boolean
	destroyed: boolean
	shown: boolean
	entering: boolean
	leaving: boolean
	dialog: boolean
	focusing: 0 | 1 | 3
	lock: boolean
	trap: boolean
	backdrop: 'absent' | 'shown' | 'fading' | 'reshown'
	reopenedAt: boolean
	menu: boolean
}

const state: OffcanvasState = {
	turn: 0,
	pending: { 1: false, 2: false, 3: false, 4: false },
	settled: 0,
	resting: true,
	destroyed: false,
	shown: false,
	entering: false,
	leaving: false,
	dialog: false,
	focusing: 0,
	lock: false,
	trap: false,
	backdrop: 'absent',
	reopenedAt: false,
	menu: false,
}

function visible(): boolean {
	return state.turn === 1 || state.turn === 3
}

export function show(turn: 1 | 3): void {
	if (state.destroyed || state.turn !== turn - 1) return
	state.reopenedAt = !state.resting && state.backdrop === 'fading'
	if (state.reopenedAt) state.backdrop = 'reshown'
	else state.backdrop = 'shown'
	state.turn = turn
	state.pending[turn] = true
	state.resting = false
	state.lock = true
	state.dialog = true
	state.entering = true
}

export function hide(turn: 2 | 4): void {
	if (state.destroyed || state.turn !== turn - 1) return
	state.trap = false
	if (state.backdrop !== 'absent') state.backdrop = 'fading'
	state.turn = turn
	state.pending[turn] = true
	state.resting = false
	state.leaving = true
}

export function open(turn: 1 | 3): void {
	if (!state.pending[turn] || state.focusing !== 0) return
	state.pending[turn] = false
	if (state.destroyed || turn < state.settled) return
	if (visible()) state.trap = true
	state.focusing = turn
}

export function announce(turn: 1 | 3): void {
	if (state.focusing !== turn) return
	state.focusing = 0
	if (state.destroyed) return
	state.shown = true
	state.entering = false
	if (turn === state.turn) state.leaving = false
	state.settled = turn
	if (turn === state.turn) state.resting = true
}

export function close(turn: 2 | 4): void {
	if (!state.pending[turn] || state.focusing !== 0) return
	state.pending[turn] = false
	if (state.destroyed || turn < state.settled) return
	state.shown = false
	state.leaving = false
	if (turn === state.turn) state.entering = false
	if (!visible()) state.dialog = false
	if (!visible()) state.lock = false
	state.settled = turn
	if (turn === state.turn) state.resting = true
	state.menu = false
}

export function unfold(): void {
	if (!state.destroyed && visible()) state.menu = true
}

export function fade(): void {
	if (state.focusing !== 0) return
	if (state.backdrop === 'fading' || state.backdrop === 'reshown') state.backdrop = 'absent'
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	state.trap = false
	state.backdrop = 'absent'
	state.lock = false
	state.dialog = false
	state.shown = false
	state.entering = false
	state.leaving = false
}

export function trapsOnlyVisible(): boolean {
	return !state.trap || visible()
}

export function reportsPendingTransition(): boolean {
	return (
		!state.resting ||
		(!(state.turn === 1 && state.pending[1]) &&
			!(state.turn === 2 && state.pending[2]) &&
			!(state.turn === 3 && state.pending[3]) &&
			!(state.turn === 4 && state.pending[4]))
	)
}

export function settlesClosed(): boolean {
	return (
		!state.resting ||
		visible() ||
		(!state.shown && !state.entering && !state.leaving && !state.lock && !state.dialog)
	)
}

export function settlesOpen(): boolean {
	return (
		state.destroyed ||
		!state.resting ||
		!visible() ||
		(state.shown && !state.entering && !state.leaving && state.lock)
	)
}

export function namesOpenDialog(): boolean {
	return state.destroyed || !visible() || state.dialog
}

export function dimsWhileOpen(): boolean {
	return state.destroyed || !visible() || state.backdrop === 'shown' || state.reopenedAt
}

export function closesMenuWithPanel(): boolean {
	return state.destroyed || !state.resting || visible() || !state.menu
}

export function releasesOnDestroy(): boolean {
	return (
		!state.destroyed ||
		(!state.trap &&
			!state.lock &&
			!state.dialog &&
			!state.shown &&
			!state.entering &&
			!state.leaving &&
			state.backdrop === 'absent')
	)
}
