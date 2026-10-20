import type { PopperInput, PopperModifierInput } from './types.js'
import { attempt, isString, isArray, isBoolean, parseJSON } from '@orkestrel/contract'
import { isBrowserRecord, isFloatingPlacement } from './validators.js'
import { valueToSerializable } from './helpers.js'
import { VENEER_INTAKE_MIME } from './constants.js'

/**
 * Decodes Bootstrap attribute scalars and URI-encoded JSON without changing non-string values.
 * @param value - Attribute text or an already decoded value.
 * @returns The decoded value, or the original string when JSON decoding fails.
 * @example
 * parseDatum('true') // true
 */
export function parseDatum(value: unknown): unknown {
	if (!isString(value)) return value
	if (value === 'true') return true
	if (value === 'false') return false
	if (value === Number(value).toString()) return Number(value)
	if (value === '' || value === 'null') return null
	const decoded = attempt(() => decodeURIComponent(value))
	if (!decoded.success) return value
	const parsed = parseJSON(decoded.value)
	return parsed === undefined ? value : parsed
}

/**
 * Parses Bootstrap attributes into an input record without the config attribute.
 * @param element - Host carrying Bootstrap attributes.
 * @returns The decoded attribute record.
 * @example
 * parseAttributes(document.body)
 */
export function parseAttributes(element: HTMLElement): Readonly<Record<string, unknown>> {
	return Object.fromEntries(
		Object.keys(element.dataset)
			.filter((key) => key.startsWith('bs') && !key.startsWith('bsConfig'))
			.map((key) => {
				const stripped = key.slice(2)
				return [
					stripped.charAt(0).toLowerCase() + stripped.slice(1),
					parseDatum(element.dataset[key]),
				]
			}),
	)
}

/**
 * Parses Bootstrap config followed by individual attributes.
 * @param element - Host carrying Bootstrap attributes.
 * @returns The merged untrusted input record.
 * @example
 * parseInput(document.body)
 */
export function parseInput(element: HTMLElement): Readonly<Record<string, unknown>> {
	const config = parseDatum(element.getAttribute('data-bs-config'))
	return { ...(isBrowserRecord(config) ? config : {}), ...parseAttributes(element) }
}

/**
 * Parses tip attributes while excluding config and sanitizer overrides.
 * @param element - Tip trigger carrying Bootstrap attributes.
 * @returns The permitted untrusted tip input record.
 * @example
 * parseTipInput(document.body)
 */
export function parseTipInput(element: HTMLElement): Readonly<Record<string, unknown>> {
	return Object.fromEntries(
		Object.entries(parseAttributes(element)).filter(
			([name]) => !['allowList', 'sanitize', 'sanitizeFn'].includes(name),
		),
	)
}
/**
 * Copies serializable Popper configuration while dropping callback leaves.
 * @param value - Untrusted Popper configuration.
 * @returns A callback-free configuration, or undefined for a non-record.
 * @example
 * parsePopper({ placement: 'bottom-end' })
 */
export function parsePopper(value: unknown): PopperInput | undefined {
	if (!isBrowserRecord(value)) return undefined
	const modifiers: PopperModifierInput[] = []
	if (isArray(value.modifiers)) {
		for (const modifier of value.modifiers) {
			if (!isBrowserRecord(modifier) || !isString(modifier.name)) continue
			const options = valueToSerializable(modifier.options)
			modifiers.push({
				name: modifier.name,
				...(isBoolean(modifier.enabled) ? { enabled: modifier.enabled } : {}),
				...(isBrowserRecord(options) ? { options } : {}),
			})
		}
	}
	return {
		...(isFloatingPlacement(value.placement) ? { placement: value.placement } : {}),
		...(value.strategy === 'absolute' || value.strategy === 'fixed'
			? { strategy: value.strategy }
			: {}),
		...(isArray(value.modifiers) ? { modifiers } : {}),
	}
}
/**
 * Parses native accept tokens while refusing malformed nonempty restrictions.
 * @param value - Native file input accept attribute.
 * @returns Lowercase restrictions, an empty unrestricted list, or undefined on malformed input.
 * @example
 * parseIntakeAccept('.PDF, image/*') // ['.pdf', 'image/*']
 */
export function parseIntakeAccept(value: string): readonly string[] | undefined {
	const tokens = value
		.split(',')
		.map((token) => token.trim().toLowerCase())
		.filter(Boolean)
	if (value.trim() !== '' && tokens.length === 0) return undefined
	for (const token of tokens) {
		if (/^\.[^\s,;/\\*]+$/u.test(token)) continue
		if (/^(?:image|audio|video)\/\*$/u.test(token)) continue
		if (VENEER_INTAKE_MIME.test(token)) continue
		return undefined
	}
	return Object.freeze(tokens)
}
