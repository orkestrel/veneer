import type { CaptureCheckFrame, CaptureCheckHandler } from '@orkestrel/capture/server'
import { isCaptureBox } from '@orkestrel/capture'
import { isRecord, parseJSON } from '@orkestrel/contract'

/** Reads the page screen's accessibility and focus-order observation.
 * @example readPageCapture(frame) // [] when the selected page observation is present
 */
export function readPageCapture({ entry, artifact }: CaptureCheckFrame): readonly string[] {
	if (artifact === undefined || entry.scope !== 'pages' || entry.state !== `${entry.part}-screen`)
		return []
	const words = entry.part.replaceAll('-', ' ')
	const title = words.charAt(0).toUpperCase() + words.slice(1)
	return artifact.text.includes(`observe ${title} page accessibility and focus order:`)
		? []
		: [`Missing selected page artifact: ${title}@${artifact.run.variant}`]
}

/** Compares the Article copy buttons' resting RGB samples at their recorded boxes.
 * @example readArticleCapture(frame) // [] when the clicked and untouched fills match
 */
export function readArticleCapture({
	entry,
	picture,
	artifact,
}: CaptureCheckFrame): readonly string[] {
	if (entry.state !== 'article-copied' || picture === undefined || artifact === undefined) return []
	const line = artifact.text
		.split(/\r\n|\n/u)
		.find((text) => text.startsWith('measure Article copy buttons:'))
	if (line === undefined) return [`Missing Article resting-fill reading: ${entry.variant}`]
	const value = parseJSON(line.slice(line.indexOf('{')))
	if (!isRecord(value) || !isCaptureBox(value.clicked) || !isCaptureBox(value.untouched))
		return [`Invalid Article resting-fill reading: ${entry.variant}`]
	const pixels = [value.clicked, value.untouched].map((box) => {
		const x = Math.round(box.x + 6)
		const y = Math.round(box.y + box.height / 2)
		if (x < 0 || y < 0 || x >= picture.width || y >= picture.height) return undefined
		const offset = (y * picture.width + x) * 3
		return [...picture.pixels.subarray(offset, offset + 3)].join(',')
	})
	return pixels[0] !== undefined && pixels[0] === pixels[1]
		? []
		: [`Article resting fills differ: ${entry.variant}: ${pixels.join(' / ')}`]
}

/** Lists the product checks loaded by capture preflight and sheets through --checks.
 * @example CAPTURE_CHECKS.flatMap((check) => check(frame)) // the frame's product findings
 */
export const CAPTURE_CHECKS: readonly CaptureCheckHandler[] = Object.freeze([
	readPageCapture,
	readArticleCapture,
])
