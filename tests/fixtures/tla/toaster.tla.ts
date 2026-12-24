// Traces: src/browser/VeneerToaster.ts:223-301, src/browser/VeneerToaster.ts:310-409, src/browser/VeneerToaster.ts:434-441, src/browser/VeneerToaster.ts:461-525
interface ToasterState {
	stage: Record<
		'first' | 'second',
		'absent' | 'queued' | 'showing' | 'shown' | 'hiding' | 'released'
	>
	timer: Record<'first' | 'second', 'idle' | 'armed' | 'stale'>
	spent: Record<'first' | 'second', boolean>
	hides: Record<'first' | 'second', number>
	hovered: boolean
	focus: 'outside' | 'host' | 'first' | 'second'
	held: boolean
	destroyed: boolean
}

const state: ToasterState = {
	stage: { first: 'absent', second: 'absent' },
	timer: { first: 'idle', second: 'idle' },
	spent: { first: false, second: false },
	hides: { first: 0, second: 0 },
	hovered: false,
	focus: 'outside',
	held: false,
	destroyed: false,
}

function active(toast: 'first' | 'second'): boolean {
	const stage = state.stage[toast]
	return stage === 'showing' || stage === 'shown' || stage === 'hiding'
}

function admit(toast: 'first' | 'second'): void {
	if (active('first') || active('second')) return
	if (state.stage[toast] === 'queued') state.stage[toast] = 'showing'
}

function arm(toast: 'first' | 'second'): void {
	if (state.hovered || state.held) state.timer[toast] = 'idle'
	else if (state.stage[toast] === 'shown' && !state.spent[toast] && state.timer[toast] === 'idle')
		state.timer[toast] = 'armed'
}

function refresh(): void {
	admit('first')
	admit('second')
	arm('first')
	arm('second')
}

function fade(toast: 'first' | 'second'): void {
	state.stage[toast] = 'hiding'
	state.hides[toast] += 1
}

export function push(toast: 'first' | 'second'): void {
	if (state.destroyed || state.stage[toast] !== 'absent') return
	state.stage[toast] = 'queued'
	refresh()
}

export function open(toast: 'first' | 'second'): void {
	if (state.destroyed || state.stage[toast] !== 'showing') return
	state.stage[toast] = 'shown'
	state.spent[toast] = false
	state.timer[toast] = 'idle'
	refresh()
}

export function expire(toast: 'first' | 'second'): void {
	if (state.timer[toast] === 'idle') return
	state.timer[toast] = 'idle'
	state.spent[toast] = true
	if (state.stage[toast] === 'shown') fade(toast)
}

export function hide(toast: 'first' | 'second'): void {
	if (state.destroyed) return
	if (state.stage[toast] === 'showing' || state.stage[toast] === 'shown') fade(toast)
}

export function show(toast: 'first' | 'second'): void {
	if (state.destroyed) return
	if (state.stage[toast] !== 'shown' && state.stage[toast] !== 'hiding') return
	state.stage[toast] = 'showing'
	state.hides[toast] = 0
	if (state.timer[toast] === 'armed') state.timer[toast] = 'stale'
}

export function release(toast: 'first' | 'second', target: 'outside' | 'host'): void {
	if (state.destroyed || state.stage[toast] !== 'hiding') return
	state.stage[toast] = 'released'
	state.timer[toast] = 'idle'
	if (state.focus === toast) {
		state.focus = target
		state.held = false
	}
	refresh()
}

export function enter(): void {
	if (state.destroyed) return
	state.hovered = true
	refresh()
}

export function leave(): void {
	if (state.destroyed) return
	state.hovered = false
	refresh()
}

export function focus(toast: 'first' | 'second'): void {
	if (state.destroyed || !active(toast)) return
	state.focus = toast
	state.held = true
	refresh()
}

export function blur(): void {
	if (state.destroyed) return
	state.focus = 'outside'
	state.held = false
	refresh()
}

export function destroy(): void {
	state.destroyed = true
	state.timer.first = 'idle'
	state.timer.second = 'idle'
}

export function admitsWithinLimit(): boolean {
	return !active('first') || !active('second')
}

export function drainsQueue(): boolean {
	return (
		state.destroyed ||
		active('first') ||
		active('second') ||
		(state.stage.first !== 'queued' && state.stage.second !== 'queued')
	)
}

export function hidesOneTime(): boolean {
	return state.hides.first <= 1 && state.hides.second <= 1
}

export function restartsDelay(): boolean {
	return (
		(state.stage.first !== 'shown' || state.timer.first !== 'stale') &&
		(state.stage.second !== 'shown' || state.timer.second !== 'stale')
	)
}

export function dismissesUnheld(): boolean {
	return (
		state.destroyed ||
		state.hovered ||
		state.focus === 'first' ||
		state.focus === 'second' ||
		((state.stage.first !== 'shown' || state.timer.first !== 'idle') &&
			(state.stage.second !== 'shown' || state.timer.second !== 'idle'))
	)
}

export function holdsWhileHeld(): boolean {
	return (
		(!state.hovered && state.focus !== 'first' && state.focus !== 'second') ||
		(state.timer.first === 'idle' && state.timer.second === 'idle')
	)
}

export function returnsFocus(): boolean {
	return (
		(state.focus !== 'first' || active('first')) && (state.focus !== 'second' || active('second'))
	)
}

export function releasesOnDestroy(): boolean {
	return !state.destroyed || (state.timer.first === 'idle' && state.timer.second === 'idle')
}
