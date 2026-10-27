import type { CaptureManifest } from '../../tests/types.js'
import type { FixtureFault, FixtureReadRefusal } from './stale/types.js'
import {
	existsSync,
	linkSync,
	readFileSync,
	renameSync,
	rmSync,
	symlinkSync,
	utimesSync,
} from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createScratch } from '@orkestrel/test/server'
import { requireCaptureParity } from '../../tests/setup.ts'
import { CaptureIntegrity } from '../units/Integrity.ts'
import {
	buildCaptureRegistry,
	computeCaptureHash,
	computeRegistryDigest,
	decodeCapturePicture,
} from '../units/helpers.ts'
import { Preflight } from '../units/preflight.ts'
import {
	isCaptureManifest,
	isCaptureLookupJournal,
	isCapturePath,
	isCaptureRegistry,
	isCaptureRun,
} from '../units/validators.ts'
import { IntegrityFixture } from './stale/Fixture.ts'
import {
	BOARD,
	COLLECTION_MEMBERS,
	COLLECTION_POPULATIONS,
	FILES,
	INVALID_PICTURE_WIDTHS,
	MAIL,
	MIXED_PICTURES,
	PNG,
	READER_COMMANDS,
	READER_PRODUCT_INPUTS,
	READ_REFUSALS,
	VARIANTS,
	readFixtureManifest,
} from './stale/setup.ts'

describe('capture integrity real filesystem and producer protocol', () => {
	it('commits current images with exact provenance and measured selected populations from an unmanifested workspace', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed()
			expect(readFixtureManifest(fixture.root)).toBeUndefined()
			fixture.write('dirty note.txt', 'present before execution\n')
			const result = await fixture.capture()
			const check = await fixture.engine.check({
				selector: 'all',
				variants: ['light-390', 'light-320'],
			})
			expect(
				check.entries.map((entry) => [entry.state, entry.variant, entry.status]).toSorted(),
			).toEqual(
				[
					['mail-screen', 'light-390', 'current'],
					['mail-reader', 'light-390', 'current'],
					['mail-quotes', 'light-390', 'current'],
					['board-screen', 'light-390', 'current'],
					['files-reading', 'light-320', 'current'],
				].toSorted(),
			)
			expect(result.entries.every((entry) => entry.dirty.includes('dirty note.txt'))).toBe(true)
			expect(result.entries.every((entry) => /^[a-f0-9]{40}$/u.test(entry.commit))).toBe(true)
			expect(result.entries[0]?.own).toEqual({
				'src/mail/view.ts': fixture.hashes()['src/mail/view.ts'],
			})
			expect(result.entries[0]?.shared.files).toEqual({
				'src/shared/theme.ts': fixture.hashes()['src/shared/theme.ts'],
			})
			expect(result.entries[0]?.tests).toEqual({
				'behavior/journeys.ts': fixture.hashes()['behavior/journeys.ts'],
				'fixture with spaces.config.ts': fixture.hashes()['fixture with spaces.config.ts'],
			})
			expect(result.duration).toBeGreaterThanOrEqual(0)
			expect(check.duration).toBeGreaterThanOrEqual(0)
			expect(check.warnings).toEqual([])
			process.stdout.write(
				`INTEGRITY-PROOF ${JSON.stringify({
					stamps: result.entries.length,
					stampDuration: result.duration,
					checked: check.entries.length,
					checkDuration: check.duration,
					platform: process.platform,
				})}\n`,
			)
		} finally {
			fixture.destroy()
		}
	})

	it.each([
		{ change: 'missing', status: 'missing' },
		{ change: 'unstamped', status: 'unstamped' },
		{ change: 'own-bytes', status: 'stale-own' },
		{ change: 'own-add', status: 'stale-own' },
		{ change: 'own-remove', status: 'stale-own' },
		{ change: 'shared-bytes', status: 'stale-shared' },
		{ change: 'shared-add', status: 'stale-shared' },
		{ change: 'shared-remove', status: 'stale-shared' },
		{ change: 'image-bytes', status: 'unstamped' },
		{ change: 'image-time', status: 'unstamped' },
		{ change: 'obsolete-owner', status: 'orphan' },
	])('classifies $change beside a current control', async ({ change, status }) => {
		const fixture = await IntegrityFixture.current()
		try {
			const before = await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
			expect(before.entries.every((entry) => entry.status === 'current')).toBe(true)
			const path = 'tmp/captures/states/pages/mail-screen--light-390.png'
			if (change === 'missing') rmSync(resolve(fixture.root, path))
			if (change === 'image-bytes')
				fixture.write(path, Buffer.concat([PNG, Buffer.from('changed')]))
			if (change === 'image-time')
				utimesSync(resolve(fixture.root, path), new Date(), new Date(Date.now() + 2000))
			if (change === 'own-bytes') fixture.write('src/mail/view.ts', '// own drift\n')
			if (change === 'own-add') fixture.write('src/mail/new.ts', '// own added\n')
			if (change === 'own-remove') rmSync(resolve(fixture.root, 'src/mail/view.ts'))
			if (change === 'shared-bytes') fixture.write('src/shared/theme.ts', '// shared drift\n')
			if (change === 'shared-add') fixture.write('src/shared/new.ts', '// shared added\n')
			if (change === 'shared-remove') rmSync(resolve(fixture.root, 'src/shared/theme.ts'))
			if (change === 'unstamped' || change === 'obsolete-owner') {
				const manifest: unknown = JSON.parse(
					fixture.read(fixture.options.manifest).toString('utf8'),
				)
				if (!isCaptureManifest(manifest)) throw new Error('Missing baseline manifest')
				const next: CaptureManifest = {
					...manifest,
					entries: Object.fromEntries(
						Object.entries(manifest.entries).flatMap(([key, entry]) =>
							key !== 'pages/mail-screen--light-390.png'
								? [[key, entry]]
								: change === 'unstamped'
									? []
									: [[key, { ...entry, part: 'obsolete' }]],
						),
					),
				}
				fixture.write(fixture.options.manifest, JSON.stringify(next))
			}
			const after = await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
			expect(after.entries.find((entry) => entry.state === 'mail-screen')?.status).toBe(status)
			expect(
				after.entries.find((entry) => entry.state === 'mail-screen')?.reasons.length,
			).toBeGreaterThan(0)
			const control = await fixture.engine.check({
				selector: 'examples:board',
				variants: ['light-390'],
			})
			expect(control.entries.map((entry) => entry.status)).toEqual([
				change.startsWith('shared-') ? 'stale-shared' : 'current',
			])
		} finally {
			fixture.destroy()
		}
	})

	it('retains all mismatch reasons and applies duplicate before orphan, missing, unstamped and stale sources', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			expect(
				(
					await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
				).entries.every((entry) => entry.status === 'current'),
			).toBe(true)
			fixture.seed({ duplicate: true })
			rmSync(resolve(fixture.root, 'tmp/captures/states/pages/mail-screen--light-390.png'))
			fixture.write('src/mail/view.ts', '// changed own\n')
			fixture.write('src/shared/theme.ts', '// changed shared\n')
			const result = await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
			const entries = result.entries.filter((entry) => entry.state === 'mail-screen')
			expect(entries).toHaveLength(2)
			expect(entries.every((entry) => entry.status === 'duplicate')).toBe(true)
			expect(entries[0]?.reasons).toEqual(
				expect.arrayContaining([
					'Repeated registry identity',
					'Required image is absent',
					'Shared source patterns, membership, or hashes changed',
					'Own source patterns, membership, or hashes changed',
				]),
			)
			// Untouched siblings keep their own class, so a repeat marks only its own identity.
			expect(result.entries.find((entry) => entry.state === 'mail-reader')?.status).toBe(
				'stale-shared',
			)
			expect(
				(
					await fixture.engine.check({ selector: 'examples:board', variants: ['light-390'] })
				).entries.map((entry) => entry.status),
			).toEqual(['stale-shared'])
		} finally {
			fixture.destroy()
		}
	})

	it('reports renamed, flat legacy and unknown PNGs as orphans without moving or deleting them', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			expect(
				(await fixture.engine.check({ selector: 'all', variants: ['light-390'] })).entries.every(
					(entry) => entry.status === 'current',
				),
			).toBe(true)
			const original = 'tmp/captures/states/pages/mail-screen--light-390.png'
			const renamed = 'tmp/captures/states/mail-screen--light-390.png'
			renameSync(resolve(fixture.root, original), resolve(fixture.root, renamed))
			fixture.write('tmp/captures/states/vue-home--light-390.png', PNG)
			fixture.write('tmp/captures/states/unknown--light-390.png', PNG)
			const result = await fixture.engine.check({ selector: 'all', variants: ['light-390'] })
			expect(
				result.entries
					.filter((entry) => entry.status === 'orphan')
					.map((entry) => entry.file)
					.toSorted(),
			).toEqual(
				[
					renamed,
					'tmp/captures/states/unknown--light-390.png',
					'tmp/captures/states/vue-home--light-390.png',
				].toSorted(),
			)
			expect(result.entries.find((entry) => entry.file === original)?.status).toBe('missing')
			expect(result.entries.find((entry) => entry.state === 'board-screen')?.status).toBe('current')
			const scoped = await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
			expect(
				scoped.entries.filter((entry) => entry.status === 'orphan').map((entry) => entry.file),
			).toEqual([renamed])
			expect(fixture.read(renamed)).toEqual(PNG)
		} finally {
			fixture.destroy()
		}
	})

	it('detects actual hard-link aliases as duplicate physical images', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			expect(
				(
					await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
				).entries.every((entry) => entry.status === 'current'),
			).toBe(true)
			const stage = fixture.stage()
			linkSync(
				resolve(fixture.root, 'tmp/captures/states/pages/mail-screen--light-390.png'),
				resolve(fixture.root, 'tmp/captures/states/mail-screen--light-390.png'),
			)
			const result = await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
			expect(
				result.entries.find(
					(entry) => entry.file === 'tmp/captures/states/pages/mail-screen--light-390.png',
				)?.status,
			).toBe('duplicate')
			expect(result.entries.find((entry) => entry.state === 'mail-reader')?.status).toBe('current')
			expect(
				(
					await fixture.engine.check({ selector: 'examples:board', variants: ['light-390'] })
				).entries.map((entry) => entry.status),
			).toEqual(['current'])
			const manifest = fixture.read('tmp/captures/states/manifest.json')
			await expect(fixture.engine.stamp(stage)).rejects.toThrow('Duplicate physical capture output')
			expect(fixture.read('tmp/captures/states/manifest.json')).toEqual(manifest)
			rmSync(resolve(fixture.root, 'tmp/captures/states/mail-screen--light-390.png'))
			await fixture.capture()
			expect(
				(
					await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
				).entries.every((entry) => entry.status === 'current'),
			).toBe(true)
		} finally {
			fixture.destroy()
		}
	})

	it('warns on behavioral bytes and membership, keeps pixels current, and invalidates state lookup', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			expect(
				(
					await fixture.engine.lookup({
						selector: 'pages:mail',
						state: 'mail-screen',
						variants: ['light-390'],
					})
				).case,
			).toBe(MAIL)
			fixture.write('behavior/journeys.ts', '// body changed\n')
			fixture.write('behavior/new.ts', '// added dependency\n')
			const result = await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
			expect(result.entries.every((entry) => entry.status === 'current')).toBe(true)
			expect(result.warnings).toEqual(
				expect.arrayContaining([
					expect.objectContaining({
						files: ['behavior/journeys.ts', 'behavior/new.ts'],
						cases: [MAIL],
					}),
				]),
			)
			await expect(
				fixture.engine.lookup({
					selector: 'pages:mail',
					state: 'mail-screen',
					variants: ['light-390'],
				}),
			).rejects.toThrow(
				'Refresh explicitly with: node tmp/units/journey.ts pages:mail --variant light-390',
			)
			const registry = fixture.read(fixture.options.registry)
			const manifest = readFixtureManifest(fixture.root)
			await fixture.capture({ command: 'journey', selector: 'pages:mail' })
			expect(readFixtureManifest(fixture.root)).toBe(manifest)
			expect(fixture.read(fixture.options.registry)).toEqual(registry)
			expect(
				(
					await fixture.engine.lookup({
						selector: 'pages:mail',
						state: 'mail-screen',
						variants: ['light-390'],
					})
				).case,
			).toBe(MAIL)
		} finally {
			fixture.destroy()
		}
	})

	it('projects a singleton after explicit lookup and leaves sibling image stamps and full observations intact', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const before: unknown = JSON.parse(readFixtureManifest(fixture.root) ?? '')
			if (!isCaptureManifest(before)) throw new Error('Missing baseline manifest')
			const result = await fixture.capture({
				selector: 'pages:mail',
				state: 'mail-screen',
				case: MAIL,
			})
			expect(result.entries.map((entry) => entry.state)).toEqual(['mail-screen'])
			const after: unknown = JSON.parse(readFixtureManifest(fixture.root) ?? '')
			if (!isCaptureManifest(after)) throw new Error('Missing singleton manifest')
			expect(after.entries['pages/mail-reader--light-390.png']).toEqual(
				before.entries['pages/mail-reader--light-390.png'],
			)
			expect(after.entries['examples/board-screen--light-390.png']).toEqual(
				before.entries['examples/board-screen--light-390.png'],
			)
			const run: unknown = JSON.parse(
				fixture.read(result.projects[0]?.record.file ?? '').toString('utf8'),
			)
			if (!isCaptureRun(run)) throw new Error('Missing singleton record')
			expect(run.observed).toEqual(['mail-screen', 'mail-reader'])
			expect(run.declarations.map((entry) => entry.case)).toContain(BOARD)
			expect(run.complete).toBe(false)
		} finally {
			fixture.destroy()
		}
	})

	it('requires state selector, case and producing variant agreement without executing a repair', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const before = readFixtureManifest(fixture.root)
			await expect(
				fixture.engine.lookup({
					selector: 'examples:board',
					state: 'mail-screen',
					variants: ['light-390'],
				}),
			).rejects.toThrow('outside selector/case')
			await expect(
				fixture.engine.lookup({
					selector: 'pages:mail',
					case: BOARD,
					state: 'mail-screen',
					variants: ['light-390'],
				}),
			).rejects.toThrow('outside selector/case')
			await expect(
				fixture.engine.lookup({
					selector: 'pages:mail',
					state: 'mail-screen',
					variants: ['dark-390'],
				}),
			).rejects.toThrow('Missing or stale state lookup')
			await expect(
				fixture.engine.lookup({
					selector: 'pages:mail',
					state: 'mail-screen',
					variants: ['light-320'],
				}),
			).rejects.toThrow('Empty selection or state outside selector/case')
			expect(readFixtureManifest(fixture.root)).toBe(before)
			const resolved = await fixture.engine.lookup({
				selector: 'examples:files',
				state: 'files-reading',
				variants: ['light-390'],
			})
			expect(resolved.entries).toMatchObject([
				{
					variant: 'light-320',
					project: 'journey:light-390',
					portfolio: 'files-focused',
					case: FILES,
				},
			])
			await expect(
				fixture.engine.check({ selector: 'unknown', variants: ['light-390'] }),
			).rejects.toThrow('Empty or unknown selector')
		} finally {
			fixture.destroy()
		}
	})

	it('keeps a separate raw Vue registry and reports its valid PNG as unstamped', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const browser = fixture.read(fixture.options.registry)
			fixture.seed({ vue: true, variants: ['light-390'] })
			const vue = new CaptureIntegrity({
				...fixture.options,
				directory: 'tmp/captures/vue',
				registry: 'tmp/captures/vue/registry.json',
				manifest: 'tmp/captures/vue/manifest.json',
				lookups: 'tmp/captures/vue/lookups.json',
				portfolios: [{ portfolio: 'vue', directory: 'tmp/captures/vue', scoped: false }],
			})
			const result = await vue.check({ selector: 'vue', variants: ['light-390'] })
			expect(result.entries).toMatchObject([
				{
					state: 'vue-home',
					status: 'unstamped',
					file: 'tmp/captures/vue/vue-home--light-390.png',
				},
			])
			await expect(
				fixture.engine.check({ selector: 'vue', variants: ['light-390'] }),
			).rejects.toThrow('Empty or unknown selector')
			expect(fixture.read(fixture.options.registry)).toEqual(browser)
			expect(
				(
					await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
				).entries.every((entry) => entry.status === 'current'),
			).toBe(true)
		} finally {
			fixture.destroy()
		}
	})
})

