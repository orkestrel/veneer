import { Runner } from './runner.ts'

process.exitCode = await new Runner('stale').execute()
