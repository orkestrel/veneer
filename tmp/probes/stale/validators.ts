import type { FixturePicture, FixtureWrite } from './types.js'
import { arrayOf, holds, isFiniteNumber, isRecord } from '@orkestrel/contract'
import { isCapturePath, isCaptureRequest, isCaptureSegment } from '../../units/validators.ts'

/** Checks the private child fixture transport before writing any output.
 * @param value - The decoded fixture request.
 * @returns True if the fixture transport is complete; false otherwise.
 */
export function isFixtureWrite(value: unknown): value is FixtureWrite {
	return holds(
		() =>
			isRecord(value) &&
			(value.request === undefined || isCaptureRequest(value.request)) &&
			arrayOf(isCaptureSegment)(value.variants) &&
			isCapturePath(value.report) &&
			isRecord(value.records) &&
			Object.entries(value.records).every(
				([variant, path]) => isCaptureSegment(variant) && isCapturePath(path),
			) &&
			typeof value.capture === 'boolean' &&
			(value.picture === undefined || isFixturePicture(value.picture)) &&
			(value.population === undefined ||
				value.population === 'changed' ||
				value.population === 'partial' ||
				value.population === 'files') &&
			(value.journal === undefined || value.journal === 'blind' || value.journal === 'foreign') &&
			(value.vue === undefined || typeof value.vue === 'boolean') &&
			(value.duplicate === undefined || typeof value.duplicate === 'boolean') &&
			(value.fault === undefined ||
				(typeof value.fault === 'string' &&
					[
						'missing-record',
						'invalid-record',
						'identity',
						'observations',
						'projection',
						'declarations',
						'duration',
						'stale-record',
						'stale-image',
						'failed-child',
						'own-during',
						'shared-add-during',
						'test-during',
						'outside',
						'path',
						'signal',
						'complete',
						'reference',
						'artifact',
					].includes(value.fault))),
	)
}

/** Checks bounded test pixel dimensions while preserving the original boolean image choices.
 * @param value - The private writer's image data.
 * @returns True for a boolean or a nonempty state map with integer axes from 1 through 2048.
 */
export function isFixturePicture(value: unknown): value is FixturePicture {
	return holds(
		() =>
			typeof value === 'boolean' ||
			(isRecord(value) &&
				Object.keys(value).length > 0 &&
				Object.entries(value).every(
					([state, geometry]) =>
						isCaptureSegment(state) &&
						isRecord(geometry) &&
						isFiniteNumber(geometry.width) &&
						Number.isSafeInteger(geometry.width) &&
						geometry.width >= 1 &&
						geometry.width <= 2048 &&
						isFiniteNumber(geometry.height) &&
						Number.isSafeInteger(geometry.height) &&
						geometry.height >= 1 &&
						geometry.height <= 2048,
				)),
	)
}