describe('atomic stage refusals', () => {
	const faults: readonly FixtureFault[] = [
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
	]
	const messages: Readonly<Record<FixtureFault, string>> = {
		'missing-record': 'Missing or stale execution output: tmp/captures/states/runs/',
		'invalid-record': 'Invalid JSON document: tmp/captures/states/runs/',
		identity: 'Run identity differs from its request',
		observations: 'Run observations differ from full passed declarations',
		projection: 'Emitted entries differ from exact requested projection',
		declarations: 'Run declarations differ from full reporter declarations',
		duration: `Emitted duration differs from its producing case: ${MAIL}`,
		'stale-record': 'Missing or stale execution output: tmp/captures/states/runs/',
		'stale-image':
			'Missing or stale execution output: tmp/captures/states/pages/mail-screen--light-390.png',
		'failed-child': 'Capture stage child did not exit successfully',
		'own-during':
			'Attributed inputs or membership changed during execution: tmp/captures/states/pages/mail-screen--light-390.png',
		'shared-add-during':
			'Attribution outside the predeclared host population: tmp/captures/states/pages/mail-screen--light-390.png',
		'test-during':
			'Attributed inputs or membership changed during execution: tmp/captures/states/pages/mail-screen--light-390.png',
		outside: 'Collected registry declarations changed; run the explicit complete-registry refresh',
		path: 'Invalid or mismatched closing record: tmp/captures/states/runs/',
		signal: 'Capture stage child did not exit successfully',
		complete: 'Run completeness differs from eligible results',
		reference: 'Reference completeness differs from declaring section results',
		artifact: 'Journey artifact differs from its record: tmp/journey/runs/',
	}
	it.each(faults)(
		'preserves exact prior manifest bytes for %s after a passing stage control',
		async (fault) => {
			const fixture = await IntegrityFixture.current()
			try {
				expect(
					(
						await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
					).entries.every((entry) => entry.status === 'current'),
				).toBe(true)
				const before = readFixtureManifest(fixture.root)
				await expect(fixture.capture({ fault })).rejects.toThrow(messages[fault])
				expect(readFixtureManifest(fixture.root)).toBe(before)
			} finally {
				fixture.destroy()
			}
		},
	)

	it('validates every rest sibling before committing and retains the successful narrow stage', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const before = readFixtureManifest(fixture.root)
			await expect(
				fixture.capture({ variants: ['dark-390', 'light-1280'], fault: 'missing-record' }),
			).rejects.toThrow('Missing or stale execution output')
			expect(readFixtureManifest(fixture.root)).toBe(before)
			expect(
				(
					await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
				).entries.every((entry) => entry.status === 'current'),
			).toBe(true)
			expect(
				(
					await fixture.engine.check({ selector: 'pages:mail', variants: ['dark-390'] })
				).entries.every((entry) => entry.status === 'unstamped'),
			).toBe(true)
			await fixture.capture({ variants: ['dark-390', 'light-1280'] })
			expect(
				(
					await fixture.engine.check({
						selector: 'pages:mail',
						variants: ['dark-390', 'light-1280'],
					})
				).entries.every((entry) => entry.status === 'current'),
			).toBe(true)
		} finally {
			fixture.destroy()
		}
	})

	it('checks the abort signal after a real successful child and preserves prior manifest bytes', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const controller = new AbortController()
			const stage = fixture.stage({ signal: controller.signal })
			const before = readFixtureManifest(fixture.root)
			await expect(
				fixture.engine.stamp({
					...stage,
					execute: async () => {
						const outcome = await stage.execute()
						controller.abort(new Error('Fixture interruption before publication'))
						return outcome
					},
				}),
			).rejects.toThrow('Fixture interruption before publication')
			expect(readFixtureManifest(fixture.root)).toBe(before)
		} finally {
			fixture.destroy()
		}
	})

	it('requires the empty closing record for an inapplicable selected project and publishes no empty transaction', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const before = readFixtureManifest(fixture.root)
			const result = await fixture.capture({ selector: 'examples:files', variants: ['dark-390'] })
			expect(result.entries).toEqual([])
			expect(result.projects).toMatchObject([{ variant: 'dark-390', passed: [] }])
			expect(readFixtureManifest(fixture.root)).toBe(before)
			await expect(
				fixture.capture({
					selector: 'examples:files',
					variants: ['dark-390'],
					fault: 'missing-record',
				}),
			).rejects.toThrow('Missing or stale execution output')
			expect(readFixtureManifest(fixture.root)).toBe(before)
		} finally {
			fixture.destroy()
		}
	})

	it('attests full desktop collection from current phone inputs and refuses an unattested variant after input drift', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed({ variants: ['light-390', 'dark-390'] })
			const registry = fixture.read(fixture.options.registry)
			const result = await fixture.capture({ selector: 'examples:files', variants: ['dark-1280'] })
			expect(result.entries).toMatchObject([
				{ file: 'tmp/captures/files-focused/files-reading--dark-320.png', variant: 'dark-320' },
			])
			expect(
				(
					await fixture.engine.lookup({
						selector: 'examples:files',
						state: 'files-reading',
						variants: ['dark-1280'],
					})
				).case,
			).toBe(FILES)
			expect(fixture.read(fixture.options.registry)).toEqual(registry)
			const before = readFixtureManifest(fixture.root)
			fixture.write('behavior/journeys.ts', '// changed before first desktop collection\n')
			await expect(
				fixture.capture({ command: 'journey', selector: 'pages:mail', variants: ['light-1280'] }),
			).rejects.toThrow('Unattested producing variant')
			expect(readFixtureManifest(fixture.root)).toBe(before)
		} finally {
			fixture.destroy()
		}
	})

	it('refuses attribution outside the predeclared input population even when the registry and record agree', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const registry: unknown = JSON.parse(fixture.read(fixture.options.registry).toString('utf8'))
			if (!isCaptureRegistry(registry)) throw new Error('Missing complete registry')
			const entries = registry.entries.map((entry) => ({
				...entry,
				sources: { ...entry.sources, own: ['outside.ts'] },
			}))
			const receipts = registry.receipts.map((receipt) => ({
				...receipt,
				registry: receipt.registry.map((entry) => ({
					...entry,
					sources: { ...entry.sources, own: ['outside.ts'] },
				})),
			}))
			const next = { ...registry, entries, receipts }
			fixture.write(
				fixture.options.registry,
				JSON.stringify({ ...next, digest: computeRegistryDigest(next) }),
			)
			const before = readFixtureManifest(fixture.root)
			await expect(fixture.capture({ fault: 'outside' })).rejects.toThrow(
				'Attribution outside the predeclared host population',
			)
			expect(readFixtureManifest(fixture.root)).toBe(before)
		} finally {
			fixture.destroy()
		}
	})

	it('publishes journey lookup separately without changing any image entry or PNG bytes', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const before = readFixtureManifest(fixture.root)
			const image = fixture.read('tmp/captures/states/pages/mail-screen--light-390.png')
			const result = await fixture.capture({ command: 'journey', selector: 'pages:mail' })
			expect(result.entries).toEqual([])
			expect(result.lookups.some((entry) => entry.case === MAIL)).toBe(true)
			expect(readFixtureManifest(fixture.root)).toBe(before)
			expect(fixture.read('tmp/captures/states/pages/mail-screen--light-390.png')).toEqual(image)
			expect(existsSync(resolve(fixture.root, fixture.options.lookups))).toBe(true)
			expect(
				(
					await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
				).entries.every((entry) => entry.status === 'current'),
			).toBe(true)
		} finally {
			fixture.destroy()
		}
	})

	it('retires an older journey journal after capture merges newer input hashes', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			await fixture.capture({ command: 'journey', selector: 'pages:mail' })
			const journal = fixture.read(fixture.options.lookups)
			fixture.write('behavior/journeys.ts', '// changed after journey lookup\n')
			await expect(
				fixture.engine.lookup({
					selector: 'pages:mail',
					state: 'mail-screen',
					variants: ['light-390'],
				}),
			).rejects.toThrow('Missing or stale state lookup')
			await fixture.capture({ selector: 'pages:mail' })
			expect(fixture.read(fixture.options.lookups)).toEqual(journal)
			expect(
				(
					await fixture.engine.lookup({
						selector: 'pages:mail',
						state: 'mail-screen',
						variants: ['light-390'],
					})
				).case,
			).toBe(MAIL)
		} finally {
			fixture.destroy()
		}
	})

	it('keeps test-only complete-registry refresh distinct from pixel currency and refreshes lookup explicitly', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const manifest = readFixtureManifest(fixture.root)
			const registry = fixture.read(fixture.options.registry)
			fixture.write('behavior/journeys.ts', '// body-only revision before complete refresh\n')
			fixture.seed()
			expect(fixture.read(fixture.options.registry)).not.toEqual(registry)
			const result = await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
			expect(result.entries.every((entry) => entry.status === 'current')).toBe(true)
			expect(result.warnings.length).toBeGreaterThan(0)
			await expect(
				fixture.engine.lookup({
					selector: 'pages:mail',
					state: 'mail-screen',
					variants: ['light-390'],
				}),
			).rejects.toThrow('Missing or stale state lookup')
			await fixture.capture({ command: 'journey', selector: 'pages:mail' })
			expect(
				(
					await fixture.engine.lookup({
						selector: 'pages:mail',
						state: 'mail-screen',
						variants: ['light-390'],
					})
				).case,
			).toBe(MAIL)
			expect(readFixtureManifest(fixture.root)).toBe(manifest)
		} finally {
			fixture.destroy()
		}
	})

	it('imports actual successful receipts, rejects caps/failures/partial reports, and never rewrites complete anchors during scoped refresh', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const [input] = fixture.imports
			if (input === undefined) throw new Error('Missing actual child import')
			expect(buildCaptureRegistry([input]).receipts).toEqual([input.receipt])
			expect(() => buildCaptureRegistry([{ ...input, capped: true }])).toThrow(
				'uncapped successful exit',
			)
			expect(() =>
				buildCaptureRegistry([{ ...input, outcome: { code: 7, signal: null } }]),
			).toThrow('Registry receipt requires an uncapped successful exit and unchanged report')
			expect(() =>
				buildCaptureRegistry([{ ...input, outcome: { code: null, signal: 'SIGTERM' } }]),
			).toThrow('Registry receipt requires an uncapped successful exit and unchanged report')
			expect(() =>
				buildCaptureRegistry([{ ...input, receipt: { ...input.receipt, complete: false } }]),
			).toThrow('Registry receipt requires an uncapped successful exit and unchanged report')
			expect(() => buildCaptureRegistry([{ ...input, report: `${input.report} ` }])).toThrow(
				'Registry receipt requires an uncapped successful exit and unchanged report',
			)
			const before = fixture.read(fixture.options.registry)
			fixture.write('behavior/journeys.ts', '// changed body\n')
			await fixture.capture({ command: 'journey', selector: 'pages:mail' })
			expect(fixture.read(fixture.options.registry)).toEqual(before)
			const registry: unknown = JSON.parse(before.toString('utf8'))
			if (!isCaptureRegistry(registry)) throw new Error('Missing registry')
			expect(registry.receipts[0]?.inputs['behavior/journeys.ts']).not.toBe(
				fixture.hashes()['behavior/journeys.ts'],
			)
		} finally {
			fixture.destroy()
		}
	})
})

