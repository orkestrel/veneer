// Traces: src/browser/bootstrap/BootstrapAlert.ts:107-149
// Contract boundary: src/browser/bootstrap/BootstrapAlert.ts:133
interface AlertState {
	shown: boolean
	pending: Record<1 | 2, boolean>
	aborted: Record<1 | 2, boolean>
	closes: 0 | 1 | 2
	connected: boolean
	removals: number
	destroyed: boolean
	lateAt: boolean
	focus: 'inside' | 'outside' | 'fallback'
	moved: boolean
}

const state: AlertState = {
	shown: true,
	pending: { 1: false, 2: false },
	aborted: { 1: false, 2: false },
	closes: 0,
	connected: true,
	removals: 0,
	destroyed: false,
	lateAt: false,
	focus: 'inside',
	moved: false,
}

export function close(attempt: 1 | 2): void {
	if (state.destroyed || state.closes !== attempt - 1) return
	state.closes = attempt
	state.shown = false
	state.pending[attempt] = true
}

export function moveFocus(): void {
	if (!state.connected || state.focus !== 'inside') return
	state.focus = 'outside'
	state.moved = true
}

export function complete(attempt: 1 | 2): void {
	if (!state.pending[attempt]) return
	state.pending[attempt] = false
	if (state.aborted[attempt]) return
	state.lateAt = state.destroyed
	state.connected = false
	state.removals += 1
	if (state.focus === 'inside') state.focus = 'fallback'
	destroy()
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	if (state.pending[1]) state.aborted[1] = true
	if (state.pending[2]) state.aborted[2] = true
}

export function removesOneTime(): boolean {
	return state.removals <= 1
}

export function staysAfterDestroy(): boolean {
	return !state.lateAt
}

export function removesAfterFade(): boolean {
	return state.connected || (!state.shown && state.removals === 1)
}

export function keepsMovedFocus(): boolean {
	return !state.moved || state.focus === 'outside'
}
