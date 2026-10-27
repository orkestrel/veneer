import { readFileSync } from 'node:fs'
import { writeFixtureOutputs } from './setup.ts'
import { isFixtureWrite } from './validators.ts'

// The parent owns this private fixture input. External engine inputs remain unknown until guarded.
const input: unknown = JSON.parse(readFileSync(process.argv[2] ?? '', 'utf8'))
if (!isFixtureWrite(input)) throw new Error('Invalid private fixture transport')
writeFixtureOutputs(input)
