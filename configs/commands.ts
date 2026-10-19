import { chooseFiles } from '@orkestrel/test/server'
import type { BrowserConfigOptions } from 'vitest/node'

export const commands: Readonly<NonNullable<BrowserConfigOptions['commands']>> = Object.freeze({
	chooseFiles,
})
