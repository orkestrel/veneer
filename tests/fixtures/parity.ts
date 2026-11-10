// Compares guide § Capture portfolio's Registry cells with the published capture registry.
import { isCaptureRegistry } from '@orkestrel/capture'
import { parseJSON } from '@orkestrel/contract'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { requireCaptureParity } from '../setup.ts'

class ParityCommand {
	readonly #root = process.cwd()

	execute(): number {
		const guide = resolve(this.#root, 'guides/veneer.md')
		const file = resolve(this.#root, 'tmp/captures/states/registry.json')
		if (!existsSync(file)) {
			console.error(`parity requires the published registry at ${file}: run npm run registry`)
			return 1
		}
		try {
			const registry = parseJSON(readFileSync(file, 'utf8'))
			if (!isCaptureRegistry(registry))
				throw new Error(`Invalid capture registry at ${file}: run npm run registry`)
			requireCaptureParity(readFileSync(guide, 'utf8'), registry.entries)
			console.log(`parity ok: ${registry.entries.length} entries, digest ${registry.digest}`)
			return 0
		} catch (error) {
			console.error(error instanceof Error ? error.message : String(error))
			return 1
		}
	}
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		process.exitCode = new ParityCommand().execute()
	} catch (error) {
		console.error(error)
		process.exitCode = 1
	}
}
