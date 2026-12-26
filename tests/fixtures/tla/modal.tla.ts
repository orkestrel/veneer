// Traces: src/browser/bootstrap/BootstrapModal.ts:177-203, src/browser/bootstrap/BootstrapModal.ts:231-267, src/browser/bootstrap/BootstrapModal.ts:269-314, src/browser/bootstrap/BootstrapModal.ts:316-341, src/browser/bootstrap/BootstrapBackdrop.ts:36-85
// Contract boundary: tests/src/browser/bootstrap/BootstrapModal.test.ts:934
interface ModalState {
	phase: Record<
		'first' | 'second',
		'hidden' | 'waiting' | 'opening' | 'shown' | 'closing' | 'fading'
	>
	destroyed: boolean
	lock: Record<'first' | 'second', boolean>
	trap: 'none' | 'first' | 'second'
	marker: boolean
	yieldedAt: boolean
	bounce: Record<'early' | 'late', 'idle' | 'raised' | 'settling'>
	overflow: 'authored' | 'hidden'
	raised: boolean
}

const state: ModalState = {
	phase: { first: 'hidden', second: 'hidden' },
	destroyed: false,
	lock: { first: false, second: false },
	trap: 'none',
	marker: false,
	yieldedAt: false,
	bounce: { early: 'idle', late: 'idle' },
	overflow: 'authored',
	raised: false,
}

export function show(modal: 'first' | 'second'): void {
	if (state.phase[modal] !== 'hidden') return
	if (modal === 'first' && state.destroyed) return
	state.phase[modal] = 'waiting'
	state.lock[modal] = true
	state.marker = true
	state.yieldedAt = false
}

export function dim(modal: 'first' | 'second'): void {
	if (state.phase[modal] !== 'waiting') return
	state.phase[modal] = 'opening'
}

export function open(modal: 'first' | 'second'): void {
	if (state.phase[modal] !== 'opening') return
	state.phase[modal] = 'shown'
	state.trap = modal
}

export function hide(): void {
	if (state.phase.first !== 'shown') return
	state.phase.first = 'closing'
	if (state.trap === 'first') state.trap = 'none'
}

export function fade(): void {
	if (state.phase.first !== 'closing') return
	state.phase.first = 'fading'
}

export function close(): void {
	if (state.phase.first !== 'fading') return
	state.phase.first = 'hidden'
	state.lock.first = false
	state.marker = false
	state.yieldedAt = state.phase.second !== 'hidden'
}

export function press(attempt: 'early' | 'late', tall: boolean): void {
	if (state.bounce[attempt] !== 'idle') return
	if (
		state.phase.first !== 'opening' &&
		state.phase.first !== 'shown' &&
		state.phase.first !== 'closing'
	)
		return
	if (state.raised || state.overflow === 'hidden') return
	if (!tall) state.overflow = 'hidden'
	state.raised = true
	state.bounce[attempt] = 'raised'
}

export function lower(attempt: 'early' | 'late'): void {
	if (state.bounce[attempt] !== 'raised') return
	state.raised = false
	state.bounce[attempt] = 'settling'
}

export function settle(attempt: 'early' | 'late'): void {
	if (state.bounce[attempt] !== 'settling') return
	state.bounce[attempt] = 'idle'
	state.overflow = 'authored'
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	state.phase.first = 'hidden'
	state.lock.first = false
	if (state.trap === 'first') state.trap = 'none'
	state.bounce.early = 'idle'
	state.bounce.late = 'idle'
	state.raised = false
	state.overflow = 'authored'
	const visible =
		state.phase.second === 'waiting' ||
		state.phase.second === 'opening' ||
		state.phase.second === 'shown'
	if (!visible) state.marker = false
}

export function marksBodyWhileVisible(): boolean {
	return (
		state.marker ||
		state.yieldedAt ||
		(state.phase.first === 'hidden' && state.phase.second === 'hidden')
	)
}

export function locksWhileVisible(): boolean {
	return (
		state.lock.first === (state.phase.first !== 'hidden') &&
		state.lock.second === (state.phase.second !== 'hidden')
	)
}

export function trapsOnlyShown(): boolean {
	return state.trap === 'none' || state.phase[state.trap] === 'shown'
}

export function restoresOverflow(): boolean {
	return (
		state.bounce.early !== 'idle' || state.bounce.late !== 'idle' || state.overflow === 'authored'
	)
}

export function stopsBounceOnDestroy(): boolean {
	return !state.destroyed || (state.bounce.early === 'idle' && state.bounce.late === 'idle')
}
