// Traces: src/browser/VeneerSplitter.ts:48-60, src/browser/VeneerSplitter.ts:111-118, src/browser/VeneerSplitter.ts:151-173, src/browser/VeneerSplitter.ts:205-251, src/browser/VeneerSplitter.ts:253-328, src/browser/VeneerSplitter.ts:367-523
type Size = 'collapsed' | 'initial' | 'moved'
type Expanded = 'initial' | 'moved'

interface SplitterState {
	box: boolean
	boxQueued: boolean
	projected: boolean
	size: Size
	expansion: Expanded
	domSize: 'none' | Size
	captured: boolean
	origin: Size
	originExpansion: Expanded
	hostSkewed: boolean
	notice: 'none' | 'change' | 'restore' | 'end'
	boxAt: boolean
	abortedAt: boolean
	destroyed: boolean
}

const state: SplitterState = {
	box: true,
	boxQueued: false,
	projected: true,
	size: 'initial',
	expansion: 'initial',
	domSize: 'initial',
	captured: false,
	origin: 'initial',
	originExpansion: 'initial',
	hostSkewed: false,
	notice: 'none',
	boxAt: true,
	abortedAt: false,
	destroyed: false,
}

function project(): void {
	if (state.destroyed) return
	state.projected = true
	state.domSize = state.size
}

function release(): void {
	state.projected = false
	state.domSize = 'none'
}

function finish(aborted: boolean): void {
	if (!state.captured || state.destroyed) return
	state.captured = false
	state.hostSkewed = false
	if (aborted && state.size !== state.origin) {
		state.size = state.origin
		state.expansion = state.originExpansion
		state.notice = 'restore'
	} else {
		state.notice = 'end'
	}
	state.abortedAt = aborted
	if (state.box) project()
	else release()
}

function checkGeometry(): void {
	if (!state.captured) return
	if (!state.box || state.hostSkewed) finish(true)
}

function reconcile(): void {
	if (state.destroyed) return
	if (!state.box) {
		if (state.captured) checkGeometry()
		if (state.projected) release()
		return
	}
	if (!state.projected) {
		state.notice = 'none'
		project()
	}
}

export function breakpoint(visible: boolean): void {
	if (state.destroyed || state.box === visible) return
	state.box = visible
	state.boxQueued = true
}

export function observeBox(): void {
	if (state.destroyed || !state.boxQueued) return
	state.boxQueued = false
	reconcile()
}

export function hostResize(): void {
	if (state.destroyed || !state.captured || state.hostSkewed) return
	state.hostSkewed = true
}

export function observeHost(): void {
	if (state.destroyed || !state.captured || !state.hostSkewed) return
	checkGeometry()
}

export function press(): void {
	if (state.destroyed || state.captured) return
	reconcile()
	if (!state.box) return
	state.captured = true
	state.origin = state.size
	state.originExpansion = state.expansion
	state.hostSkewed = false
	state.abortedAt = false
}

export function drag(): void {
	if (state.destroyed || !state.captured) return
	checkGeometry()
	if (!state.captured) return
	if (state.size === 'moved') return
	state.abortedAt = false
	state.size = 'moved'
	state.expansion = 'moved'
	state.boxAt = state.box
	state.notice = 'change'
	project()
}

export function endDrag(): void {
	if (state.destroyed || !state.captured) return
	finish(false)
}

export function escape(): void {
	if (state.destroyed || !state.captured) return
	finish(true)
}

export function keyStep(): void {
	if (state.destroyed || state.captured) return
	reconcile()
	if (!state.box) return
	state.abortedAt = false
	if (state.size === 'collapsed') {
		state.size = state.expansion
	} else {
		state.size = state.size === 'initial' ? 'moved' : 'initial'
		state.expansion = state.size
	}
	state.boxAt = state.box
	state.notice = 'change'
	project()
}

export function call(kind: 'resize' | 'collapse' | 'expand'): void {
	if (state.destroyed || state.captured) return
	reconcile()
	if (!state.box) return
	if (kind === 'resize') {
		const next: Expanded = state.size === 'initial' ? 'moved' : 'initial'
		if (state.size === next) return
		state.abortedAt = false
		state.size = next
		state.expansion = next
	} else if (kind === 'collapse') {
		if (state.size === 'collapsed') return
		state.abortedAt = false
		state.size = 'collapsed'
	} else {
		if (state.size !== 'collapsed') return
		state.abortedAt = false
		state.size = state.expansion
	}
	state.boxAt = state.box
	state.notice = 'change'
	project()
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	state.captured = false
	state.boxQueued = false
	state.hostSkewed = false
	state.notice = 'none'
	state.abortedAt = false
	release()
}

export function releasesWhenDormant(): boolean {
	return state.box || state.boxQueued || (!state.projected && state.domSize === 'none')
}

export function projectsWhenAwake(): boolean {
	return (
		!state.box ||
		state.boxQueued ||
		state.destroyed ||
		(state.projected && state.domSize === state.size)
	)
}

export function dropsCaptureWithoutBox(): boolean {
	return state.box || state.boxQueued || !state.captured
}

export function changesOnlyWithBox(): boolean {
	return state.notice !== 'change' || (state.boxAt && !state.destroyed)
}

export function restoresOriginOnAbort(): boolean {
	return !state.abortedAt || state.size === state.origin
}

export function releasesOnDestroy(): boolean {
	return !state.destroyed || (!state.projected && !state.captured && state.domSize === 'none')
}
