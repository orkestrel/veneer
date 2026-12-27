// Traces: src/browser/VeneerPalette.ts:415-464, src/browser/VeneerPalette.ts:549-590, src/browser/VeneerPalette.ts:616-642, src/browser/VeneerListbox.ts:386-420, src/browser/VeneerListbox.ts:1101-1202
interface PaletteState {
	shown: boolean
	focused: boolean
	page: 'first' | 'status'
	text: 'blank' | 'typed'
	kept: 'blank' | 'typed'
	asked: Record<'first' | 'status', 'none' | 'blank' | 'typed'>
	rows: Record<'first' | 'status', 'blank' | 'typed'>
	request: 'none' | 'live'
	failed: 'none' | 'first' | 'status'
	late: boolean
	destroyed: boolean
}

// The author's rows answer the blank text of each page.
const state: PaletteState = {
	shown: false,
	focused: false,
	page: 'first',
	text: 'blank',
	kept: 'blank',
	asked: { first: 'blank', status: 'blank' },
	rows: { first: 'blank', status: 'blank' },
	request: 'none',
	failed: 'none',
	late: false,
	destroyed: false,
}

function interrupt(): void {
	if (state.request === 'live') state.asked[state.page] = 'none'
}

function cancel(): void {
	state.request = 'none'
	state.late = false
}

function send(): void {
	cancel()
	state.asked[state.page] = state.text
	state.failed = 'none'
	state.request = 'live'
}

function turn(page: 'first' | 'status', text: 'blank' | 'typed'): void {
	const failed = state.failed !== 'none'
	interrupt()
	if (failed) state.asked[state.page] = 'none'
	cancel()
	state.page = page
	state.text = text
	if (failed || state.asked[page] !== text) send()
}

export function show(): void {
	if (state.destroyed || state.shown) return
	state.shown = true
	state.focused = true
	turn('first', 'blank')
}

export function type(text: 'blank' | 'typed'): void {
	if (!state.shown || !state.focused || state.text === text) return
	state.text = text
	send()
}

export function open(): void {
	if (!state.shown || !state.focused || state.page === 'status') return
	state.kept = state.text
	turn('status', 'blank')
}

export function back(): void {
	if (!state.shown || !state.focused || state.page === 'first') return
	turn('first', state.kept)
}

export function linger(): void {
	if (state.request === 'live') state.late = true
}

export function answer(): void {
	if (state.request !== 'live') return
	cancel()
	state.rows[state.page] = state.text
}

export function fail(): void {
	if (state.request !== 'live') return
	cancel()
	state.failed = state.page
}

export function retry(): void {
	if (!state.shown || !state.focused || state.failed === 'none') return
	send()
}

export function blur(): void {
	if (!state.shown || !state.focused) return
	state.focused = false
	interrupt()
	cancel()
}

export function focus(): void {
	if (!state.shown || state.focused) return
	state.focused = true
	if (state.asked[state.page] !== state.text) send()
}

export function close(): void {
	if (!state.shown) return
	state.shown = false
	state.focused = false
	interrupt()
	cancel()
}

export function destroy(): void {
	if (state.destroyed) return
	state.destroyed = true
	state.shown = false
	state.focused = false
	cancel()
}

// Rows under a text answer that text, unless a query for it runs or its failure stands.
export function answersShownText(): boolean {
	return (
		!state.focused ||
		state.request === 'live' ||
		state.failed !== 'none' ||
		state.rows[state.page] === state.text
	)
}

export function failsOnItsPage(): boolean {
	return !state.shown || state.failed === 'none' || state.failed === state.page
}

export function marksLateWhileAsking(): boolean {
	return !state.late || state.request === 'live'
}

export function asksWhileShown(): boolean {
	return state.request === 'none' || (state.shown && state.focused)
}

export function releasesOnDestroy(): boolean {
	return !state.destroyed || (state.request === 'none' && !state.late && !state.shown)
}
