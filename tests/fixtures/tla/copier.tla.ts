// Traces: src/browser/VeneerCopier.ts:131-187, src/browser/VeneerCopier.ts:299-383, src/browser/VeneerCopier.ts:393-403, src/browser/VeneerCopier.ts:481-493
interface CopierState {
	newest: 'none' | 'first' | 'second'
	clipboard: 'none' | 'first' | 'second'
	destroyed: boolean
	phase: Record<'first' | 'second', 'idle' | 'writing' | 'waiting' | 'settled'>
	outcome: Record<'first' | 'second', 'none' | 'copied' | 'refused'>
	alert: Record<'first' | 'second', boolean>
	text: Record<'first' | 'second', boolean>
	label: Record<'first' | 'second', boolean>
	slow: Record<'first' | 'second', boolean>
	spinner: Record<'first' | 'second', boolean>
	filledAt: Record<'first' | 'second', 'none' | 'first' | 'second'>
	reported: Record<'first' | 'second', boolean>
	reportedAt: Record<'first' | 'second', boolean>
}

const state: CopierState = {
	newest: 'none',
	clipboard: 'none',
	destroyed: false,
	phase: { first: 'idle', second: 'idle' },
	outcome: { first: 'none', second: 'none' },
	alert: { first: false, second: false },
	text: { first: false, second: false },
	label: { first: false, second: false },
	slow: { first: false, second: false },
	spinner: { first: false, second: false },
	filledAt: { first: 'none', second: 'none' },
	reported: { first: false, second: false },
	reportedAt: { first: false, second: false },
}

function report(attempt: 'first' | 'second'): void {
	state.phase[attempt] = 'settled'
	state.spinner[attempt] = false
	if (state.destroyed) return
	state.reported[attempt] = true
}

function clear(attempt: 'first' | 'second'): void {
	if (state.destroyed || state.newest !== attempt) {
		report(attempt)
		return
	}
	const other = attempt === 'first' ? 'second' : 'first'
	if (!state.text[other]) state.alert[other] = false
	state.text[attempt] = false
	state.alert[attempt] = state.outcome[attempt] === 'refused'
	state.phase[attempt] = 'waiting'
}

export function copy(attempt: 'first' | 'second'): void {
	if (state.destroyed || state.phase[attempt] !== 'idle') return
	state.newest = attempt
	state.phase[attempt] = 'writing'
}

export function delay(attempt: 'first' | 'second'): void {
	if (state.destroyed || state.phase[attempt] !== 'writing' || state.newest !== attempt) return
	state.slow[attempt] = true
	state.spinner[attempt] = true
}

export function grant(attempt: 'first' | 'second'): void {
	if (state.phase[attempt] !== 'writing') return
	if (state.clipboard !== state.newest) state.clipboard = attempt
	state.outcome[attempt] = 'copied'
	clear(attempt)
}

export function reject(attempt: 'first' | 'second', active: boolean): void {
	if (state.phase[attempt] !== 'writing') return
	state.outcome[attempt] = 'refused'
	if (!state.destroyed && state.newest === attempt && active) {
		state.clipboard = attempt
		state.outcome[attempt] = 'copied'
	}
	clear(attempt)
}

export function fill(attempt: 'first' | 'second'): void {
	if (state.phase[attempt] !== 'waiting') return
	if (!state.destroyed && state.newest === attempt) {
		state.text[attempt] = true
		state.label[attempt] = true
		state.filledAt[attempt] = state.newest
	}
	report(attempt)
}

export function rest(attempt: 'first' | 'second'): void {
	state.label[attempt] = false
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	state.reportedAt = { first: state.reported.first, second: state.reported.second }
	state.label.first = false
	state.label.second = false
	state.spinner.first = false
	state.spinner.second = false
	state.alert.first = false
	state.alert.second = false
}

export function keepsNewestCopy(): boolean {
	return (
		state.newest === 'none' ||
		state.outcome[state.newest] !== 'copied' ||
		state.clipboard === state.newest
	)
}

export function fillsNewestAttempt(): boolean {
	return state.filledAt.first !== 'second' && state.filledAt.second !== 'first'
}

export function alertsWithText(): boolean {
	return (
		state.phase.first === 'writing' ||
		state.phase.first === 'waiting' ||
		state.phase.second === 'writing' ||
		state.phase.second === 'waiting' ||
		((!state.alert.first || state.text.first) && (!state.alert.second || state.text.second))
	)
}

export function spinsUntilResult(): boolean {
	return (
		state.destroyed ||
		((state.phase.first !== 'waiting' || state.spinner.first === state.slow.first) &&
			(state.phase.second !== 'waiting' || state.spinner.second === state.slow.second))
	)
}

export function stopsEachSpinner(): boolean {
	return (
		(state.phase.first !== 'settled' || !state.spinner.first) &&
		(state.phase.second !== 'settled' || !state.spinner.second)
	)
}

export function restoresOnDestroy(): boolean {
	return (
		!state.destroyed ||
		(!state.label.first && !state.label.second && !state.alert.first && !state.alert.second)
	)
}

export function reportsWhileLive(): boolean {
	return (
		!state.destroyed ||
		(state.reported.first === state.reportedAt.first &&
			state.reported.second === state.reportedAt.second)
	)
}