describe('pass-scoped file readings', () => {
	it('hashes each shared source once before execution, once in the record pass and once in the final check', async () => {
		const fixture = new IntegrityFixture()
		try {
			const shared = [
				'src/shared/theme.ts',
				...Array.from({ length: 10 }, (_, index) => `src/shared/part-${index}.ts`),
			]
			for (const file of shared.slice(1)) fixture.write(file, `// ${file}\n`)
			// An anchor outside the staged variants lets every staged variant attest through unchanged inputs.
			fixture.seed({ variants: ['light-320'] })
			const log: string[] = []
			const engine = new CaptureIntegrity({
				...fixture.options,
				hash: (bytes) => {
					const digest = computeCaptureHash(bytes)
					log.push(digest)
					return digest
				},
			})
			const stage = fixture.stage({ variants: VARIANTS, population: 'changed' })
			const result = await engine.stamp({
				...stage,
				execute: async () => {
					log.push('execute')
					return stage.execute()
				},
			})
			expect(result.entries).toHaveLength(22)
			expect(result.entries.map((entry) => Object.keys(entry.shared.files).toSorted())).toEqual(
				result.entries.map(() => shared.toSorted()),
			)
			const boundary = log.indexOf('execute')
			expect(
				shared.map((file) => {
					const digest = computeCaptureHash(fixture.read(file))
					return [log.slice(0, boundary), log.slice(boundary + 1)].map(
						(readings) => readings.filter((entry) => entry === digest).length,
					)
				}),
			).toEqual(shared.map(() => [1, 2]))
		} finally {
			fixture.destroy()
		}
	})

	it('refuses a shared source changed after the record pass read it and before the final check', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const file = 'src/shared/theme.ts'
			const original = computeCaptureHash(fixture.read(file))
			const log: string[] = []
			const engine = new CaptureIntegrity({
				...fixture.options,
				hash: (bytes) => {
					const digest = computeCaptureHash(bytes)
					log.push(digest)
					// The edit lands after the record pass's first reading of the source.
					if (
						digest === original &&
						log.includes('execute') &&
						log.slice(log.indexOf('execute')).filter((entry) => entry === original).length === 1
					)
						fixture.write(file, '// changed between passes\n')
					return digest
				},
			})
			const stage = fixture.stage()
			const before = readFixtureManifest(fixture.root)
			await expect(
				engine.stamp({
					...stage,
					execute: async () => {
						log.push('execute')
						return stage.execute()
					},
				}),
			).rejects.toThrow(
				'Attributed inputs or membership changed during execution: tmp/captures/states/pages/mail-screen--light-390.png',
			)
			expect(readFixtureManifest(fixture.root)).toBe(before)
			const after = log.slice(log.indexOf('execute') + 1)
			const image = computeCaptureHash(PNG)
			expect(after.filter((entry) => entry === original)).toHaveLength(1)
			// The record pass finished its image readings before the final check read the edited source.
			expect(after.indexOf(original)).toBeLessThan(after.indexOf(image))
			expect(after.indexOf(image)).toBeLessThan(
				after.indexOf(computeCaptureHash(fixture.read(file))),
			)
		} finally {
			fixture.destroy()
		}
	})

	it('refuses an unattributed bounded input changed after the record pass read it and before the final check', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			// The file matches the bounded inputs but no destination's attribution, so no stable check reads it.
			const file = 'src/extra.ts'
			fixture.write(file, '// bounded but unattributed\n')
			const original = computeCaptureHash(fixture.read(file))
			const log: string[] = []
			const engine = new CaptureIntegrity({
				...fixture.options,
				hash: (bytes) => {
					const digest = computeCaptureHash(bytes)
					log.push(digest)
					if (
						digest === original &&
						log.includes('execute') &&
						log.slice(log.indexOf('execute')).filter((entry) => entry === original).length === 1
					)
						fixture.write(file, '// changed between passes\n')
					return digest
				},
			})
			const stage = fixture.stage()
			const before = readFixtureManifest(fixture.root)
			await expect(
				engine.stamp({
					...stage,
					execute: async () => {
						log.push('execute')
						return stage.execute()
					},
				}),
			).rejects.toThrow('Bounded host inputs or membership changed during execution')
			expect(readFixtureManifest(fixture.root)).toBe(before)
			expect(log.slice(0, log.indexOf('execute'))).toContain(original)
			const after = log.slice(log.indexOf('execute') + 1)
			expect(after.filter((entry) => entry === original)).toHaveLength(1)
			expect(after).toContain(computeCaptureHash(fixture.read(file)))
		} finally {
			fixture.destroy()
		}
	})

	it('refuses a staged image changed after the record pass read it and before commit', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const file = 'tmp/captures/states/pages/mail-screen--light-390.png'
			const image = computeCaptureHash(PNG)
			const log: string[] = []
			const engine = new CaptureIntegrity({
				...fixture.options,
				hash: (bytes) => {
					const digest = computeCaptureHash(bytes)
					log.push(digest)
					// The appended byte keeps the PNG signature, so only the stage-output check can refuse it.
					if (
						digest === image &&
						log.includes('execute') &&
						log.slice(log.indexOf('execute')).filter((entry) => entry === image).length === 1
					)
						fixture.write(file, Buffer.concat([PNG, Buffer.from([0])]))
					return digest
				},
			})
			// A singleton stage emits one image, so the first image reading after execution is this file's.
			const stage = fixture.stage({ selector: 'pages:mail', state: 'mail-screen', case: MAIL })
			const before = readFixtureManifest(fixture.root)
			await expect(
				engine.stamp({
					...stage,
					execute: async () => {
						log.push('execute')
						return stage.execute()
					},
				}),
			).rejects.toThrow('Stage output changed before commit')
			expect(readFixtureManifest(fixture.root)).toBe(before)
			const after = log.slice(log.indexOf('execute') + 1)
			expect(after.filter((entry) => entry === image)).toHaveLength(1)
			expect(after).toContain(computeCaptureHash(fixture.read(file)))
		} finally {
			fixture.destroy()
		}
	})

	it('refuses a declaration input changed after a read measured it', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const file = 'behavior/journeys.ts'
			const original = computeCaptureHash(fixture.read(file))
			const log: string[] = []
			const engine = new CaptureIntegrity({
				...fixture.options,
				hash: (bytes) => {
					const digest = computeCaptureHash(bytes)
					log.push(digest)
					if (digest === original && log.filter((entry) => entry === original).length === 1)
						fixture.write(file, '// changed during the read\n')
					return digest
				},
			})
			await expect(
				engine.read({ selector: 'pages:mail', variants: ['light-390'] }),
			).rejects.toThrow('Declaration inputs changed during the read')
			expect(log.filter((entry) => entry === original)).toHaveLength(1)
			expect(log).toContain(computeCaptureHash(fixture.read(file)))
		} finally {
			fixture.destroy()
		}
	})
})

