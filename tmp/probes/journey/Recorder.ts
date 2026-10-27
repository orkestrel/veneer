import { spawn, spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { isArray, isRecord } from '@orkestrel/contract'

// This external CLI protocol fixture records the process boundary; U7 proves real Vitest execution.
class Recorder {
	readonly #args = process.argv.slice(1)

	async execute(): Promise<void> {
		const request: unknown = JSON.parse(
			readFileSync(resolve(`tmp/units/journey-selection-${process.ppid}.json`), 'utf8'),
		)
		if (!isRecord(request) || !isArray(request.variants)) throw new Error('Missing stage request')
		const output = process.argv.find((argument) => argument.startsWith('--outputFile.json='))
		if (output === undefined) throw new Error('Missing JSON output argument')
		if (
			request.version !== 1 ||
			typeof request.id !== 'string' ||
			typeof request.stage !== 'string' ||
			typeof request.config !== 'string'
		)
			throw new Error('Missing request identity at the process boundary')
		const report = output.slice('--outputFile.json='.length)
		if (!report.replaceAll('\\', '/').includes(`/tmp/units/runs/${request.id}/`))
			throw new Error('Report path does not belong to the invocation')
		// A leftover temporary file distinguishes removal from a rename that merely consumed it.
		writeFileSync(
			resolve(`tmp/units/journey-selection-${process.ppid}.json.tmp`),
			'cleanup control',
		)
		writeFileSync(
			resolve('receipt.json'),
			JSON.stringify({
				request,
				report,
				files: readdirSync(resolve('tmp/units')).filter((name) =>
					name.startsWith('journey-selection'),
				),
				args: this.#args,
				parent: process.ppid,
				capture: Object.entries(process.env).filter(([name]) => name.toLowerCase() === 'capture'),
			}),
		)
		process.stdout.write('fixture stdout\n')
		process.stderr.write('fixture stderr\n')
		if (process.env.JOURNEY_FIXTURE_INTERRUPT === '1') {
			const entry = process.env.JOURNEY_FIXTURE_DESCENDANT
			if (entry === undefined) throw new Error('Missing descendant fixture')
			const child = spawn(process.execPath, [entry], {
				windowsHide: true,
				stdio: ['ignore', 'pipe', 'pipe'],
			})
			child.stdout.once('data', () =>
				writeFileSync(
					resolve('tree.json'),
					JSON.stringify({ child: process.pid, descendant: child.pid }),
				),
			)
			await new Promise<void>((done) => child.once('close', () => done()))
			return
		}
		const writer = process.env.JOURNEY_FIXTURE_WRITER
		if (writer === undefined) throw new Error('Missing external protocol writer')
		const input = resolve('tmp/producer-input.json')
		writeFileSync(
			input,
			JSON.stringify({
				request,
				variants: request.variants,
				report: relative(process.cwd(), report).replaceAll('\\', '/'),
				capture: request.command === 'capture',
				fault: process.env.JOURNEY_FIXTURE_FAULT,
				records: Object.fromEntries(
					request.variants.map((variant) => {
						if (typeof variant !== 'string') throw new Error('Invalid variant transport')
						return [
							variant,
							`tmp/captures/states/runs/${request.id}/${request.stage}/${variant}.json`,
						]
					}),
				),
			}),
		)
		const child = spawnSync(process.execPath, [writer, input], {
			windowsHide: true,
			encoding: 'utf8',
		})
		if (child.error !== undefined) throw child.error
		if (child.status !== 0) throw new Error(child.stderr || 'External fixture producer failed')
		if (process.env.JOURNEY_FIXTURE_JSON === 'invalid') writeFileSync(report, '{')
		process.exitCode = process.env.JOURNEY_FIXTURE_FAIL === '1' ? 7 : 0
	}
}

await new Recorder().execute()
