// Usage: node tmp/units/journey.ts SELECTOR [--variant NAME]... [--case FULL_NAME] [--config FILE]
// Exit: 0 passed work; 1 failed or empty work; 64 refused usage.
import { Runner } from './runner.ts'

process.exitCode = await new Runner('journey').execute()
