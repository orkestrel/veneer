import type { PopperInput, PopperModifierInput } from './types.js'
import { attempt, isString, isArray, isBoolean, isFunction, parseJSON } from '@orkestrel/contract'
import { isInputRecord, isFloatingPlacement, isRealmElement } from './validators.js'
import { parseSerializable } from './helpers.js'
import { VENEER_INTAKE_MIME } from './constants.js'

/**
 * Decodes Bootstrap attribute scalars and URI-encoded JSON without changing non-string values.
 * @param value - Attribute text or an already decoded value.
 * @returns The decoded value, or the original string when JSON decoding fails.
 * @example
 * parseBootstrapAttribute('true') // true
 */
export function parseBootstrapAttribute(value: unknown): unknown {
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
 * Parses markup text only in HTML's valid floating-point number grammar.
 * @remarks
 * Refuses the forms `Number` and lax parsers accept but HTML's numeric attributes refuse: a leading plus, a trailing dot, hexadecimal, surrounding whitespace, and `Infinity`.
 * @param value - Attribute text, or null for an absent attribute.
 * @returns The parsed finite number, or undefined for an absent or invalid text.
 * @example
 * parseMarkupNumber('2.5e1') // 25
 * parseMarkupNumber('+40') // undefined
 */
export function parseMarkupNumber(value: string | null): number | undefined {
	if (value === null || !/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?$/u.test(value))
		return undefined
	const parsed = Number(value)
	return Number.isFinite(parsed) ? parsed : undefined
}

/**
 * Parses Bootstrap attributes into an input record without the config attribute.
 * @param element - Host carrying Bootstrap attributes.
 * @returns The decoded attribute record.
 * @example
 * parseBootstrapAttributes(document.body)
 */
export function parseBootstrapAttributes(element: HTMLElement): Readonly<Record<string, unknown>> {
	return Object.fromEntries(
		Object.keys(element.dataset)
			.filter((key) => key.startsWith('bs') && !key.startsWith('bsConfig'))
			.map((key) => {
				const stripped = key.slice(2)
				return [
					stripped.charAt(0).toLowerCase() + stripped.slice(1),
					parseBootstrapAttribute(element.dataset[key]),
				]
			}),
	)
}

/**
 * Parses Bootstrap config followed by individual attributes.
 * @param element - Host carrying Bootstrap attributes.
 * @returns The merged untrusted input record.
 * @example
 * parseBootstrapInput(document.body)
 */
export function parseBootstrapInput(element: HTMLElement): Readonly<Record<string, unknown>> {
	const config = parseBootstrapAttribute(element.getAttribute('data-bs-config'))
	return { ...(isInputRecord(config) ? config : {}), ...parseBootstrapAttributes(element) }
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
		Object.entries(parseBootstrapAttributes(element)).filter(
			([name]) => !['allowList', 'sanitize', 'sanitizeFn'].includes(name),
		),
	)
}
/**
 * Copies the Popper configuration the placement mechanism reads.
 * @param value - Untrusted Popper configuration.
 * @returns A copy of the serializable leaves, plus a modifier's `offset` function and `boundary` element, or undefined for a non-record; every other callback is dropped.
 * @example
 * parsePopper({ placement: 'bottom-end' })
 */
export function parsePopper(value: unknown): PopperInput | undefined {
	if (!isInputRecord(value)) return undefined
	const modifiers: PopperModifierInput[] = []
	if (isArray(value.modifiers)) {
		for (const modifier of value.modifiers) {
			if (!isInputRecord(modifier) || !isString(modifier.name)) continue
			const options = parseSerializable(modifier.options)
			const { offset, boundary } = isInputRecord(modifier.options) ? modifier.options : {}
			modifiers.push({
				name: modifier.name,
				...(isBoolean(modifier.enabled) ? { enabled: modifier.enabled } : {}),
				...(isInputRecord(options)
					? {
							options: {
								...options,
								...(isFunction(offset) ? { offset } : {}),
								...(isRealmElement(boundary) ? { boundary } : {}),
							},
						}
					: {}),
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
