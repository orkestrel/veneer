// Traces: app/browser/Settings.ts:184-194, app/browser/Settings.ts:196-226, app/browser/Settings.ts:288-343
// Contract boundary: app/browser/Settings.ts:312
interface SettingsState {
	words: 'loading' | 'ready' | 'saving' | 'saved' | 'canceled' | 'conflict' | 'unavailable'
	reading: 'none' | 'asked' | 'found' | 'refused'
	saving: 'none' | 'asked' | 'stored' | 'refused'
	canceled: boolean
	stored: 0 | 1 | 2
	found: 0 | 1 | 2
	record: 0 | 1 | 2
	model: boolean
	destroyed: boolean
	overlapAt: boolean
	lateAt: boolean
	savedAt: 0 | 1 | 2
	canceledAt: boolean
}

const state: SettingsState = {
	words: 'loading',
	reading: 'asked',
	saving: 'none',
	canceled: false,
	stored: 0,
	found: 0,
	record: 0,
	model: false,
	destroyed: false,
	overlapAt: false,
	lateAt: false,
	savedAt: 0,
	canceledAt: false,
}

export function load(): void {
	if (state.destroyed || state.reading !== 'none') return
	if (state.saving !== 'none') return
	state.overlapAt = state.saving !== 'none'
	state.reading = 'asked'
	state.words = 'loading'
}

export function find(): void {
	if (state.reading !== 'asked') return
	state.reading = 'found'
	state.found = state.stored
}

export function miss(): void {
	if (state.reading === 'asked') state.reading = 'refused'
}

export function compose(): void {
	if (state.reading !== 'found' && state.reading !== 'refused') return
	const found = state.reading === 'found'
	state.reading = 'none'
	if (state.destroyed) return
	state.lateAt = state.destroyed
	if (found) {
		state.record = state.found
		state.words = 'ready'
	} else state.words = 'unavailable'
	state.model = true
}

export function save(): void {
	if (state.destroyed || !state.model || state.saving !== 'none') return
	if (state.words === 'loading' || state.words === 'unavailable') return
	if (state.words === 'conflict') return
	state.overlapAt = state.reading !== 'none'
	state.saving = 'asked'
	state.canceled = false
	state.words = 'saving'
}

export function store(revision: 1 | 2): void {
	if (state.saving !== 'asked') return
	if (state.canceled || state.destroyed) return
	if (state.stored !== revision - 1 || state.record !== state.stored) return
	state.stored = revision
	state.saving = 'stored'
}

export function refuse(): void {
	if (state.saving === 'asked') state.saving = 'refused'
}

export function overwrite(revision: 1 | 2): void {
	if (state.stored === revision - 1) state.stored = revision
}

export function cancel(): void {
	if (!state.destroyed && state.saving !== 'none') state.canceled = true
}

export function settle(revision: 1 | 2): void {
	if (state.saving !== 'stored' && state.saving !== 'refused') return
	const stored = state.saving === 'stored'
	if (stored && state.record !== revision - 1) return
	state.saving = 'none'
	if (state.destroyed) return
	state.lateAt = state.destroyed
	state.savedAt = 0
	if (!stored) {
		state.words = state.canceled ? 'canceled' : 'conflict'
		return
	}
	state.record = revision
	state.words = 'conflict'
	state.canceledAt = state.canceled
	if (state.canceled) return
	state.canceledAt = false
	state.words = 'saved'
	state.savedAt = revision
}

export function destroy(): void {
	state.destroyed = true
}

export function readsApartFromSaves(): boolean {
	return !state.overlapAt
}

export function staysSilentAfterDestroy(): boolean {
	return !state.lateAt
}

export function saysSavedForStored(): boolean {
	return state.words !== 'saved' || (state.savedAt === state.record && state.stored >= state.record)
}

export function neverSaysSavedAfterCancel(): boolean {
	return !state.canceledAt || state.words !== 'saved'
}
