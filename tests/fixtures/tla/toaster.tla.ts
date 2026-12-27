// Traces: src/browser/VeneerToaster.ts:220-285, src/browser/VeneerToaster.ts:548-660, src/browser/VeneerToaster.ts:756-770, src/browser/VeneerToaster.ts:824-831, src/browser/VeneerToaster.ts:852-910, src/browser/VeneerToaster.ts:945-976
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
	urgent: boolean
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
	urgent: false,
	destroyed: false,
}

function active(toast: 'first' | 'second'): boolean {
	const stage = state.stage[toast]
	return stage === 'showing' || stage === 'shown' || stage === 'hiding'
}

// The limit is one status toast. An alert takes no place, so beside one neither toast waits.
function admit(toast: 'first' | 'second'): void {
	if (state.urgent && state.stage[toast] === 'queued') state.stage[toast] = 'showing'
	if (active('first') || active('second')) return
	if (state.stage[toast] === 'queued') state.stage[toast] = 'showing'
}

function arm(toast: 'first' | 'second'): void {
	if (toast === 'second' && state.urgent) return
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

// Pushes the second toast as an alert. The search stays in its bound because an alert enters an
// unheld stack here, and no focus or second show follows it.
export function raise(): void {
	if (state.destroyed || state.hovered || state.focus !== 'outside') return
	if (state.stage.second !== 'absent') return
	state.stage.second = 'queued'
	state.urgent = true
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
	if (state.destroyed || state.urgent) return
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
	if (state.destroyed || state.urgent || !active(toast)) return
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
	return state.urgent || !active('first') || !active('second')
}

export function drainsQueue(): boolean {
	return (
		state.destroyed ||
		(!state.urgent && (active('first') || active('second'))) ||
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
			(state.urgent || state.stage.second !== 'shown' || state.timer.second !== 'idle'))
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
