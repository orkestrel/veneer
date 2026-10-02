import engine from '../../fixtures/bootstrap/engine.json?raw'
import { requireValue } from '@orkestrel/test'
import * as entry from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { collectLeaves, isEngineRecord, joinKeys } from '../../setup.js'

describe('src browser entry', () => {
	it('exports the undeclared class names as its only runtime value', () => {
		expect(Object.keys(entry)).toStrictEqual(['UNDECLARED_CLASS_NAMES'])
	})

	it('names exactly the engine writes no sheet rule declares, keyed by their segments', () => {
		const parsed: unknown = JSON.parse(engine)
		const record = requireValue(isEngineRecord(parsed) ? parsed : undefined)
		const undeclared = record.writes
			.filter(({ declared }) => declared === false)
			.map(({ name }) => name)
			.sort()
		const leaves = collectLeaves(entry.UNDECLARED_CLASS_NAMES)
		expect(undeclared).toEqual(['hide', 'modal-open'])
		expect(leaves.map(([, name]) => name).sort()).toEqual(undeclared)
		expect(leaves.filter(([path, name]) => name !== joinKeys(path))).toEqual([])
		expect(Object.isFrozen(entry.UNDECLARED_CLASS_NAMES)).toBe(true)
		expect(Object.isFrozen(entry.UNDECLARED_CLASS_NAMES.modal)).toBe(true)
		const declared = collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)
		expect(undeclared.filter((name) => declared.includes(name))).toEqual([])
		const control = collectLeaves({ ...entry.UNDECLARED_CLASS_NAMES, show: 'show' })
			.map(([, name]) => name)
			.sort()
		expect(control).not.toEqual(undeclared)
		expect(control.filter((name) => declared.includes(name))).toEqual(['show'])
	})
})
