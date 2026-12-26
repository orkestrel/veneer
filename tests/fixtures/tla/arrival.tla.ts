// Traces: app/browser/Showcase.ts:477-482, app/browser/Showcase.ts:529-579, app/browser/Showcase.ts:685-693, app/browser/Showcase.ts:749-766
// Contract boundary: app/browser/Showcase.ts:577
interface ArrivalState {
	turn: 0 | 1 | 2
	address: 0 | 1 | 2
	queued: Record<1 | 2, boolean>
	live: 0 | 1 | 2
	waiting: Record<1 | 2, boolean>
	drawer: 'hidden' | 'showing' | 'shown' | 'hiding'
	presses: 0 | 1 | 2
	screen: 0 | 1 | 2
	destroyed: boolean
	arrivedAt: 0 | 1 | 2
	drawerAt: 'hidden' | 'showing' | 'shown' | 'hiding'
	lateAt: boolean
}

const state: ArrivalState = {
	turn: 0,
	address: 0,
	queued: { 1: false, 2: false },
	live: 0,
	waiting: { 1: false, 2: false },
	drawer: 'hidden',
	presses: 0,
	screen: 0,
	destroyed: false,
	arrivedAt: 0,
	drawerAt: 'hidden',
	lateAt: false,
}

function matchesAddress(visit: 1 | 2): boolean {
	return state.address === visit
}

export function follow(visit: 1 | 2): void {
	if (state.turn !== visit - 1) return
	state.turn = visit
	state.address = visit
	state.queued[visit] = true
}

export function locate(visit: 1 | 2): void {
	if (!state.queued[visit] || (visit === 2 && state.queued[1])) return
	state.queued[visit] = false
	if (state.destroyed) return
	state.live = visit
	state.waiting[visit] = true
}

export function press(count: 1 | 2): void {
	if (state.destroyed || state.drawer !== 'hidden' || state.presses !== count - 1) return
	state.presses = count
	state.drawer = 'showing'
}

export function open(): void {
	if (state.drawer === 'showing') state.drawer = 'shown'
}

export function hide(visit: 1 | 2): void {
	if (!state.waiting[visit] || state.live !== visit) return
	if (state.drawer === 'shown') state.drawer = 'hiding'
}

export function refuse(visit: 1 | 2): void {
	if (!state.waiting[visit] || state.live !== visit || state.drawer !== 'shown') return
	state.waiting[visit] = false
	if (matchesAddress(visit)) state.address = state.screen
}

export function close(): void {
	if (state.drawer === 'hiding') state.drawer = 'hidden'
}

export function abandon(visit: 1 | 2): void {
	if (state.live !== visit) state.waiting[visit] = false
}

export function arrive(visit: 1 | 2): void {
	if (!state.waiting[visit]) return
	if (state.live !== visit) return
	if (state.drawer !== 'hidden') return
	state.waiting[visit] = false
	if (!matchesAddress(visit)) return
	state.screen = visit
	state.arrivedAt = state.address
	state.drawerAt = state.drawer
	state.lateAt = state.destroyed
}

export function destroy(): void {
	state.destroyed = true
	state.live = 0
}

export function arrivesAtAddress(): boolean {
	return state.screen === state.arrivedAt
}

export function arrivesBesideClosedDrawer(): boolean {
	return state.drawerAt === 'hidden'
}

export function staysSilentAfterDestroy(): boolean {
	return !state.lateAt
}

export function settlesAtAddress(): boolean {
	return (
		state.destroyed ||
		state.queued[1] ||
		state.queued[2] ||
		state.waiting[1] ||
		state.waiting[2] ||
		state.screen === state.address
	)
}
