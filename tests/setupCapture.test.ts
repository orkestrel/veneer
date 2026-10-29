import type { CaptureCheckFrame } from '@orkestrel/capture/server'
import { describe, expect, it } from 'vitest'
import { CAPTURE_CHECKS, readArticleCapture, readPageCapture } from './setupCapture.js'

describe('capture product checks', () => {
	it('requires the selected page screen observation with its title and producing variant', () => {
		const entry = {
			portfolio: 'states',
			scope: 'pages',
			part: 'sign-in',
			state: 'sign-in-screen',
			variant: 'light-390',
			project: 'journey:light-390',
			file: 'tmp/captures/states/pages/sign-in-screen--light-390.png',
			case: 'Sign in shows its screen',
			sources: { own: [], shared: [], tests: [] },
		}
		const artifact = {
			record: 'tmp/captures/states/runs/fixture/narrow/light-390.json',
			file: 'tmp/journey/fixture/narrow/light-390.txt',
			text: 'observe Sign in page accessibility and focus order: heading, form\n',
			run: {
				version: 1,
				variant: 'light-390',
				time: '2026-10-28T00:00:00.000Z',
				complete: false,
				reference: false,
				declarations: [],
				registry: [entry],
				passed: [entry.case],
				observed: [entry.state],
				entries: [{ ...entry, duration: 1 }],
			},
		}
		const frame: CaptureCheckFrame = { entry, artifact, picture: undefined }
		expect(readPageCapture(frame)).toEqual([])
		expect(readPageCapture({ ...frame, artifact: { ...artifact, text: '' } })).toEqual([
			'Missing selected page artifact: Sign in@light-390',
		])
		expect(
			readPageCapture({
				...frame,
				artifact: { ...artifact, text: 'observe Mail page accessibility and focus order:' },
			}),
		).toEqual(['Missing selected page artifact: Sign in@light-390'])
		expect(
			readPageCapture({
				...frame,
				entry: { ...entry, state: 'sign-in-invalid' },
				artifact: { ...artifact, text: '' },
			}),
		).toEqual([])
		for (const scope of ['examples', 'reference', 'shell']) {
			expect(
				readPageCapture({
					...frame,
					entry: { ...entry, scope },
					artifact: { ...artifact, text: '' },
				}),
			).toEqual([])
		}
		expect(readPageCapture({ ...frame, artifact: undefined })).toEqual([])
	})

	it('compares Article RGB samples and reports absent, malformed, and out-of-bounds readings', () => {
		const entry = {
			portfolio: 'states',
			scope: 'pages',
			part: 'article',
			state: 'article-copied',
			variant: 'dark-390',
			project: 'journey:dark-390',
			file: 'tmp/captures/states/pages/article-copied--dark-390.png',
			case: 'Article copies a code block',
			sources: { own: [], shared: [], tests: [] },
		}
		const clicked = { x: 0, y: 0, width: 12, height: 8 }
		const untouched = { ...clicked, x: 12 }
		const artifact = {
			record: 'tmp/captures/states/runs/fixture/rest/dark-390.json',
			file: 'tmp/journey/fixture/rest/dark-390.txt',
			text: `measure Article copy buttons: ${JSON.stringify({ clicked, untouched })}\n`,
			run: {
				version: 1,
				variant: 'dark-390',
				time: '2026-10-28T00:00:00.000Z',
				complete: false,
				reference: false,
				declarations: [],
				registry: [entry],
				passed: [entry.case],
				observed: [entry.state],
				entries: [{ ...entry, duration: 1 }],
			},
		}
		const picture = { width: 24, height: 12, pixels: new Uint8Array(24 * 12 * 3).fill(40) }
		const frame: CaptureCheckFrame = { entry, picture, artifact }
		expect(readArticleCapture(frame)).toEqual([])
		const changed = picture.pixels.slice()
		changed.fill(80, (4 * 24 + 6) * 3, (4 * 24 + 6) * 3 + 3)
		expect(readArticleCapture({ ...frame, picture: { ...picture, pixels: changed } })).toEqual([
			'Article resting fills differ: dark-390: 80,80,80 / 40,40,40',
		])
		expect(readArticleCapture({ ...frame, artifact: { ...artifact, text: '' } })).toEqual([
			'Missing Article resting-fill reading: dark-390',
		])
		for (const text of [
			'{',
			'{}',
			'{"clicked":null}',
			JSON.stringify({ clicked, untouched: { ...untouched, height: 0 } }),
		]) {
			expect(
				readArticleCapture({
					...frame,
					artifact: { ...artifact, text: `measure Article copy buttons: ${text}` },
				}),
			).toEqual(['Invalid Article resting-fill reading: dark-390'])
		}
		for (const box of [
			{ ...clicked, x: -7 },
			{ ...clicked, x: 18 },
			{ ...clicked, y: -5 },
			{ ...clicked, y: 8 },
		]) {
			expect(
				readArticleCapture({
					...frame,
					artifact: {
						...artifact,
						text: `measure Article copy buttons: ${JSON.stringify({ clicked: box, untouched })}`,
					},
				}),
			).toEqual(['Article resting fills differ: dark-390:  / 40,40,40'])
		}
		expect(readArticleCapture({ ...frame, artifact: undefined })).toEqual([])
		expect(readArticleCapture({ ...frame, picture: undefined })).toEqual([])
		expect(
			readArticleCapture({
				...frame,
				entry: { ...entry, state: 'article-screen' },
				artifact: { ...artifact, text: '' },
			}),
		).toEqual([])
		expect(CAPTURE_CHECKS).toEqual([readPageCapture, readArticleCapture])
		expect(CAPTURE_CHECKS.flatMap((check) => check(frame))).toEqual([])
		expect(
			CAPTURE_CHECKS.flatMap((check) =>
				check({ ...frame, picture: { ...picture, pixels: changed } }),
			),
		).toEqual(['Article resting fills differ: dark-390: 80,80,80 / 40,40,40'])
	})
})