describe('serialized and physical containment', () => {
	it('keeps external schema guards total for throwing getters, cycles and non-record values', () => {
		const hostile = new Proxy(
			{},
			{
				get: () => {
					throw new Error('Hostile getter')
				},
			},
		)
		const cyclic: Record<string, unknown> = {}
		cyclic.self = cyclic
		for (const value of [hostile, cyclic, undefined, null, [], 0, Number.NaN, 'manifest']) {
			expect(isCaptureManifest(value)).toBe(false)
			expect(isCaptureRegistry(value)).toBe(false)
			expect(isCaptureRun(value)).toBe(false)
		}
	})

	it.each([
		'/absolute.png',
		'C:/escape.png',
		'//server/share/image.png',
		'../escape.png',
		'tmp/../escape.png',
		'tmp\\..\\escape.png',
		'tmp/a:stream.png',
		'tmp/NUL.png',
		'tmp/COM1.png',
		'tmp/file. /image.png',
		'tmp/name./image.png',
		'tmp/a\0.png',
	])('refuses %s before opening a path', (path) => {
		const fixture = new IntegrityFixture()
		try {
			expect(isCapturePath('tmp/valid/image.png')).toBe(true)
			expect(isCapturePath(path)).toBe(false)
			expect(() => new CaptureIntegrity({ ...fixture.options, manifest: path })).toThrow(
				'Invalid serialized path',
			)
		} finally {
			fixture.destroy()
		}
	})

	it('checks the physical record independently of request identity before spawning', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const before = readFixtureManifest(fixture.root)
			const stage = fixture.stage()
			const calls: string[] = []
			await expect(
				fixture.engine.stamp({
					...stage,
					projects: stage.projects.map((project) => ({ ...project, record: 'tmp/foreign.json' })),
					execute: async () => {
						calls.push('executed')
						return stage.execute()
					},
				}),
			).rejects.toThrow('record path differs')
			expect(calls).toEqual([])
			expect(readFixtureManifest(fixture.root)).toBe(before)
		} finally {
			fixture.destroy()
		}
	})

	it('refuses a real directory symlink or junction escape at the nearest existing parent', () => {
		const fixture = new IntegrityFixture()
		const outside = createScratch({
			parent: resolve(import.meta.dirname, 'stale/scratch'),
			prefix: 'outside-',
		})
		try {
			outside.write('sentinel.txt', 'unchanged\n')
			const link = resolve(fixture.root, 'link')
			symlinkSync(outside.path, link, 'junction')
			expect(readFileSync(resolve(link, 'sentinel.txt'), 'utf8')).toBe('unchanged\n')
			expect(
				() => new CaptureIntegrity({ ...fixture.options, manifest: 'link/new/manifest.json' }),
			).toThrow('outside integrity root')
			expect(outside.read('sentinel.txt')).toBe('unchanged\n')
			expect(outside.has('new/manifest.json')).toBe(false)
		} finally {
			fixture.destroy()
			outside.destroy()
		}
	})

	it('refuses capture redirection into a source directory even inside the workspace', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const before = readFixtureManifest(fixture.root)
			renameSync(
				resolve(fixture.root, 'tmp/captures/states/pages'),
				resolve(fixture.root, 'tmp/captures/states/retained-pages'),
			)
			symlinkSync(
				resolve(fixture.root, 'src/mail'),
				resolve(fixture.root, 'tmp/captures/states/pages'),
				'junction',
			)
			await expect(
				fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] }),
			).rejects.toThrow('outside authorized capture root')
			expect(fixture.read('src/mail/view.ts').toString('utf8')).toBe('// src/mail/view.ts\n')
			expect(existsSync(resolve(fixture.root, 'src/mail/mail-screen--light-390.png'))).toBe(false)
			expect(readFixtureManifest(fixture.root)).toBe(before)
		} finally {
			fixture.destroy()
		}
	})

	it('refuses case-colliding manifest keys after probing actual filesystem case behavior', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			fixture.write('CaseProbe.txt', 'one')
			const folded = existsSync(resolve(fixture.root, 'caseprobe.txt'))
			const value: unknown = JSON.parse(readFixtureManifest(fixture.root) ?? '')
			if (!isCaptureManifest(value)) throw new Error('Missing baseline manifest')
			const stamp = value.entries['pages/mail-screen--light-390.png']
			if (stamp === undefined) throw new Error('Missing baseline stamp')
			fixture.write(
				fixture.options.manifest,
				JSON.stringify({
					...value,
					entries: {
						...value.entries,
						'Pages/mail-screen--light-390.png': { ...stamp, scope: 'Pages' },
					},
				}),
			)
			await expect(
				fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] }),
			).rejects.toThrow('Duplicate manifest keys')
			process.stdout.write(
				`INTEGRITY-HOST ${JSON.stringify({ platform: process.platform, caseFolded: folded })}\n`,
			)
		} finally {
			fixture.destroy()
		}
	})

	it('refuses invalid inherited schema and altered raw receipts without publishing', async () => {
		const fixture = await IntegrityFixture.current()
		try {
			const original = fixture.read(fixture.options.manifest)
			fixture.write(fixture.options.manifest, '{}\n')
			await expect(fixture.capture()).rejects.toThrow('Invalid inherited manifest schema')
			expect(fixture.read(fixture.options.manifest).toString('utf8')).toBe('{}\n')
			fixture.write(fixture.options.manifest, original)
			const receipt = fixture.imports[0]?.receipt
			if (receipt === undefined) throw new Error('Missing original complete receipt')
			fixture.write(receipt.report.file, '{}')
			await expect(fixture.capture()).rejects.toThrow('report changed')
			expect(fixture.read(fixture.options.manifest)).toEqual(original)
		} finally {
			fixture.destroy()
		}
	})
})

