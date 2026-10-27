import type { CapturePicture, CaptureSheetOptions } from './types.js'
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeSlashes } from '../../node_modules/@orkestrel/scaffold/dist/agents/skills/orkestrel-dispatch/scripts/helpers.js'
import {
	composeCapturePictures,
	encodeCapturePicture,
	parseCaptureReader,
	resolveCaptureOwner,
	shrinkCapturePicture,
} from './helpers.ts'
import { Preflight } from './preflight.ts'
import { isCapturePath } from './validators.ts'

/** Composes exactly the authenticated sparse state/output pairs for iteration review.
 * @remarks Sheets remain preflight artifacts, never assembled-portfolio acceptance under V4.
 */
export class ContactSheets {
	readonly #options: CaptureSheetOptions

	/** Binds a read selection and a new output directory.
	 * @param options - The explicit host, selection and sheet destination.
	 */
	constructor(options: CaptureSheetOptions) {
		this.#options = options
	}

	/** Reads selected physical images, writes complete indexed sheets and retains all refusals.
	 * @returns Zero for current selected images without preflight defects, otherwise one.
	 */
	async run(): Promise<number> {
		const result = await new Preflight(this.#options.reader).check()
		const output = resolve(this.#options.output)
		const local = normalizeSlashes(relative(this.#options.reader.root, output))
		const parent = normalizeSlashes(
			relative(realpathSync(this.#options.reader.root), realpathSync(dirname(output))),
		)
		if (
			!isCapturePath(local) ||
			(parent !== '' && !isCapturePath(parent)) ||
			result.selection.entries.some((entry) =>
				local.startsWith(dirname(entry.file).replaceAll('\\', '/') + '/'),
			) ||
			existsSync(output)
		)
			throw new Error(
				'Contact sheets require a new contained directory outside selected capture directories with an existing parent',
			)
		const identities = [
			...new Set(
				result.selection.entries.map((entry) =>
					JSON.stringify([entry.portfolio, resolveCaptureOwner(entry), entry.state]),
				),
			),
		]
		const groups = identities.map((identity) => {
			const entries = result.selection.entries.filter(
				(entry) =>
					JSON.stringify([entry.portfolio, resolveCaptureOwner(entry), entry.state]) === identity,
			)
			const cells = entries.map((entry) => {
				const image = result.images.find((reading) => reading.entry.file === entry.file)
				const factor = image === undefined ? 1 : Math.max(1, Math.ceil(image.picture.width / 320))
				const picture: CapturePicture =
					image === undefined
						? {
								width: 160,
								height: 20,
								pixels: Uint8Array.from({ length: 160 * 20 * 3 }, (_, index) =>
									index % 3 === 0 ? 220 : 20,
								),
							}
						: shrinkCapturePicture(image.picture, factor, 400)
				return {
					entry,
					picture,
					source:
						image === undefined
							? undefined
							: { width: image.picture.width, height: image.picture.height, bytes: image.size },
					factor,
					clipped: image !== undefined && Math.floor(image.picture.height / factor) > 400,
					freshness: result.freshness.entries.find((reading) => reading.file === entry.file),
				}
			})
			return {
				identity,
				cells,
				picture: composeCapturePictures(
					cells.map((cell) => cell.picture),
					false,
				),
			}
		})
		const rows = groups
			.filter((_, index) => index % 2 === 0)
			.map((_, index) => {
				const pair = groups.slice(index * 2, index * 2 + 2)
				return {
					groups: pair,
					picture: composeCapturePictures(
						pair.map((entry) => entry.picture),
						false,
						12,
					),
				}
			})
		const sheets = rows
			.filter((_, index) => index % 4 === 0)
			.map((_, index) => {
				const page = rows.slice(index * 4, index * 4 + 4)
				return {
					file: 'sheet-' + String(index + 1).padStart(3, '0') + '.png',
					rows: page,
					picture: composeCapturePictures(
						page.map((row) => row.picture),
						true,
						12,
					),
				}
			})
		mkdirSync(output)
		for (const sheet of sheets)
			writeFileSync(resolve(output, sheet.file), encodeCapturePicture(sheet.picture))
		const index = {
			selection: result.selection,
			freshness: result.freshness,
			framing: result.framing,
			issues: result.issues,
			acceptance: false,
			sheets: sheets.map((sheet) => ({
				file: sheet.file,
				width: sheet.picture.width,
				height: sheet.picture.height,
				rows: sheet.rows.map((row) =>
					row.groups.map((group) => ({
						identity: group.identity,
						cells: group.cells.map(({ picture, ...cell }) => ({
							...cell,
							displayed: { width: picture.width, height: picture.height },
						})),
					})),
				),
			})),
		}
		writeFileSync(resolve(output, 'index.json'), JSON.stringify(index, undefined, 2) + '\n')
		const markdown = [
			'# Contact sheets',
			'',
			'Iteration evidence only. V4 assembled-portfolio acceptance remains withheld.',
			'',
			'## Framing observations',
			'',
			...(result.framing.length === 0
				? ['No mixed geometry reported for this selection.']
				: result.framing.map((observation) => '- ' + observation)),
			'',
			...sheets.flatMap((sheet) => [
				'## ' + sheet.file,
				'',
				'![' + sheet.file + '](' + sheet.file + ')',
				'',
				...sheet.rows.flatMap((row) =>
					row.groups.flatMap((group) =>
						group.cells.map(
							(cell) =>
								'- ' +
								cell.entry.portfolio +
								' / ' +
								resolveCaptureOwner(cell.entry) +
								' / ' +
								cell.entry.state +
								' / ' +
								cell.entry.variant +
								': [' +
								cell.entry.file +
								'](' +
								normalizeSlashes(
									relative(output, resolve(this.#options.reader.root, cell.entry.file)),
								) +
								'); producer ' +
								cell.entry.project +
								'; ' +
								(cell.freshness?.status ?? 'missing') +
								'; source ' +
								(cell.source === undefined
									? 'unreadable'
									: String(cell.source.width) + ' x ' + String(cell.source.height)) +
								'; displayed ' +
								String(cell.picture.width) +
								' x ' +
								String(cell.picture.height) +
								(cell.clipped ? '; clipped' : ''),
						),
					),
				),
				'',
			]),
		]
		writeFileSync(resolve(output, 'index.md'), markdown.join('\n') + '\n')
		process.stdout.write('SHEETS ' + JSON.stringify(index) + '\n')
		return result.issues.length > 0 ||
			result.freshness.entries.some((entry) => entry.status !== 'current')
			? 1
			: 0
	}
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		const command = parseCaptureReader(process.argv.slice(2), process.cwd())
		if (command.output === undefined)
			throw new Error('Contact sheets require --output <new-directory>')
		process.exitCode = await new ContactSheets({
			reader: command.reader,
			output: command.output,
		}).run()
	} catch (error) {
		process.stderr.write(String(error instanceof Error ? error.message : error) + '\n')
		process.exitCode = 64
	}
}
