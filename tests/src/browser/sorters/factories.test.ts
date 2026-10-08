import { COLUMN_LIMIT, STRING_LIMIT, TableError } from '@orkestrel/table'
import { createRecorder, requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { createSorter, createSorterPlugin, Registry, Sorter, SORTER_EVENTS } from '@src/browser'
import { VeneerError } from '@src/core'
import { expect, it } from 'vitest'

it('settles a configured lifetime and replaces it after teardown', () => {
	const root = render(
		'<table><thead><tr><th><button>Reference</button></th></tr></thead><tbody><tr><td>Dispatch</td></tr></tbody></table>',
	)
	const host = requireValue(root.querySelector('table'))
	const automatic = createSorterPlugin().create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const sorter = createSorter(host, { on: { sort: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(sorter).toBeInstanceOf(Sorter)
		expect(createSorter(host)).toBe(sorter)
		expect(createSorter(host, { on: { sort: second.handler } })).toBe(sorter)
		sorter.sort(0, 'ascending')
		expect(first.count).toBe(1)
		expect(first.calls[0]?.[0].type).toBe(SORTER_EVENTS.sort)
		expect(second.count).toBe(0)
	} finally {
		sorter.destroy()
	}
	const replacement = createSorter(host)
	expect(replacement).not.toBe(sorter)
	replacement.destroy()
	expect(() =>
		createSorterPlugin().create(document.createElement('div'), new Registry(document)),
	).toThrow('The sorter host must be a table')
})

it('refuses missing headers, repeated bodies, and spanning direct cells', () => {
	for (const markup of [
		'<tbody><tr><td>Body</td></tr></tbody>',
		'<thead><tr><th>Head</th></tr></thead><tbody></tbody><tbody></tbody>',
		'<thead><tr><th colspan="2">Head</th></tr></thead><tbody></tbody>',
		'<thead><tr><th>Head</th></tr></thead><tbody><tr><td rowspan="2">Body</td></tr></tbody>',
	]) {
		const host = document.createElement('table')
		host.innerHTML = markup
		expect(() => createSorter(host)).toThrow(VeneerError)
		expect(() => createSorter(host)).toThrow(
			expect.objectContaining({ code: 'REGISTRY_COMPONENT' }),
		)
	}
})

it('propagates table refusals for overlong cells, overflowing numbers, and excess columns', () => {
	const root = render(
		'<table><thead><tr><th>Value</th></tr></thead><tbody><tr><td></td></tr></tbody></table>',
	)
	const host = requireValue(root.querySelector('table'))
	const cell = requireValue(host.tBodies[0]?.rows[0]?.cells[0])
	for (const value of [
		'x'.repeat(STRING_LIMIT + 1),
		'0'.repeat(STRING_LIMIT + 1),
		'9'.repeat(400),
	]) {
		cell.textContent = value
		expect(() => createSorter(host)).toThrow(TableError)
		expect(() => createSorter(host)).toThrow(expect.objectContaining({ code: 'CELL' }))
	}
	cell.textContent = 'Valid'
	const header = requireValue(host.tHead?.rows[0])
	for (let index = 1; index < COLUMN_LIMIT; index += 1) header.append(document.createElement('th'))
	expect(() => createSorter(host)).toThrow(expect.objectContaining({ code: 'SCHEMA' }))
	header.lastElementChild?.remove()
	const accepted = createSorter(host)
	accepted.destroy()
})
