import type { PreferenceRecord } from './types.js'
import { isInteger, isRecord } from '@orkestrel/contract'
import { evaluateForm, matchesAnswer, parseValues } from '@orkestrel/form'
import { PREFERENCES_ID, PREFERENCES_SCHEMA } from './constants.js'

/** Parses untrusted storage only when its complete versioned snapshot is valid. */
export function parsePreferenceRecord(input: unknown): PreferenceRecord | undefined {
	if (
		!isRecord(input) ||
		input.id !== PREFERENCES_ID ||
		input.version !== 1 ||
		!isInteger(input.revision) ||
		input.revision < 1 ||
		input.revision >= Number.MAX_SAFE_INTEGER
	)
		return undefined
	const values = parseValues(PREFERENCES_SCHEMA, input.values)
	if (values === undefined) return undefined
	const answers = Object.freeze(
		Object.fromEntries(Object.entries(values).filter(([, value]) => matchesAnswer(value))),
	)
	if (evaluateForm(PREFERENCES_SCHEMA, answers).length > 0) return undefined
	return Object.freeze({
		id: PREFERENCES_ID,
		version: 1,
		revision: input.revision,
		values: answers,
	})
}
