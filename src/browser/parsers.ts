/**
 * Decodes Bootstrap attribute scalars and URI-encoded JSON without changing non-string values.
 * @param value - Attribute text or an already decoded value.
 * @returns The decoded value, or the original string when JSON decoding fails.
 * @example
 * parseDatum('true') // true
 */
export function parseDatum(value: unknown): unknown {
	if (typeof value !== 'string') return value
	if (value === 'true') return true
	if (value === 'false') return false
	if (value === Number(value).toString()) return Number(value)
	if (value === '' || value === 'null') return null
	try {
		return JSON.parse(decodeURIComponent(value))
	} catch {
		return value
	}
}
