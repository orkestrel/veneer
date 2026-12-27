// Traces: src/browser/bootstrap/BootstrapAlert.ts:59-92
// Contract boundary: src/browser/bootstrap/BootstrapAlert.ts:82
interface AlertState {
	shown: boolean
	pending: Record<1 | 2, boolean>
	aborted: Record<1 | 2, boolean>
	closes: 0 | 1 | 2
	connected: boolean
	removals: number
	destroyed: boolean
	lateAt: boolean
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
}

export function close(attempt: 1 | 2): void {
	if (state.destroyed || state.closes !== attempt - 1) return
	state.closes = attempt
	state.shown = false
	state.pending[attempt] = true
}

export function complete(attempt: 1 | 2): void {
	if (!state.pending[attempt]) return
	state.pending[attempt] = false
	if (state.aborted[attempt]) return
	state.lateAt = state.destroyed
	state.connected = false
	state.removals += 1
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