describe('capture registry reading', () => {
	it('reads complete declarations without PNGs or passing lookups and discovers actual sparse output variants', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed()
			const before = fixture.read(fixture.options.registry)
			const result = await fixture.engine.read({ selector: 'examples:files' })
			expect(result.entries.map((entry) => [entry.variant, entry.project, entry.file])).toEqual([
				['dark-320', 'journey:dark-1280', 'tmp/captures/files-focused/files-reading--dark-320.png'],
				[
					'light-320',
					'journey:light-390',
					'tmp/captures/files-focused/files-reading--light-320.png',
				],
			])
			expect(readFixtureManifest(fixture.root)).toBeUndefined()
			expect(existsSync(resolve(fixture.root, fixture.options.lookups))).toBe(false)
			expect(fixture.read(fixture.options.registry)).toEqual(before)
			expect(
				(
					await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
				).entries.every((entry) => entry.status === 'missing'),
			).toBe(true)
		} finally {
			fixture.destroy()
		}
	})

	it('revalidates a body-only edit by full collection for only its actually executed variant without promoting unpassed cases to lookups', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed()
			const anchor = fixture.read(fixture.options.registry)
			fixture.write('behavior/journeys.ts', '// same declarations, changed body\n')
			await expect(
				fixture.engine.read({ selector: 'examples:board', variants: ['light-390'] }),
			).rejects.toThrow('No current full-collection evidence')
			const result = await fixture.capture({
				command: 'journey',
				selector: 'pages:mail',
				case: MAIL,
			})
			expect(result.lookups.map((entry) => entry.case)).toEqual([MAIL])
			expect(
				(
					await fixture.engine.read({ selector: 'examples:board', variants: ['light-390'] })
				).entries.map((entry) => entry.state),
			).toEqual(['board-screen'])
			await expect(
				fixture.engine.lookup({
					selector: 'examples:board',
					variants: ['light-390'],
					state: 'board-screen',
				}),
			).rejects.toThrow('Missing or stale state lookup')
			await expect(
				fixture.engine.read({ selector: 'examples:board', variants: ['dark-390'] }),
			).rejects.toThrow('No current full-collection evidence')
			expect(fixture.read(fixture.options.registry)).toEqual(anchor)
			expect(readFixtureManifest(fixture.root)).toBeUndefined()
		} finally {
			fixture.destroy()
		}
	})

	it.each(READER_PRODUCT_INPUTS)(
		'keeps pixel stale reasons after %s changes while declaration reads require a fresh collection',
		async (file) => {
			const fixture = await IntegrityFixture.current()
			try {
				fixture.write(file, '// changed product bytes\n')
				const status = file.includes('/shared/') ? 'stale-shared' : 'stale-own'
				expect(
					(
						await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
					).entries.every((entry) => entry.status === status),
				).toBe(true)
				await expect(
					fixture.engine.read({ selector: 'pages:mail', variants: ['light-390'] }),
				).rejects.toThrow('No current full-collection evidence')
				const manifest = readFixtureManifest(fixture.root)
				await fixture.capture({ command: 'journey', selector: 'pages:mail' })
				expect(
					(await fixture.engine.read({ selector: 'pages:mail', variants: ['light-390'] })).entries,
				).toHaveLength(3)
				expect(
					(
						await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
					).entries.every((entry) => entry.status === status),
				).toBe(true)
				expect(readFixtureManifest(fixture.root)).toBe(manifest)
			} finally {
				fixture.destroy()
			}
		},
	)

	it('tracks both added and removed bounded input members and refuses a stale collection after the next edit', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed()
			fixture.write('behavior/added.ts', '// membership addition\n')
			await expect(
				fixture.engine.read({ selector: 'pages:mail', variants: ['light-390'] }),
			).rejects.toThrow('No current full-collection evidence')
			await fixture.capture({ command: 'journey', selector: 'pages:mail' })
			expect(
				(await fixture.engine.read({ selector: 'pages:mail', variants: ['light-390'] })).entries,
			).toHaveLength(3)
			rmSync(resolve(fixture.root, 'behavior/journeys.ts'))
			await expect(
				fixture.engine.read({ selector: 'pages:mail', variants: ['light-390'] }),
			).rejects.toThrow('No current full-collection evidence')
			await fixture.capture({ command: 'journey', selector: 'pages:mail' })
			expect(
				(await fixture.engine.read({ selector: 'pages:mail', variants: ['light-390'] })).entries,
			).toHaveLength(3)
			fixture.write('behavior/added.ts', '// another edit\n')
			await expect(
				fixture.engine.read({ selector: 'pages:mail', variants: ['light-390'] }),
			).rejects.toThrow('No current full-collection evidence')
		} finally {
			fixture.destroy()
		}
	})

	it('persists a zero-passing full collection in the existing journey journal without images or manifest replacement', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed()
			const anchor = fixture.read(fixture.options.registry)
			fixture.write('behavior/journeys.ts', '// changed body\n')
			const result = await fixture.capture({
				command: 'journey',
				selector: 'examples:files',
				variants: ['dark-390'],
			})
			expect(result.projects.map((project) => project.passed)).toEqual([[]])
			expect(result.lookups).toEqual([])
			expect(result.entries).toEqual([])
			const journal: unknown = JSON.parse(fixture.read(fixture.options.lookups).toString('utf8'))
			if (!isCaptureLookupJournal(journal)) throw new Error('Missing collection journal')
			expect(journal.lookups).toEqual([])
			expect(journal.collections).toHaveLength(1)
			expect(
				(
					await fixture.engine.read({ selector: 'examples:board', variants: ['dark-390'] })
				).entries.map((entry) => entry.state),
			).toEqual(['board-screen'])
			expect(fixture.read(fixture.options.registry)).toEqual(anchor)
			expect(readFixtureManifest(fixture.root)).toBeUndefined()
			expect(existsSync(resolve(fixture.root, 'tmp/captures/states/examples'))).toBe(false)
		} finally {
			fixture.destroy()
		}
	})

	it.each(COLLECTION_POPULATIONS)(
		'refuses a real %s full collection while preserving the complete anchor and journal',
		async (population) => {
			const fixture = new IntegrityFixture()
			try {
				fixture.seed()
				await fixture.capture({ command: 'journey', selector: 'examples:board' })
				const anchor = fixture.read(fixture.options.registry)
				const journal = fixture.read(fixture.options.lookups)
				fixture.write('behavior/journeys.ts', '// edited collection producer\n')
				await expect(
					fixture.capture({ command: 'journey', selector: 'examples:board', population }),
				).rejects.toThrow('Collected registry declarations changed')
				expect(fixture.read(fixture.options.registry)).toEqual(anchor)
				expect(fixture.read(fixture.options.lookups)).toEqual(journal)
				await expect(
					fixture.engine.read({ selector: 'examples:board', variants: ['light-390'] }),
				).rejects.toThrow('No current full-collection evidence')
			} finally {
				fixture.destroy()
			}
		},
	)

	it.each(COLLECTION_MEMBERS)(
		'pins exact %s bytes even when the collection has no passing lookup',
		async (member) => {
			const fixture = new IntegrityFixture()
			try {
				fixture.seed()
				fixture.write('behavior/journeys.ts', '// body edit\n')
				await fixture.capture({
					command: 'journey',
					selector: 'examples:files',
					variants: ['dark-390'],
				})
				expect(
					(await fixture.engine.read({ selector: 'pages:mail', variants: ['dark-390'] })).entries,
				).toHaveLength(3)
				const journal: unknown = JSON.parse(fixture.read(fixture.options.lookups).toString('utf8'))
				if (!isCaptureLookupJournal(journal)) throw new Error('Missing collection journal')
				const receipt = journal.collections?.[0]
				if (receipt === undefined) throw new Error('Missing collection receipt')
				const original = fixture.read(receipt[member].file)
				fixture.write(receipt[member].file, original.toString('utf8') + '\n')
				await expect(
					fixture.engine.read({ selector: 'pages:mail', variants: ['dark-390'] }),
				).rejects.toThrow('Collection record or report bytes changed')
				fixture.write(receipt[member].file, original)
				expect(
					(await fixture.engine.read({ selector: 'pages:mail', variants: ['dark-390'] })).entries,
				).toHaveLength(3)
			} finally {
				fixture.destroy()
			}
		},
	)

	it.each(COLLECTION_POPULATIONS)(
		'refuses %s authenticated collection declarations at read time independently of producer publication checks',
		async (population) => {
			const fixture = new IntegrityFixture()
			try {
				fixture.seed()
				const stage = fixture.stage({
					command: 'journey',
					selector: 'examples:files',
					variants: ['dark-390'],
				})
				await fixture.engine.stamp(stage)
				const journal: unknown = JSON.parse(fixture.read(fixture.options.lookups).toString('utf8'))
				if (!isCaptureLookupJournal(journal)) throw new Error('Missing collection journal')
				const receipt = journal.collections?.[0]
				if (receipt === undefined) throw new Error('Missing collection receipt')
				const outcome = fixture.execute({
					request: stage.request,
					variants: stage.request.variants,
					capture: false,
					report: stage.report,
					records: Object.fromEntries(
						stage.projects.map((project) => [project.variant, project.record]),
					),
					population,
				})
				expect(outcome).toEqual({ code: 0, signal: null })
				fixture.write(
					fixture.options.lookups,
					JSON.stringify({
						...journal,
						collections: [
							{
								...receipt,
								run: {
									file: receipt.run.file,
									digest: computeCaptureHash(fixture.read(receipt.run.file)),
								},
								report: {
									file: receipt.report.file,
									digest: computeCaptureHash(fixture.read(receipt.report.file)),
								},
							},
						],
					}),
				)
				await expect(
					fixture.engine.read({ selector: 'pages:mail', variants: ['dark-390'] }),
				).rejects.toThrow('Collection declarations differ from the complete anchor')
			} finally {
				fixture.destroy()
			}
		},
	)

	it('does not infer collection receipts from historical lookups', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed()
			fixture.write('behavior/journeys.ts', '// body edit\n')
			await fixture.capture({ command: 'journey', selector: 'pages:mail' })
			expect(
				(await fixture.engine.read({ selector: 'pages:mail', variants: ['light-390'] })).entries,
			).toHaveLength(3)
			const journal: unknown = JSON.parse(fixture.read(fixture.options.lookups).toString('utf8'))
			if (!isCaptureLookupJournal(journal)) throw new Error('Missing lookup journal')
			fixture.write(
				fixture.options.lookups,
				JSON.stringify({
					version: journal.version,
					lookups: journal.lookups,
					...(journal.manifest === undefined ? {} : { manifest: journal.manifest }),
				}),
			)
			await expect(
				fixture.engine.read({ selector: 'pages:mail', variants: ['light-390'] }),
			).rejects.toThrow('No current full-collection evidence')
		} finally {
			fixture.destroy()
		}
	})

	it('admits a desktop collection only after that actual producer runs and retains its anchor lineage across a body edit', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed({ variants: ['light-390', 'dark-390'] })
			await expect(
				fixture.engine.read({ selector: 'examples:files', variants: ['dark-320'] }),
			).rejects.toThrow('Empty selection')
			await fixture.capture({
				command: 'journey',
				selector: 'examples:files',
				variants: ['dark-1280'],
			})
			expect(
				(
					await fixture.engine.read({ selector: 'examples:files', variants: ['dark-320'] })
				).entries.map((entry) => entry.project),
			).toEqual(['journey:dark-1280'])
			fixture.write('behavior/journeys.ts', '// desktop body edit\n')
			await expect(
				fixture.engine.read({ selector: 'examples:files', variants: ['dark-320'] }),
			).rejects.toThrow('No current full-collection evidence')
			await fixture.capture({ command: 'journey', selector: 'pages:mail', variants: ['dark-1280'] })
			expect(
				(
					await fixture.engine.read({ selector: 'examples:files', variants: ['dark-320'] })
				).entries.map((entry) => entry.project),
			).toEqual(['journey:dark-1280'])
		} finally {
			fixture.destroy()
		}
	})

	it.each<FixtureReadRefusal>(READ_REFUSALS)(
		'refuses an unknown or empty read without creating evidence: %j',
		async ({ selection, reason }) => {
			const fixture = new IntegrityFixture()
			try {
				fixture.seed()
				const registry = fixture.read(fixture.options.registry)
				await expect(fixture.engine.read(selection)).rejects.toThrow(reason)
				expect(fixture.read(fixture.options.registry)).toEqual(registry)
				expect(readFixtureManifest(fixture.root)).toBeUndefined()
				expect(existsSync(resolve(fixture.root, fixture.options.lookups))).toBe(false)
			} finally {
				fixture.destroy()
			}
		},
	)

	it('retains an empty-passing non-anchor lineage with only its origin and latest collection', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed({ variants: ['light-390', 'dark-390'] })
			await fixture.capture({
				command: 'journey',
				selector: 'examples:files',
				variants: ['light-1280'],
			})
			for (const body of ['// first body edit\n', '// second body edit\n']) {
				fixture.write('behavior/journeys.ts', body)
				await fixture.capture({
					command: 'journey',
					selector: 'examples:files',
					variants: ['light-1280'],
				})
				expect(
					(await fixture.engine.read({ selector: 'pages:mail', variants: ['light-1280'] })).entries,
				).toHaveLength(3)
			}
			const journal: unknown = JSON.parse(fixture.read(fixture.options.lookups).toString('utf8'))
			if (!isCaptureLookupJournal(journal)) throw new Error('Missing collection journal')
			expect(journal.lookups).toEqual([])
			expect(journal.collections).toHaveLength(2)
			expect(readFixtureManifest(fixture.root)).toBeUndefined()
		} finally {
			fixture.destroy()
		}
	})

	it('reads separate Vue declarations while preserving unstamped direct images and refusing browser selections', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed({ vue: true, variants: ['light-390'] })
			const vue = new CaptureIntegrity({
				...fixture.options,
				directory: 'tmp/captures/vue',
				registry: 'tmp/captures/vue/registry.json',
				manifest: 'tmp/captures/vue/manifest.json',
				lookups: 'tmp/captures/vue/lookups.json',
				portfolios: [{ portfolio: 'vue', directory: 'tmp/captures/vue', scoped: false }],
			})
			expect(
				(await vue.read({ selector: 'vue', portfolio: 'vue' })).entries.map((entry) => entry.file),
			).toEqual(['tmp/captures/vue/vue-home--light-390.png'])
			expect(
				(
					await vue.check({ selector: 'vue', portfolio: 'vue', variants: ['light-390'] })
				).entries.map((entry) => entry.status),
			).toEqual(['unstamped'])
			await expect(vue.read({ selector: 'pages:mail' })).rejects.toThrow(
				'Prepare the explicit complete-registry refresh',
			)
		} finally {
			fixture.destroy()
		}
	})
})

