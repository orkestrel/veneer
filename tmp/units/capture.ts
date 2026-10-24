// Usage: node tmp/units/capture.ts SELECTOR [--variant NAME]... [--case FULL_NAME] [--config FILE]
// Exit: 0 passed work; 1 failed or empty work; 64 refused usage. State resolution requires S5.
import { Runner } from './runner.ts'

process.exitCode = await new Runner('capture').execute()
