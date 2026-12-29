// Traces: src/browser/VeneerPopout.ts:44-56, src/browser/VeneerPopout.ts:118-123, src/browser/VeneerPopout.ts:134-137, src/browser/VeneerPopout.ts:144-147, src/browser/VeneerPopout.ts:159-171, src/browser/VeneerPopout.ts:174-198, src/browser/VeneerPopout.ts:216-235, src/browser/VeneerPopout.ts:242-254, src/browser/VeneerPopout.ts:262-308, src/browser/VeneerPopout.ts:310-324, src/browser/VeneerPopout.ts:362-370, src/browser/VeneerPopout.ts:383-389
// Contract boundary: src/browser/VeneerPopout.ts:230
interface PopoutState {
	turn: 0 | 1 | 2
	moves: Record<1 | 2, 'rest' | 'pending' | 'settling'>
	stay: 0 | 1 | 2
	open: Record<1 | 2, boolean>
	notices: Record<1 | 2, boolean>
	home: boolean
	framed: boolean
	kept: boolean
	pressed: boolean
	destroyed: boolean
	lostAt: boolean
	asked: boolean
	closing: boolean
	listener: boolean
}

const state: PopoutState = {
	turn: 0,
	moves: { 1: 'rest', 2: 'rest' },
	stay: 0,
	open: { 1: false, 2: false },
	notices: { 1: false, 2: false },
	home: true,
	framed: true,
	kept: false,
	pressed: false,
	destroyed: false,
	lostAt: false,
	asked: false,
	closing: false,
	listener: false,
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
	state.asked = false
	close(turn)
}

function change(): void {
	project(!state.home)
}

export function enter(turn: 1 | 2): void {
	if (state.destroyed || !state.home || !state.framed || state.turn !== turn - 1) return
	if (state.moves[1] !== 'rest' || state.moves[2] !== 'rest') return
	state.turn = turn
	state.moves[turn] = 'pending'
}

export function grant(turn: 1 | 2): void {
	if (state.moves[turn] !== 'pending') return
	state.moves[turn] = 'settling'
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

// An entry rests after its change event, whose listeners can ask for an exit.
export function settle(turn: 1 | 2): void {
	if (state.moves[turn] === 'settling') state.moves[turn] = 'rest'
}

export function rerender(): void {
	if (state.stay === 0) return
	state.framed = false
}

export function refuse(turn: 1 | 2): void {
	if (state.moves[turn] === 'pending') state.moves[turn] = 'rest'
}

export function exit(): void {
	if (state.destroyed || state.home) return
	state.asked = true
	land()
	change()
}

export function dismiss(turn: 1 | 2): void {
	close(turn)
}

export function closeVideo(): void {
	if (state.destroyed || state.home || state.closing) return
	state.closing = true
	state.listener = true
}

export function finishClose(outcome: 'leave' | 'settle' | 'reject'): void {
	if (!state.closing) return
	state.closing = false
	if (outcome === 'leave') {
		land()
		change()
	}
	state.listener = false
}

export function leave(): void {
	if (state.stay === 0 || state.framed || state.closing) return
	land()
	change()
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
	const pending = state.moves[1] === 'pending' || state.moves[2] === 'pending'
	return !state.destroyed || pending || (!state.open[1] && !state.open[2])
}

export function runsOneEntryAtATime(): boolean {
	return state.moves[1] !== 'pending' || state.moves[2] !== 'pending'
}

export function runsExitDuringEntry(): boolean {
	return !state.asked || state.home
}

export function projectsPlace(): boolean {
	return state.destroyed ? !state.pressed : state.pressed === !state.home
}

export function releasesCloseListener(): boolean {
	return state.closing || !state.listener
}