describe('capture registry consumers', () => {
	it.each(READER_COMMANDS)(
		'classifies collection-only desktop images through %s',
		async (command) => {
			const fixture = new IntegrityFixture()
			try {
				fixture.prepareReader()
				fixture.seed({ variants: ['light-390', 'dark-390'] })
				await fixture.capture({
					command: 'journey',
					selector: 'examples:files',
					variants: ['light-390'],
				})
				const desktop = await fixture.capture({
					command: 'journey',
					selector: 'examples:files',
					variants: ['light-1280'],
				})
				expect(desktop.lookups).toEqual([])
				const declared = await fixture.engine.read({
					selector: 'pages:mail',
					variants: ['light-1280'],
				})
				expect(declared.entries.map((entry) => entry.state).toSorted()).toEqual([
					'mail-quotes',
					'mail-reader',
					'mail-screen',
				])
				const result = fixture.reader(command, [
					'pages:mail',
					'--variant',
					'light-1280',
					...(command === 'contact-sheets' ? ['--output', 'tmp/desktop-sheets'] : []),
				])
				expect({ status: result.status, stderr: result.stderr }).toEqual({ status: 1, stderr: '' })
				expect(result.stdout).toContain('"status":"missing"')
				expect(result.stdout).toContain('mail-screen--light-1280.png')
			} finally {
				fixture.destroy()
			}
		},
	)

	it('executes the actual preflight on one state without broadening its image or page-artifact population', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed()
			await fixture.capture({
				selector: 'pages:mail',
				case: MAIL,
				state: 'mail-reader',
				picture: true,
			})
			const result = fixture.reader('preflight', [
				'pages:mail',
				'--state',
				'mail-reader',
				'--variant',
				'light-390',
			])
			expect({
				code: result.status,
				failure: result.status === 0 ? undefined : result.stdout + result.stderr,
			}).toEqual({ code: 0, failure: undefined })
			expect(result.stdout).toContain(
				'"file":"tmp/captures/states/pages/mail-reader--light-390.png"',
			)
			expect(result.stdout).toContain('"acceptance":false')
			expect(result.stdout).not.toContain('board-screen')
			expect(result.stdout).not.toContain('mail-screen')
			expect(result.stdout).not.toContain('Dispatch')
			expect(result.stdout).not.toContain('dark-390')
			expect(result.stdout).toContain('"width":128,"height":128')
		} finally {
			fixture.destroy()
		}
	})

	it('keeps whole-population image and selected page-artifact checks when variants are omitted', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed()
			await fixture.capture({
				variants: ['light-1280', 'dark-1280', 'light-390', 'dark-390'],
				picture: true,
			})
			const whole = fixture.reader('preflight', ['all'])
			expect({
				code: whole.status,
				failure: whole.status === 0 ? undefined : whole.stdout + whole.stderr,
			}).toEqual({ code: 0, failure: undefined })
			expect(whole.stdout.match(/"bytes":/gu)).toHaveLength(18)
			expect(whole.stdout).toContain('files-reading--dark-320.png')
			expect(whole.stdout).toContain('board-screen--dark-1280.png')
		} finally {
			fixture.destroy()
		}
	})

	it('reads the judged scoped artifact when no complete artifact exists and refuses its changed bytes', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed()
			const run = await fixture.capture({ selector: 'pages:mail', picture: true })
			rmSync(resolve(fixture.root, 'tmp/journey/light-390.txt'))
			const args = ['pages:mail', '--variant', 'light-390']
			const scoped = fixture.reader('preflight', args)
			expect({
				code: scoped.status,
				failure: scoped.status === 0 ? undefined : scoped.stdout + scoped.stderr,
			}).toEqual({ code: 0, failure: undefined })
			const artifact = `tmp/journey/runs/${run.request.id}/${run.request.stage}/light-390.txt`
			expect(fixture.read('tmp/journey/light-390-scoped.txt')).toEqual(fixture.read(artifact))
			fixture.write(artifact, `${fixture.read(artifact).toString('utf8')}appended after the run\n`)
			const changed = fixture.reader('preflight', args)
			expect(changed.status).toBe(1)
			expect(changed.stdout).toContain(
				`Judged journey artifact differs from its record: ${artifact}`,
			)
		} finally {
			fixture.destroy()
		}
	})

	it('judges the artifact its stamps name instead of an older complete artifact', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed()
			expect(fixture.read('tmp/journey/light-390.txt').toString('utf8')).toContain(
				'observe Mail page accessibility and focus order: fixture',
			)
			await fixture.capture({ selector: 'pages:mail', picture: true, journal: 'blind' })
			const absent = fixture.reader('preflight', ['pages:mail', '--variant', 'light-390'])
			expect(absent.status).toBe(1)
			expect(absent.stdout).toContain('Missing selected page artifact: Mail@light-390')
			// The reader state alone has no page-screen artifact obligation.
			expect(
				fixture.reader('preflight', [
					'pages:mail',
					'--state',
					'mail-reader',
					'--variant',
					'light-390',
				]).status,
			).toBe(0)
			const run = await fixture.capture({
				selector: 'pages:mail',
				picture: true,
				journal: 'foreign',
			})
			const artifact = `tmp/journey/runs/${run.request.id}/${run.request.stage}/light-390.txt`
			const foreign = fixture.reader('preflight', ['pages:mail', '--variant', 'light-390'])
			expect(foreign.status).toBe(1)
			expect(foreign.stdout).toContain(
				`Judged journey artifact does not cover its record: ${artifact}`,
			)
			expect(foreign.stdout).toContain(
				`Judged journey artifact does not cover ${MAIL}: ${artifact}`,
			)
		} finally {
			fixture.destroy()
		}
	})

	it('keeps each invocation artifact so two scoped stamps of one variant both pass preflight', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed()
			const mail = await fixture.capture({ selector: 'pages:mail', picture: true })
			const board = await fixture.capture({ selector: 'examples:board', picture: true })
			for (const selector of ['pages:mail', 'examples:board']) {
				const result = fixture.reader('preflight', [selector, '--variant', 'light-390'])
				expect({
					selector,
					code: result.status,
					failure: result.status === 0 ? undefined : result.stdout + result.stderr,
				}).toEqual({ selector, code: 0, failure: undefined })
			}
			const first = `tmp/journey/runs/${mail.request.id}/${mail.request.stage}/light-390.txt`
			const second = `tmp/journey/runs/${board.request.id}/${board.request.stage}/light-390.txt`
			for (const [run, artifact] of [
				[mail, first],
				[board, second],
			] as const) {
				const file = `tmp/captures/states/runs/${run.request.id}/${run.request.stage}/light-390.json`
				const record: unknown = JSON.parse(fixture.read(file).toString('utf8'))
				expect(record).toMatchObject({ artifact: { file: artifact } })
			}
			expect(fixture.read(first).toString('utf8')).toContain(`case-ran=${MAIL}`)
			expect(fixture.read(second).toString('utf8')).toContain(`case-ran=${BOARD}`)
			expect(fixture.read('tmp/journey/light-390-scoped.txt')).toEqual(fixture.read(second))
		} finally {
			fixture.destroy()
		}
	})

	it('refuses a wrapper-declared variant the registry never attested when the variant is omitted', async () => {
		const fixture = new IntegrityFixture()
		const control = new IntegrityFixture()
		try {
			await expect(fixture.engine.read({ selector: 'all' })).rejects.toThrow(
				'Prepare the explicit complete-registry refresh',
			)
			const attested = VARIANTS.filter((variant) => variant !== 'light-1280')
			fixture.seed({ variants: attested })
			await fixture.capture({ variants: attested })
			control.seed()
			await control.capture({ variants: [...VARIANTS] })
			for (const args of [['examples:board'], ['examples:files', '--portfolio', 'files-focused']]) {
				const current = control.reader('stale', args)
				expect({
					args,
					code: current.status,
					failure: current.status === 0 ? undefined : current.stdout + current.stderr,
				}).toEqual({ args, code: 0, failure: undefined })
				const refused = fixture.reader('stale', args)
				expect({ args, code: refused.status, stdout: refused.stdout }).toEqual({
					args,
					code: 64,
					stdout: '',
				})
				expect(refused.stderr).toContain('Unattested declared variant: light-1280')
			}
			const explicit = fixture.reader('stale', ['examples:board', '--variant', 'light-390'])
			expect({
				code: explicit.status,
				failure: explicit.status === 0 ? undefined : explicit.stdout + explicit.stderr,
			}).toEqual({ code: 0, failure: undefined })
		} finally {
			fixture.destroy()
			control.destroy()
		}
	})

	it('checks primary and auxiliary Files frames through the actual stale entry when the variant is omitted', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed({ population: 'files' })
			await fixture.capture({ population: 'files', variants: [...VARIANTS] })
			const current = fixture.reader('stale', ['examples:files'])
			expect({
				code: current.status,
				failure: current.status === 0 ? undefined : current.stdout + current.stderr,
			}).toEqual({ code: 0, failure: undefined })
			for (const file of [
				'tmp/captures/states/examples/files-empty--light-390.png',
				'tmp/captures/states/examples/files-empty--dark-1280.png',
				'tmp/captures/files-focused/files-reading--light-320.png',
				'tmp/captures/files-focused/files-reading--dark-320.png',
			])
				expect(current.stdout).toContain(`"file":"${file}","state"`)
			rmSync(resolve(fixture.root, 'tmp/captures/states/examples/files-empty--light-390.png'))
			const missing = fixture.reader('stale', ['examples:files'])
			expect(missing.status).toBe(1)
			expect(missing.stdout).toContain(
				'"file":"tmp/captures/states/examples/files-empty--light-390.png","state":"files-empty","variant":"light-390","status":"missing"',
			)
			const focused = fixture.reader('stale', ['examples:files', '--portfolio', 'files-focused'])
			expect({ code: focused.status, primary: focused.stdout.includes('files-empty') }).toEqual({
				code: 0,
				primary: false,
			})
			expect(fixture.reader('stale', ['examples:board']).status).toBe(0)
		} finally {
			fixture.destroy()
		}
	})

	it('keeps stale all to the browser scopes and reports Vue only under its own selection', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed()
			await fixture.capture({ variants: [...VARIANTS] })
			fixture.seed({ vue: true })
			expect(fixture.read('tmp/captures/vue/vue-home--light-390.png')).toEqual(PNG)
			const browser = fixture.reader('stale', ['all'])
			expect({
				code: browser.status,
				failure: browser.status === 0 ? undefined : browser.stdout + browser.stderr,
			}).toEqual({ code: 0, failure: undefined })
			expect(browser.stdout).toContain('files-reading--dark-320.png')
			expect(browser.stdout).not.toContain('vue-home')
			for (const args of [['vue'], ['all', '--portfolio', 'vue']]) {
				const vue = fixture.reader('stale', args)
				expect(vue.status).toBe(1)
				expect(vue.stdout).toContain(
					'"file":"tmp/captures/vue/vue-home--light-390.png","state":"vue-home","variant":"light-390","status":"unstamped"',
				)
				expect(vue.stdout).not.toContain('tmp/captures/states')
			}
		} finally {
			fixture.destroy()
		}
	})

	it('loads the separate Vue wrapper and keeps its actual direct images unstamped', () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed({ vue: true, variants: ['light-390'] })
			const result = fixture.reader('preflight', [
				'vue',
				'--portfolio',
				'vue',
				'--variant',
				'light-390',
			])
			expect(result.status).toBe(1)
			expect(result.stdout).toContain('tmp/captures/vue/vue-home--light-390.png')
			expect(result.stdout).toContain('"status":"unstamped"')
			expect(result.stdout).not.toContain('tmp/captures/states')
			expect(existsSync(resolve(fixture.root, 'tmp/captures/vue/manifest.json'))).toBe(false)
		} finally {
			fixture.destroy()
		}
	})

	it('executes sparse Files contact sheets at the authenticated auxiliary path and indexes full dimensions', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed()
			await fixture.capture({ selector: 'examples:files', picture: true })
			const result = fixture.reader('contact-sheets', [
				'examples:files',
				'--portfolio',
				'files-focused',
				'--state',
				'files-reading',
				'--variant',
				'light-320',
				'--output',
				'tmp/sheets',
			])
			expect({
				code: result.status,
				failure: result.status === 0 ? undefined : result.stdout + result.stderr,
			}).toEqual({ code: 0, failure: undefined })
			expect(result.stdout).toContain(
				'"file":"tmp/captures/files-focused/files-reading--light-320.png"',
			)
			expect(result.stdout).toContain('"project":"journey:light-390"')
			expect(result.stdout).not.toContain('dark-320')
			expect(result.stdout).not.toContain('board-screen')
			expect(result.stdout).toContain('"width":128,"height":128')
			expect(result.stdout).toContain('"acceptance":false')
			const sheet = decodeCapturePicture(fixture.read('tmp/sheets/sheet-001.png'))
			expect([sheet.width, sheet.height]).toEqual([128, 128])
			expect(fixture.read('tmp/sheets/index.json').toString('utf8')).toContain('files-focused')
		} finally {
			fixture.destroy()
		}
	})

	it.each(READER_COMMANDS)(
		'refuses an out-of-scope state through the actual %s entry before output',
		(command) => {
			const fixture = new IntegrityFixture()
			try {
				fixture.prepareReader()
				fixture.seed()
				const result = fixture.reader(command, [
					'pages:mail',
					'--state',
					'board-screen',
					...(command === 'contact-sheets' ? ['--output', 'tmp/refused-sheets'] : []),
				])
				expect(result.status).toBe(64)
				expect(result.stderr).toContain('Prepare the explicit complete-registry refresh')
				expect(existsSync(resolve(fixture.root, 'tmp/refused-sheets'))).toBe(false)
				expect(readFixtureManifest(fixture.root)).toBeUndefined()
			} finally {
				fixture.destroy()
			}
		},
	)

	it('keeps tiny, corrupt and missing image refusals beside actual encoded positive controls', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed()
			const args = ['pages:mail', '--state', 'mail-reader', '--variant', 'light-390']
			await fixture.capture({ selector: 'pages:mail', case: MAIL, state: 'mail-reader' })
			const tiny = fixture.reader('preflight', args)
			expect(tiny.status).toBe(1)
			expect(tiny.stdout).toContain('Image under 4 KB')
			await fixture.capture({
				selector: 'pages:mail',
				case: MAIL,
				state: 'mail-reader',
				picture: true,
			})
			expect(fixture.reader('preflight', args).status).toBe(0)
			const file = 'tmp/captures/states/pages/mail-reader--light-390.png'
			const bytes = fixture.read(file)
			const corrupt = Buffer.from(bytes)
			corrupt[33] = (corrupt[33] ?? 0) ^ 1
			fixture.write(file, corrupt)
			const broken = fixture.reader('preflight', args)
			expect(broken.status).toBe(1)
			expect(broken.stdout).toContain('Cannot read image')
			rmSync(resolve(fixture.root, file))
			const missing = fixture.reader('contact-sheets', [...args, '--output', 'tmp/missing-sheets'])
			expect(missing.status).toBe(1)
			expect(missing.stdout).toContain('"status":"missing"')
			const mark = decodeCapturePicture(fixture.read('tmp/missing-sheets/sheet-001.png'))
			expect([mark.width, mark.height, ...mark.pixels.slice(0, 3)]).toEqual([160, 20, 220, 20, 20])
			await fixture.capture({
				selector: 'pages:mail',
				case: MAIL,
				state: 'mail-reader',
				picture: true,
			})
			expect(fixture.reader('preflight', args).status).toBe(0)
		} finally {
			fixture.destroy()
		}
	})
})

