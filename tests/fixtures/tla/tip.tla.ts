// Traces: src/browser/bootstrap/BootstrapTooltip.ts:283-406, src/browser/bootstrap/BootstrapTooltip.ts:408-412, src/browser/bootstrap/BootstrapTooltip.ts:448-466, src/browser/bootstrap/BootstrapTooltip.ts:708-733, src/browser/bootstrap/BootstrapTooltip.ts:735-764, src/browser/bootstrap/BootstrapTooltip.ts:782-806

// The `panel` hold stands while the pointer or the focus is inside the panel, and `hide` is every
// close a call, a press outside, another tip, a dismiss control, or a lost trigger box asks for.
interface TipState {
	panel: boolean
	visible: boolean
	opening: boolean
	closing: boolean
	withheld: boolean
	closes: number
	active: Record<'trigger' | 'panel', boolean>
	hovered: 'unset' | 'yes' | 'no'
	timer: 'idle' | 'show' | 'hide'
	toggled: boolean
	destroyed: boolean
}

const state: TipState = {
	panel: false,
	visible: false,
	opening: false,
	closing: false,
	withheld: false,
	closes: 1,
	active: { trigger: false, panel: false },
	hovered: 'unset',
	timer: 'idle',
	toggled: false,
	destroyed: false,
}

function held(): boolean {
	return state.active.trigger || state.active.panel
}

function settled(): boolean {
	return !state.destroyed && state.timer === 'idle' && !state.opening && !state.closing
}

function begin(): void {
	if (state.visible) state.timer = 'idle'
	if (state.visible || state.hovered === 'yes') {
		state.hovered = 'yes'
		return
	}
	state.hovered = 'yes'
	state.timer = 'show'
}

function depart(): void {
	if (held()) return
	state.hovered = 'no'
	state.timer = 'hide'
}

function fade(): void {
	state.visible = false
	state.active.trigger = false
	state.active.panel = false
	state.hovered = 'unset'
	state.timer = 'idle'
	state.toggled = false
	state.closes = 0
	state.closing = true
}

export function enter(source: 'trigger' | 'panel'): void {
	if (state.destroyed || (source === 'panel' && !state.panel)) return
	state.active[source] = true
	begin()
}

export function leave(source: 'trigger' | 'panel'): void {
	if (state.destroyed || !state.active[source]) return
	state.active[source] = false
	depart()
}

export function toggle(): void {
	if (state.destroyed) return
	if (state.visible) depart()
	else {
		if (state.hovered !== 'yes') state.toggled = true
		begin()
	}
}

export function hide(): void {
	if (state.destroyed || !state.visible) return
	fade()
}

export function expire(): void {
	const timer = state.timer
	if (timer === 'idle') return
	state.timer = 'idle'
	if (timer === 'show') {
		if (state.hovered !== 'yes') return
		state.panel = true
		state.visible = true
		state.withheld = false
		state.opening = true
		state.closing = false
		return
	}
	if (state.hovered === 'yes') return
	if (state.visible) fade()
	else if (!state.closing) {
		state.panel = false
		if (state.withheld) state.closes += 1
		state.withheld = false
	}
}

export function open(): void {
	if (!state.opening) return
	state.opening = false
	if (!state.visible) return
	if (state.hovered === 'no') depart()
	state.hovered = 'no'
}

export function close(): void {
	if (!state.closing || state.opening) return
	state.closing = false
	if (held()) {
		state.withheld = true
		return
	}
	if (state.hovered !== 'yes') state.panel = false
	state.closes += 1
}

export function destroy(): void {
	state.destroyed = true
	state.timer = 'idle'
	state.opening = false
	state.closing = false
	state.visible = false
	state.withheld = false
	state.panel = false
}

export function keepsUnderPointer(): boolean {
	return state.destroyed || state.timer !== 'hide' || !held()
}

export function showsUnderPointer(): boolean {
	return !settled() || !held() || state.visible
}

export function removesFadedPanel(): boolean {
	return !settled() || held() || state.visible || !state.panel
}

export function closesOneTime(): boolean {
	return !settled() || held() || state.visible || state.closes === 1
}

export function hidesAfterLeave(): boolean {
	return !settled() || held() || !state.visible || state.toggled
}

export function releasesOnDestroy(): boolean {
	return (
		!state.destroyed ||
		(!state.panel &&
			!state.visible &&
			!state.opening &&
			!state.closing &&
			!state.withheld &&
			state.timer === 'idle')
	)
}
