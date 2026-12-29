// Traces: src/browser/bootstrap/BootstrapToast.ts:89-103, src/browser/bootstrap/BootstrapToast.ts:106-147, src/browser/bootstrap/BootstrapToast.ts:150-195, src/browser/bootstrap/BootstrapToast.ts:221-250
interface ToastState {
	pending: Record<'first' | 'second', 'none' | 'showing' | 'hiding'>
	intent: 'open' | 'closed'
	shown: boolean
	faded: boolean
	timers: number
	held: boolean
	hovered: boolean
	destroyed: boolean
}

const state: ToastState = {
	pending: { first: 'none', second: 'none' },
	intent: 'closed',
	shown: false,
	faded: false,
	timers: 0,
	held: false,
	hovered: false,
	destroyed: false,
}

function clear(): void {
	if (state.held) state.timers -= 1
	state.held = false
}

function schedule(): void {
	if (state.destroyed || state.hovered) return
	if (state.intent !== 'open') return
	clear()
	state.timers += 1
	state.held = true
}

function discard(phase: 'showing' | 'hiding'): void {
	if (state.pending.first === phase) state.pending.first = 'none'
	if (state.pending.second === phase) state.pending.second = 'none'
}

function dismiss(wait: 'first' | 'second'): void {
	if (
		state.destroyed ||
		!state.shown ||
		state.pending.first === 'hiding' ||
		state.pending.second === 'hiding'
	)
		return
	clear()
	discard('showing')
	state.intent = 'closed'
	state.faded = true
	state.pending[wait] = 'hiding'
}

export function show(wait: 'first' | 'second'): void {
	if (state.destroyed || state.pending[wait] !== 'none') return
	clear()
	discard('hiding')
	state.intent = 'open'
	state.shown = true
	state.faded = true
	state.pending[wait] = 'showing'
}

export function hide(wait: 'first' | 'second'): void {
	if (state.pending[wait] !== 'none') return
	dismiss(wait)
}

export function expire(wait: 'first' | 'second'): void {
	if (state.timers === 0 || state.pending[wait] !== 'none') return
	state.timers -= 1
	if (state.timers === 0) state.held = false
	dismiss(wait)
}

export function complete(wait: 'first' | 'second'): void {
	const phase = state.pending[wait]
	if (phase === 'none') return
	state.pending[wait] = 'none'
	state.faded = false
	if (phase === 'showing') schedule()
	else state.shown = false
}

export function enter(): void {
	if (state.destroyed || state.hovered) return
	state.hovered = true
	clear()
}

export function leave(): void {
	if (state.destroyed || !state.hovered) return
	state.hovered = false
	schedule()
}

export function destroy(): void {
	if (state.destroyed) return
	clear()
	state.destroyed = true
	discard('showing')
	discard('hiding')
	state.shown = false
}

export function settlesNewestRequest(): boolean {
	return (
		state.destroyed ||
		state.pending.first !== 'none' ||
		state.pending.second !== 'none' ||
		state.shown === (state.intent === 'open')
	)
}

export function fadesWhileHiding(): boolean {
	return state.destroyed || state.intent === 'open' || !state.shown || state.faded
}

export function holdsWhileHovered(): boolean {
	return !state.hovered || state.timers === 0
}

export function armsOnlyVisible(): boolean {
	return state.timers === 0 || state.intent === 'open'
}

export function releasesOnDestroy(): boolean {
	return (
		!state.destroyed ||
		(!state.shown &&
			state.timers === 0 &&
			state.pending.first === 'none' &&
			state.pending.second === 'none')
	)
}