describe('capture guide live parity', () => {
	it('matches every real guide capture cell to the published browser and separate Vue registries in both directions', async () => {
		const root = resolve(import.meta.dirname, '../..')
		const config = resolve(root, 'configs/app/vite.journey.config.ts')
		const journeys = resolve(root, 'tmp/journey')
		const browser = await new Preflight({
			root,
			config,
			journeys,
			selection: { selector: 'all' },
		}).read()
		const vue = await new Preflight({
			root,
			config,
			journeys,
			selection: { selector: 'vue', portfolio: 'vue' },
		}).read()
		expect(
			requireCaptureParity(readFileSync(resolve(root, 'guides/veneer.md'), 'utf8'), [
				...browser.population.entries,
				...vue.population.entries,
			]),
		).toBeUndefined()
	}, 120_000)
})

describe('capture framing observations', () => {
	it.each(READER_COMMANDS)(
		'reports mixed page-sized and viewport-sized images through %s without making the mixture fatal',
		async (command) => {
			const fixture = new IntegrityFixture()
			try {
				fixture.prepareReader()
				fixture.seed()
				await fixture.capture({
					selector: 'pages:mail',
					case: MAIL,
					picture: MIXED_PICTURES,
				})
				const screen = 'tmp/captures/states/pages/mail-screen--light-390.png'
				const reader = 'tmp/captures/states/pages/mail-reader--light-390.png'
				expect(fixture.read(screen).length).toBeGreaterThan(4000)
				expect(fixture.read(reader).length).toBeGreaterThan(4000)
				expect(decodeCapturePicture(fixture.read(screen)).height).toBe(256)
				expect(decodeCapturePicture(fixture.read(reader)).height).toBe(128)
				const observation = 'Mixed framing: states/pages:mail@128: page, viewport'
				const result = fixture.reader(command, [
					'pages:mail',
					'--case',
					MAIL,
					'--variant',
					'light-390',
					...(command === 'contact-sheets' ? ['--output', 'tmp/framing-sheets'] : []),
				])
				expect({
					code: result.status,
					failure: result.status === 0 ? undefined : result.stdout + result.stderr,
				}).toEqual({ code: 0, failure: undefined })
				expect(result.stdout).toContain('"framing":[' + JSON.stringify(observation) + ']')
				expect(result.stdout).toContain('"issues":[]')
				expect(result.stdout).toContain('"acceptance":false')
				expect(result.stdout).toContain(screen)
				expect(result.stdout).toContain(reader)
				expect(result.stdout).toContain('"width":128,"height":256')
				expect(result.stdout).toContain('"width":128,"height":128')
				expect(result.stdout).not.toContain('mail-quotes')
				expect(result.stdout).not.toContain('dark-390')
			} finally {
				fixture.destroy()
			}
		},
	)

	it('writes mixed framing observations and source dimensions into contact-sheet artifacts', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed()
			await fixture.capture({ selector: 'pages:mail', case: MAIL, picture: MIXED_PICTURES })
			const screen = 'tmp/captures/states/pages/mail-screen--light-390.png'
			const reader = 'tmp/captures/states/pages/mail-reader--light-390.png'
			const observation = 'Mixed framing: states/pages:mail@128: page, viewport'
			const result = fixture.reader('contact-sheets', [
				'pages:mail',
				'--case',
				MAIL,
				'--variant',
				'light-390',
				'--output',
				'tmp/framing-sheets',
			])
			expect({
				code: result.status,
				failure: result.status === 0 ? undefined : result.stdout + result.stderr,
			}).toEqual({ code: 0, failure: undefined })
			const json = fixture.read('tmp/framing-sheets/index.json').toString('utf8')
			const markdown = fixture.read('tmp/framing-sheets/index.md').toString('utf8')
			expect(json).toContain('"framing": [')
			expect(json).toContain(observation)
			expect(json).toContain(screen)
			expect(json).toContain(reader)
			expect(markdown).toContain('## Framing observations')
			expect(markdown).toContain(observation)
			expect(markdown).toContain(screen)
			expect(markdown).toContain(reader)
			expect(markdown).toContain('source 128 x 256')
			expect(markdown).toContain('source 128 x 128')
			expect(decodeCapturePicture(fixture.read('tmp/framing-sheets/sheet-001.png')).height).toBe(
				256,
			)
		} finally {
			fixture.destroy()
		}
	})

	it('reports changed ordinary geometry and its restoration without inferring framing intent', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.prepareReader()
			fixture.seed()
			const anchor = fixture.read(fixture.options.registry)
			const picture = {
				'mail-screen': { width: 128, height: 256 },
				'mail-reader': { width: 128, height: 256 },
				'mail-quotes': { width: 128, height: 256 },
			}
			const file = 'tmp/captures/states/pages/mail-quotes--light-390.png'
			const args = ['pages:mail', '--variant', 'light-390']
			await fixture.capture({ selector: 'pages:mail', picture })
			const before = fixture.reader('preflight', args)
			expect({
				code: before.status,
				failure: before.status === 0 ? undefined : before.stdout + before.stderr,
			}).toEqual({ code: 0, failure: undefined })
			expect(before.stdout).toContain('"framing":[]')
			expect(decodeCapturePicture(fixture.read(file)).height).toBe(256)

			// A fresh real capture keeps image provenance current while its dimensions change.
			await fixture.capture({
				selector: 'pages:mail',
				picture: { ...picture, 'mail-quotes': { width: 128, height: 128 } },
			})
			const changed = fixture.reader('preflight', args)
			expect({
				code: changed.status,
				failure: changed.status === 0 ? undefined : changed.stdout + changed.stderr,
			}).toEqual({ code: 0, failure: undefined })
			expect(changed.stdout).toContain(
				'"framing":["Mixed framing: states/pages:mail@128: page, viewport"]',
			)
			expect(changed.stdout).toContain('"issues":[]')
			expect(changed.stdout).toContain('"acceptance":false')
			expect(changed.stdout).toContain(file)
			expect(changed.stdout).toContain('"width":128,"height":128')
			expect(decodeCapturePicture(fixture.read(file)).height).toBe(128)
			expect(
				(
					await fixture.engine.check({ selector: 'pages:mail', variants: ['light-390'] })
				).entries.map((entry) => entry.status),
			).toEqual(['current', 'current', 'current'])

			await fixture.capture({ selector: 'pages:mail', picture })
			const restored = fixture.reader('preflight', args)
			expect({
				code: restored.status,
				failure: restored.status === 0 ? undefined : restored.stdout + restored.stderr,
			}).toEqual({ code: 0, failure: undefined })
			expect(restored.stdout).toContain('"framing":[]')
			expect(restored.stdout).toContain('"issues":[]')
			expect(decodeCapturePicture(fixture.read(file)).height).toBe(256)
			expect(fixture.read(fixture.options.registry)).toEqual(anchor)
		} finally {
			fixture.destroy()
		}
	})

	it.each(INVALID_PICTURE_WIDTHS)(
		'refuses invalid fixture pixel width %s before publication beside a valid restoration',
		async (width) => {
			const fixture = new IntegrityFixture()
			try {
				fixture.seed()
				const anchor = fixture.read(fixture.options.registry)
				await expect(
					fixture.capture({
						selector: 'pages:mail',
						case: MAIL,
						picture: { 'mail-screen': { width, height: 128 } },
					}),
				).rejects.toThrow('Invalid private fixture transport')
				expect(readFixtureManifest(fixture.root)).toBeUndefined()
				await fixture.capture({
					selector: 'pages:mail',
					case: MAIL,
					picture: { 'mail-screen': { width: 128, height: 256 } },
				})
				const file = 'tmp/captures/states/pages/mail-screen--light-390.png'
				expect(fixture.read(file).length).toBeGreaterThan(4000)
				expect(decodeCapturePicture(fixture.read(file)).height).toBe(256)
				expect(
					(
						await fixture.engine.check({
							selector: 'pages:mail',
							case: MAIL,
							variants: ['light-390'],
						})
					).entries.every((entry) => entry.status === 'current'),
				).toBe(true)
				expect(fixture.read(fixture.options.registry)).toEqual(anchor)
			} finally {
				fixture.destroy()
			}
		},
	)

	it('refuses geometry for an undeclared fixture state without adding an output', async () => {
		const fixture = new IntegrityFixture()
		try {
			fixture.seed()
			await expect(
				fixture.capture({
					selector: 'pages:mail',
					case: MAIL,
					picture: { 'mail-unknown': { width: 128, height: 128 } },
				}),
			).rejects.toThrow('Fixture geometry names an undeclared state')
			expect(readFixtureManifest(fixture.root)).toBeUndefined()
			expect(
				existsSync(resolve(fixture.root, 'tmp/captures/states/pages/mail-unknown--light-390.png')),
			).toBe(false)
			await fixture.capture({ selector: 'pages:mail', case: MAIL, picture: true })
			expect(
				(
					await fixture.engine.check({
						selector: 'pages:mail',
						case: MAIL,
						variants: ['light-390'],
					})
				).entries.every((entry) => entry.status === 'current'),
			).toBe(true)
		} finally {
			fixture.destroy()
		}
	})
})
