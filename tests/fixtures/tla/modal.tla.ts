// Traces: src/browser/bootstrap/BootstrapModal.ts:181-209, src/browser/bootstrap/BootstrapModal.ts:234-275, src/browser/bootstrap/BootstrapModal.ts:277-331, src/browser/bootstrap/BootstrapModal.ts:333-358, src/browser/bootstrap/BootstrapBackdrop.ts:36-89, src/browser/bootstrap/BootstrapTrap.ts:47-78
// Contract boundary: tests/src/browser/bootstrap/BootstrapModal.test.ts:934
interface ModalState {
	phase: Record<
		'first' | 'second',
		'hidden' | 'waiting' | 'opening' | 'focusing' | 'shown' | 'closing' | 'fading'
	>
	destroyed: boolean
	lock: Record<'first' | 'second', boolean>
	trap: 'none' | 'first' | 'second'
	entering: boolean
	lateAt: boolean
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
	entering: false,
	lateAt: false,
	marker: false,
	yieldedAt: false,
	bounce: { early: 'idle', late: 'idle' },
	overflow: 'authored',
	raised: false,
}

function pass(): void {
	const held = state.phase.second === 'focusing' || state.phase.second === 'shown'
	state.trap = held ? 'second' : 'none'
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
	state.phase[modal] = 'focusing'
	state.trap = modal
	if (modal === 'first') state.entering = true
}

export function announce(modal: 'first' | 'second'): void {
	if (modal === 'second') {
		if (state.phase.second === 'focusing') state.phase.second = 'shown'
		return
	}
	if (!state.entering) return
	state.entering = false
	if (state.destroyed) return
	state.lateAt = state.destroyed
	state.phase.first = 'shown'
}

export function hide(): void {
	if (state.phase.first !== 'shown') return
	state.phase.first = 'closing'
	if (state.trap === 'first') pass()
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
		state.phase.first !== 'focusing' &&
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
	if (state.trap === 'first') pass()
	state.bounce.early = 'idle'
	state.bounce.late = 'idle'
	state.raised = false
	state.overflow = 'authored'
	const visible =
		state.phase.second === 'waiting' ||
		state.phase.second === 'opening' ||
		state.phase.second === 'focusing' ||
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
	return (
		state.trap === 'none' ||
		state.phase[state.trap] === 'focusing' ||
		state.phase[state.trap] === 'shown'
	)
}

export function trapsWhileShown(): boolean {
	return state.trap !== 'none' || (state.phase.first !== 'shown' && state.phase.second !== 'shown')
}

export function announcesOnlyLive(): boolean {
	return !state.lateAt
}

export function restoresOverflow(): boolean {
	return (
		state.bounce.early !== 'idle' || state.bounce.late !== 'idle' || state.overflow === 'authored'
	)
}

export function stopsBounceOnDestroy(): boolean {
	return !state.destroyed || (state.bounce.early === 'idle' && state.bounce.late === 'idle')
}
