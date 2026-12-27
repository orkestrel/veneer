// Traces: src/browser/VeneerInterval.ts:149-158, src/browser/VeneerInterval.ts:160-174, src/browser/VeneerInterval.ts:176-205, src/browser/VeneerInterval.ts:207-222, src/browser/VeneerInterval.ts:229-249
type Level = 0 | 1 | 2
type Thumb = 'low' | 'high'
type Turn = 1 | 2
type ResetKind = 'allowed' | 'bound' | 'prevented'

interface IntervalState {
	domLow: Level
	domHigh: Level
	liveLow: Level
	liveHigh: Level
	committedLow: Level
	committedHigh: Level
	projectedStart: Level
	projectedEnd: Level
	reread: Record<Turn, 'idle' | 'pending'>
	stalePassed: boolean
	movedStopped: boolean
	writtenAfterDestroy: boolean
	destroyed: boolean
}

const state: IntervalState = {
	domLow: 0,
	domHigh: 2,
	liveLow: 0,
	liveHigh: 2,
	committedLow: 0,
	committedHigh: 2,
	projectedStart: 0,
	projectedEnd: 2,
	reread: { 1: 'idle', 2: 'idle' },
	stalePassed: false,
	movedStopped: false,
	writtenAfterDestroy: false,
	destroyed: false,
}

function clampLow(asked: Level, high: Level): Level {
	const limit = high - 1
	return asked <= limit ? asked : limit === 1 ? 1 : 0
}

function clampHigh(asked: Level, low: Level): Level {
	const limit = low + 1
	return asked >= limit ? asked : limit === 1 ? 1 : 2
}

function project(): void {
	if (state.destroyed) {
		state.writtenAfterDestroy = true
		return
	}
	state.projectedStart = state.liveLow
	state.projectedEnd = state.liveHigh
}

function settle(): void {
	const high: Level = state.domHigh === 0 ? 1 : state.domHigh
	const low = clampLow(state.domLow, high)
	state.domLow = low
	state.domHigh = high
	state.liveLow = low
	state.liveHigh = high
	state.committedLow = low
	state.committedHigh = high
	project()
}

function apply(thumb: Thumb, asked: Level, commit: boolean): void {
	if (state.destroyed) return
	if (thumb === 'low') state.domLow = asked
	else state.domHigh = asked
	const live = thumb === 'low' ? state.liveLow : state.liveHigh
	const committed = thumb === 'low' ? state.committedLow : state.committedHigh
	const high: Level =
		thumb === 'low'
			? state.domHigh === 0
				? 1
				: state.domHigh
			: clampHigh(asked, state.domLow === 2 ? 1 : state.domLow)
	const low: Level = thumb === 'low' ? clampLow(asked, high) : state.domLow === 2 ? 1 : state.domLow
	state.domLow = low
	state.domHigh = high
	state.liveLow = low
	state.liveHigh = high
	if (commit) {
		state.committedLow = low
		state.committedHigh = high
	}
	project()
	const held = thumb === 'low' ? low : high
	const prior = commit ? committed : live
	const passes = held !== prior
	if (passes && held === prior) state.stalePassed = true
	if (!passes && commit && held !== committed) state.movedStopped = true
}

export function input(thumb: Thumb, asked: Level): void {
	apply(thumb, asked, false)
}

export function change(thumb: Thumb, asked: Level): void {
	apply(thumb, asked, true)
}

export function reset(turn: Turn, kind: ResetKind): void {
	if (state.destroyed || state.reread[turn] !== 'idle') return
	if (kind === 'allowed') {
		state.domLow = 2
		state.domHigh = 1
	} else if (kind === 'bound') {
		state.domLow = 0
		state.domHigh = 2
	}
	state.reread[turn] = 'pending'
}

export function reread(turn: Turn): void {
	if (state.reread[turn] !== 'pending') return
	state.reread[turn] = 'idle'
	if (state.destroyed) return
	settle()
}

export function refresh(): void {
	if (state.destroyed) return
	settle()
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	state.reread[1] = 'idle'
	state.reread[2] = 'idle'
}

export function holdsGap(): boolean {
	return (
		state.destroyed ||
		state.reread[1] === 'pending' ||
		state.reread[2] === 'pending' ||
		(state.domLow <= state.domHigh - 1 &&
			state.liveLow === state.domLow &&
			state.liveHigh === state.domHigh)
	)
}

export function projectsValues(): boolean {
	return (
		state.destroyed ||
		state.reread[1] === 'pending' ||
		state.reread[2] === 'pending' ||
		(state.projectedStart === state.domLow && state.projectedEnd === state.domHigh)
	)
}

export function stopsHeldEvent(): boolean {
	return !state.stalePassed
}

export function reportsMovedChange(): boolean {
	return !state.movedStopped
}

export function clearsOnDestroy(): boolean {
	return (
		!state.destroyed ||
		(state.reread[1] === 'idle' && state.reread[2] === 'idle' && !state.writtenAfterDestroy)
	)
}
