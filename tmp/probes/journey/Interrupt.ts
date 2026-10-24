import { watch } from 'node:fs'
import { Runner } from '../../units/runner.ts'

// Node cannot deliver a cooperative OS signal on Windows; exercise the installed signal handler.
const WATCHER = watch(process.cwd(), (_event, name) => {
	if (name === 'tree.json') {
		WATCHER.close()
		process.emit('SIGINT')
	}
})

try {
	process.exitCode = await new Runner('journey').execute()
} finally {
	WATCHER.close()
}
