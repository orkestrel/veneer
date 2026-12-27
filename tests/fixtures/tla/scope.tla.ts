// Traces: src/browser/Veneer.ts:44-98, src/browser/Veneer.ts:125-137, src/browser/Veneer.ts:143-159, src/browser/Veneer.ts:162-176, src/browser/Veneer.ts:178-198, src/browser/Veneer.ts:212-230, src/browser/Veneer.ts:232-285, src/browser/Veneer.ts:297-320, src/browser/VeneerRegistry.ts:82-96, src/browser/VeneerRegistry.ts:103-143, src/browser/VeneerRegistry.ts:153-169
// Contract boundary: tests/src/browser/Veneer.test.ts:618
interface ScopeState {
	outer: 'waiting' | 'live' | 'ended'
	inner: 'live' | 'ending' | 'ended'
	seat: 'home' | 'away'
	place: 'inner' | 'outer' | 'away'
	entry: 'none' | 'first' | 'second'
	origin: 'home' | 'away'
	life: Record<'first' | 'second' | 'peer', 'none' | 'live' | 'stuck'>
	owner: Record<'first' | 'second', 'none' | 'outer' | 'inner' | 'far' | 'page'>
	leaving: Record<'first' | 'second' | 'peer', boolean>
	pending: 'none' | 'outer' | 'inner' | 'settle'
	strangeAt: boolean
	strayAt: boolean
	lateAt: boolean
}

const state: ScopeState = {
	outer: 'waiting',
	inner: 'live',
	seat: 'home',
	place: 'inner',
	entry: 'none',
	origin: 'home',
	life: { first: 'none', second: 'none', peer: 'live' },
	owner: { first: 'none', second: 'none' },
	leaving: { first: false, second: false, peer: false },
	pending: 'none',
	strangeAt: false,
	strayAt: false,
	lateAt: false,
}

function serves(scope: 'outer' | 'inner'): boolean {
	return scope === 'outer' ? state.outer !== 'ended' : state.inner === 'live'
}

function standing(): 'home' | 'away' {
	return state.place === 'away' || (state.place === 'inner' && state.seat === 'away')
		? 'away'
		: 'home'
}

function nearest(): 'none' | 'outer' | 'inner' | 'far' {
	if (state.place === 'inner' && serves('inner') && state.seat === 'home') return 'inner'
	if (standing() === 'away') return 'far'
	return serves('outer') ? 'outer' : 'none'
}

function base(creator: 'outer' | 'inner' | 'far' | 'page'): 'home' | 'away' {
	if (creator === 'page') return standing()
	return creator === 'far' ? 'away' : 'home'
}

function lookup(from: 'home' | 'away'): 'none' | 'first' | 'second' {
	return state.origin === from || standing() === from ? state.entry : 'none'
}

function create(creator: 'outer' | 'inner' | 'far' | 'page'): void {
	if ((creator === 'outer' || creator === 'inner') && !serves(creator)) return
	if (base(creator) !== standing()) return
	if (state.entry !== 'none') return
	const slot = state.life.first === 'none' ? 'first' : 'second'
	if (state.life[slot] !== 'none') return
	state.life[slot] = 'live'
	state.owner[slot] = creator
	state.entry = slot
	state.origin = base(creator)
}

function adopt(creator: 'outer' | 'inner' | 'far' | 'page'): void {
	if (lookup(base(creator)) === 'none') create(creator)
}

function end(slot: 'first' | 'second'): void {
	state.life[slot] = 'none'
	state.owner[slot] = 'none'
	state.leaving[slot] = false
	if (state.entry !== slot) return
	state.entry = 'none'
	state.origin = 'home'
}

export function load(): void {
	if (state.outer !== 'waiting') return
	state.outer = 'live'
	if (nearest() === 'outer') adopt('outer')
}

export function start(scope: 'outer' | 'inner'): void {
	if (serves(scope) && nearest() === scope) adopt(scope)
}

export function press(): void {
	if (state.pending !== 'none') return
	const scope = nearest()
	if (scope === 'none') return
	state.strangeAt = base(scope) !== standing()
	if (scope === 'far') adopt('far')
	else state.pending = scope
}

export function route(): void {
	const scope = state.pending
	if (scope === 'none' || scope === 'settle') return
	state.pending = 'none'
	if (!serves(scope)) return
	state.lateAt = !serves(scope)
	adopt(scope)
}

export function pair(scope: 'outer' | 'inner'): void {
	adopt(scope)
}

export function call(): void {
	adopt('page')
}

export function settle(): void {
	if (state.pending !== 'none' || state.entry === 'none') return
	state.pending = 'settle'
	end(state.entry)
}

export function build(): void {
	if (state.pending !== 'settle') return
	state.pending = 'none'
	create('page')
}

export function move(place: 'inner' | 'outer' | 'away'): void {
	state.place = place
}

export function carry(seat: 'home' | 'away'): void {
	state.seat = seat
}

export function dispose(): void {
	if (state.entry !== 'none') end(state.entry)
}

export function stop(): void {
	if (state.inner !== 'live') return
	if (state.place === 'inner' && state.owner.first === 'inner') state.leaving.first = true
	if (state.place === 'inner' && state.owner.second === 'inner') state.leaving.second = true
	if (state.life.peer === 'live') state.leaving.peer = true
}

export function destroy(): void {
	if (state.inner !== 'live') return
	state.inner = 'ending'
	if (state.life.first === 'live' && state.owner.first === 'inner') state.leaving.first = true
	if (state.life.second === 'live' && state.owner.second === 'inner') state.leaving.second = true
	if (state.life.peer === 'live') state.leaving.peer = true
}

export function teardown(slot: 'first' | 'second', thrown: boolean): void {
	if (!state.leaving[slot]) return
	state.strayAt = state.owner[slot] !== 'inner'
	end(slot)
	if (thrown) state.life[slot] = 'stuck'
}

export function release(): void {
	if (!state.leaving.peer) return
	state.leaving.peer = false
	state.life.peer = 'none'
}

export function finish(): void {
	if (state.inner !== 'ending' || state.leaving.first || state.leaving.second) return
	if (state.leaving.peer) return
	state.inner = 'ended'
}

export function leave(): void {
	if (state.outer === 'ended') return
	state.outer = 'ended'
	if (state.owner.first === 'outer') end('first')
	if (state.owner.second === 'outer') end('second')
}

export function keepsOneLive(): boolean {
	return state.life.first !== 'live' || state.life.second !== 'live'
}

export function endsOnlyItsOwn(): boolean {
	return !state.strayAt
}

export function leavesNothing(): boolean {
	return (
		(state.outer !== 'ended' ||
			(state.owner.first !== 'outer' && state.owner.second !== 'outer')) &&
		(state.inner !== 'ended' || (state.owner.first !== 'inner' && state.owner.second !== 'inner'))
	)
}

export function endsPeerAfterThrow(): boolean {
	return state.inner !== 'ended' || state.life.peer !== 'live'
}

export function runsNoLateCallback(): boolean {
	return !state.lateAt
}

export function findsFromBoth(): boolean {
	return state.entry === 'none' || lookup(standing()) === state.entry
}

export function admitsItsDocument(): boolean {
	return !state.strangeAt
}

export function freesHostOfFailure(): boolean {
	return state.entry === 'none' || state.life[state.entry] !== 'stuck'
}
