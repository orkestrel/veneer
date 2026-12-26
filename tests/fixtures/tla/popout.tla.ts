// Traces: src/browser/VeneerPopout.ts:95-108, src/browser/VeneerPopout.ts:120-127, src/browser/VeneerPopout.ts:130-155, src/browser/VeneerPopout.ts:172-196, src/browser/VeneerPopout.ts:226-250
// Contract boundary: src/browser/VeneerPopout.ts:185
interface PopoutState {
	turn: 0 | 1 | 2
	pending: boolean
	stay: 0 | 1 | 2
	open: Record<1 | 2, boolean>
	notices: Record<1 | 2, boolean>
	home: boolean
	pressed: boolean
	destroyed: boolean
	lostAt: boolean
}

const state: PopoutState = {
	turn: 0,
	pending: false,
	stay: 0,
	open: { 1: false, 2: false },
	notices: { 1: false, 2: false },
	home: true,
	pressed: false,
	destroyed: false,
	lostAt: false,
}

function close(turn: 1 | 2): void {
	if (!state.open[turn]) return
	state.open[turn] = false
	state.notices[turn] = true
}

function land(): void {
	if (state.stay === 0) return
	const turn = state.stay
	state.stay = 0
	state.home = true
	close(turn)
}

function change(): void {
	if (state.destroyed) return
	state.pressed = !state.home
}

export function enter(turn: 1 | 2): void {
	if (state.destroyed || !state.home || state.pending || state.turn !== turn - 1) return
	state.turn = turn
	state.pending = true
}

export function grant(turn: 1 | 2): void {
	if (!state.pending || state.turn !== turn) return
	state.pending = false
	if (turn === 2) state.notices[1] = false
	state.open[turn] = true
	if (state.destroyed) {
		close(turn)
		return
	}
	state.stay = turn
	state.home = false
	change()
}

export function refuse(): void {
	state.pending = false
}

export function exit(): void {
	if (state.destroyed || state.home || state.pending) return
	land()
	change()
}

export function dismiss(turn: 1 | 2): void {
	close(turn)
}

export function notice(turn: 1 | 2): void {
	if (!state.notices[turn]) return
	state.notices[turn] = false
	state.lostAt = state.stay !== 0 && state.stay !== turn
	land()
	change()
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	land()
	state.pressed = false
}

export function keepsLaterWindow(): boolean {
	return !state.lostAt || state.stay !== 0
}

export function returnsHostAfterWindow(): boolean {
	return state.home || state.stay !== 0
}

export function closesWindowOnDestroy(): boolean {
	return !state.destroyed || state.pending || (!state.open[1] && !state.open[2])
}

export function projectsPlace(): boolean {
	return state.destroyed ? !state.pressed : state.pressed === !state.home
}
