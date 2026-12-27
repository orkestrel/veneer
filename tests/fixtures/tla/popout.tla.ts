// Traces: src/browser/VeneerPopout.ts:35-47, src/browser/VeneerPopout.ts:110-113, src/browser/VeneerPopout.ts:120-123, src/browser/VeneerPopout.ts:135-142, src/browser/VeneerPopout.ts:145-160, src/browser/VeneerPopout.ts:162-170, src/browser/VeneerPopout.ts:187-206, src/browser/VeneerPopout.ts:214-256, src/browser/VeneerPopout.ts:259-272, src/browser/VeneerPopout.ts:310-318, src/browser/VeneerPopout.ts:332-342
// Contract boundary: src/browser/VeneerPopout.ts:200
interface PopoutState {
	turn: 0 | 1 | 2
	pending: boolean
	stay: 0 | 1 | 2
	open: Record<1 | 2, boolean>
	notices: Record<1 | 2, boolean>
	home: boolean
	framed: boolean
	kept: boolean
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
	framed: true,
	kept: false,
	pressed: false,
	destroyed: false,
	lostAt: false,
}

function close(turn: 1 | 2): void {
	if (!state.open[turn]) return
	state.open[turn] = false
	state.notices[turn] = true
}

function project(pressed: boolean): void {
	if (state.destroyed || !(state.kept || (state.home && state.framed))) return
	state.pressed = pressed
}

function land(): void {
	if (state.stay === 0) return
	project(false)
	const turn = state.stay
	state.stay = 0
	state.home = true
	state.kept = false
	close(turn)
}

function change(): void {
	project(!state.home)
}

export function enter(turn: 1 | 2): void {
	if (state.destroyed || !state.home || !state.framed || state.pending) return
	if (state.turn !== turn - 1) return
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
	state.kept = true
	state.home = false
	change()
}

export function rerender(): void {
	if (state.stay === 0) return
	state.framed = false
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
