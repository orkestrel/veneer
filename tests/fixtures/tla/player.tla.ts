// Traces: src/browser/VeneerPlayer.ts:152-175, src/browser/VeneerPlayer.ts:178-194, src/browser/VeneerPlayer.ts:218-231, src/browser/VeneerPlayer.ts:246-252
// Contract boundary: src/browser/VeneerPlayer.ts:167
interface PlayerState {
	active: boolean
	waiting: boolean
	settle: 'none' | 'start' | 'abort' | 'refuse' | 'broken'
	notice: boolean
	broken: boolean
	starts: 0 | 1 | 2
	pressed: boolean
	refusals: number
	reports: number
	destroyed: boolean
	lateAt: boolean
}

const state: PlayerState = {
	active: false,
	waiting: false,
	settle: 'none',
	notice: false,
	broken: false,
	starts: 0,
	pressed: false,
	refusals: 0,
	reports: 0,
	destroyed: false,
	lateAt: false,
}

function report(): void {
	if (state.destroyed) return
	state.reports += 1
	state.lateAt = state.destroyed
}

export function play(start: 1 | 2): void {
	if (state.destroyed || state.active || state.waiting || state.broken) return
	if (state.starts !== start - 1) return
	state.starts = start
	state.active = true
	state.waiting = true
	state.settle = 'none'
	state.notice = true
}

export function begin(): void {
	if (state.waiting && state.settle === 'none') state.settle = 'start'
}

export function refuse(): void {
	if (!state.waiting || state.settle !== 'none') return
	state.settle = 'refuse'
	state.refusals += 1
	state.active = false
	state.notice = true
}

export function fail(): void {
	if (state.broken || state.destroyed || !state.waiting || state.settle !== 'none') return
	state.broken = true
	state.settle = 'broken'
	state.refusals += 1
	report()
	state.active = false
	state.notice = true
}

export function pause(): void {
	if (state.destroyed || !state.active) return
	state.active = false
	state.notice = true
	if (state.waiting && state.settle === 'none') state.settle = 'abort'
}

export function resume(): void {
	if (!state.waiting || state.settle === 'none') return
	state.waiting = false
	if (state.settle === 'start' || state.settle === 'abort') return
	if (state.settle === 'broken') return
	report()
}

export function notice(): void {
	if (!state.notice) return
	state.notice = false
	if (state.destroyed) return
	state.pressed = state.active
}

export function destroy(): void {
	state.destroyed = true
	state.pressed = false
}

export function reportsRefusalOneTime(): boolean {
	return state.reports <= state.refusals
}

export function reportsEachRefusal(): boolean {
	return state.destroyed || state.waiting || state.reports === state.refusals
}

export function staysSilentAfterDestroy(): boolean {
	return !state.lateAt
}

export function projectsActive(): boolean {
	return state.destroyed ? !state.pressed : state.notice || state.pressed === state.active
}
