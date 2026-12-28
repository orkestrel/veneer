// Traces: src/browser/VeneerForm.ts:158-218, src/browser/VeneerForm.ts:242-271, src/browser/VeneerForm.ts:378-474
interface FormState {
	receipt: 'none' | 'first' | 'second'
	open: boolean
	aborted: boolean
	refused: boolean
	external: boolean
	focused: boolean
	rendered: boolean
	stage: Record<'first' | 'second', 'idle' | 'focus' | 'refuse'>
	reported: Record<'first' | 'second', boolean>
	reportedAt: Record<'first' | 'second', boolean>
	focusedAt: Record<'first' | 'second', boolean>
	renderedAt: Record<'first' | 'second', boolean>
	externalAt: Record<'first' | 'second', boolean>
	receiptAt: Record<'first' | 'second', 'none' | 'first' | 'second'>
	destroyed: boolean
}

const state: FormState = {
	receipt: 'none',
	open: false,
	aborted: false,
	refused: false,
	external: false,
	focused: false,
	rendered: false,
	stage: { first: 'idle', second: 'idle' },
	reported: { first: false, second: false },
	reportedAt: { first: false, second: false },
	focusedAt: { first: false, second: false },
	renderedAt: { first: false, second: false },
	externalAt: { first: false, second: false },
	receiptAt: { first: 'none', second: 'none' },
	destroyed: false,
}

function applyReaction(
	reaction: 'none' | 'destroy' | 'reset' | 'submit',
	next: 'first' | 'second',
): void {
	if (reaction === 'destroy') {
		destroy()
		return
	}
	if (reaction === 'reset') {
		reset()
		return
	}
	if (reaction === 'submit') submitPass(next)
}

export function submitPass(slot: 'first' | 'second'): void {
	if (state.destroyed || state.open || state.external) return
	if (state.stage[slot] !== 'idle' || state.reported[slot]) return
	state.receipt = slot
	state.open = true
	state.aborted = false
	state.focused = false
	state.rendered = false
}

export function submitRefuse(reaction: 'none' | 'destroy' | 'reset'): void {
	if (state.destroyed || state.open) return
	state.rendered = true
	state.focused = true
	state.refused = true
	applyReaction(reaction, 'first')
}

export function invalidate(): void {
	if (state.destroyed) return
	state.external = true
	if (state.aborted || (state.receipt !== 'none' && state.open)) {
		state.refused = true
		state.rendered = true
	}
}

export function fill(): void {
	if (state.destroyed) return
	state.external = false
}

export function abort(slot: 'first' | 'second'): void {
	if (state.destroyed || !state.open || state.receipt !== slot) return
	state.open = false
	state.aborted = true
	state.stage[slot] = 'focus'
}

export function accept(slot: 'first' | 'second'): void {
	if (state.destroyed || !state.open || state.receipt !== slot) return
	state.open = false
	state.receipt = 'none'
	state.aborted = false
	state.refused = false
	state.external = false
}

export function runFocus(slot: 'first' | 'second'): void {
	if (state.stage[slot] !== 'focus') return
	state.stage[slot] = 'refuse'
	if (state.receipt !== slot) return
	state.aborted = false
	if (!state.external) {
		state.receipt = 'none'
		return
	}
	if (state.destroyed) return
	state.focused = true
	state.rendered = true
}

export function runRefuse(
	slot: 'first' | 'second',
	reaction: 'none' | 'destroy' | 'reset' | 'submit',
): void {
	if (state.stage[slot] !== 'refuse') return
	state.stage[slot] = 'idle'
	if (state.destroyed) return
	const current = state.receipt
	if (state.receipt !== slot) return
	state.aborted = false
	state.receipt = 'none'
	if (!state.external) return
	state.reported[slot] = true
	state.focusedAt[slot] = state.focused
	state.renderedAt[slot] = state.rendered
	state.externalAt[slot] = state.external
	state.receiptAt[slot] = current
	const other = slot === 'first' ? 'second' : 'first'
	applyReaction(reaction, other)
}

export function reset(): void {
	if (state.destroyed) return
	state.open = false
	state.receipt = 'none'
	state.aborted = false
	state.refused = false
	state.external = false
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	state.reportedAt = { first: state.reported.first, second: state.reported.second }
	state.open = false
	state.aborted = false
	state.refused = false
}

export function reportsWhileLive(): boolean {
	return (
		!state.destroyed ||
		(state.reported.first === state.reportedAt.first &&
			state.reported.second === state.reportedAt.second)
	)
}

export function reportsAfterFocusAndRender(): boolean {
	return (
		(!state.reported.first || (state.focusedAt.first && state.renderedAt.first)) &&
		(!state.reported.second || (state.focusedAt.second && state.renderedAt.second))
	)
}

export function reportsOnlyExternal(): boolean {
	return (
		(!state.reported.first || state.externalAt.first) &&
		(!state.reported.second || state.externalAt.second)
	)
}

export function dropsOvertakenAbort(): boolean {
	return (
		(!state.reported.first || state.receiptAt.first === 'first') &&
		(!state.reported.second || state.receiptAt.second === 'second')
	)
}

export function clearsOnDestroy(): boolean {
	return !state.destroyed || (!state.open && !state.aborted && !state.refused)
}

export function keepsAbortedForCurrent(): boolean {
	return !state.aborted || state.receipt !== 'none'
}
