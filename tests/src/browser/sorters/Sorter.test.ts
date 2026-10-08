import type { SorterEventMap } from '@src/browser'
import { STRING_LIMIT } from '@orkestrel/table'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { createSorter, SORTER_EVENTS } from '@src/browser'
import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

it('retains an inserted row across redraws while another sorter stays independent', async () => {
	const root = render(
		'<table><thead><tr><th><button>Reference</button></th></tr></thead><tbody><tr><td>C</td></tr><tr><td>A</td></tr></tbody></table><table><thead><tr><th><button>Other reference</button></th></tr></thead><tbody><tr><td>Z</td></tr><tr><td>X</td></tr></tbody></table>',
	)
	document.body.append(root)
	const hosts = root.querySelectorAll('table')
	const first = requireValue(hosts[0])
	const second = requireValue(hosts[1])
	const body = requireValue(first.tBodies[0])
	const other = requireValue(second.tBodies[0])
	const original = Array.from(body.rows)
	const untouched = Array.from(other.rows)
	const sorter = createSorter(first)
	const independent = createSorter(second)
	try {
		await userEvent.click(requireValue(first.querySelector('button')))
		const added = body.insertRow()
		added.insertCell().textContent = 'B'
		await waitForCondition('the inserted row reaches the middle', () => body.rows[1] === added)
		await userEvent.click(requireValue(first.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([original[0], added, original[1]])
		expect(Array.from(other.rows)).toEqual(untouched)
		await userEvent.click(requireValue(second.querySelector('button')))
		expect(Array.from(other.rows)).toEqual([untouched[1], untouched[0]])
		expect(Array.from(body.rows)).toEqual([original[0], added, original[1]])
		await userEvent.click(requireValue(first.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([...original, added])
	} finally {
		sorter.destroy()
		independent.destroy()
		root.remove()
	}
})

it('cycles ascending, descending, and store order through real header clicks', async () => {
	const root = render(
		'<table><thead><tr><th><button>Parcels</button></th><th><button>Service</button></th></tr></thead><tbody><tr><td>9</td><td>C</td></tr><tr><td>10</td><td>A</td></tr><tr><td> </td><td>B</td></tr></tbody><tfoot><tr><td>Footer</td></tr></tfoot></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const header = requireValue(host.tHead?.rows[0]?.cells[0])
	const button = requireValue(header.querySelector('button'))
	const events = createRecorder<readonly [SorterEventMap['sort']]>()
	const sorter = createSorter(host, { on: { sort: events.handler } })
	try {
		await userEvent.click(button)
		expect(Array.from(body.rows)).toEqual([original[2], original[0], original[1]])
		expect(header.getAttribute('aria-sort')).toBe('ascending')
		expect(host.querySelectorAll('[aria-sort]')).toHaveLength(1)
		expect(events.count).toBe(1)
		expect(events.calls[0]?.[0]).toMatchObject({
			type: SORTER_EVENTS.sort,
			cancelable: true,
			detail: { column: 0, direction: 'ascending' },
		})
		expect(sorter.order).toEqual({ column: '0', direction: 'ascending' })
		await userEvent.click(button)
		expect(Array.from(body.rows)).toEqual([original[1], original[0], original[2]])
		expect(header.getAttribute('aria-sort')).toBe('descending')
		await userEvent.click(button)
		expect(Array.from(body.rows)).toEqual(original)
		expect(header.hasAttribute('aria-sort')).toBe(false)
		expect(sorter.order).toBeUndefined()
		expect(events.count).toBe(3)
		expect(events.calls[2]?.[0].detail).toEqual({ column: 0 })
		expect(host.tFoot?.rows[0]?.textContent).toBe('Footer')
		expect(host.querySelector('[data-key], [aria-rowindex], [aria-rowcount]')).toBeNull()
		console.info(
			'sorter-cycle',
			JSON.stringify({
				browser: navigator.userAgent,
				ascending: ['blank', '9', '10'],
				descending: ['10', '9', 'blank'],
				cleared: 'store',
				events: events.count,
			}),
		)
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('switches to a single column and batches remove plus set into one redraw', async () => {
	const root = render(
		'<table><thead><tr><th><button>Reference</button></th><th><button>Parcels</button></th></tr></thead><tbody><tr><td>C</td><td>1</td></tr><tr><td>A</td><td>3</td></tr><tr><td>B</td><td>2</td></tr></tbody></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const headers = requireValue(host.tHead?.rows[0])
	const sorter = createSorter(host)
	const mutations = createRecorder<readonly [readonly MutationRecord[]]>()
	const observer = new MutationObserver(mutations.handler)
	try {
		await userEvent.click(requireValue(headers.cells[0]?.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([original[1], original[2], original[0]])
		observer.observe(body, { childList: true })
		await userEvent.click(requireValue(headers.cells[1]?.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([original[0], original[2], original[1]])
		expect(headers.cells[0]?.hasAttribute('aria-sort')).toBe(false)
		expect(headers.cells[1]?.getAttribute('aria-sort')).toBe('ascending')
		expect(sorter.order).toEqual({ column: '1', direction: 'ascending' })
		expect(mutations.count).toBe(1)
		expect(mutations.calls[0]?.[0]).toHaveLength(4)
		mutations.clear()
		sorter.sort(1, 'ascending')
		await waitForDelay()
		expect(mutations.count).toBe(0)
	} finally {
		observer.disconnect()
		sorter.destroy()
		root.remove()
	}
})

it('orders mixed values transitively with a natural collator and stable ties', async () => {
	const root = render(
		'<div lang="en"><table><thead><tr><th><button>Value</button></th></tr></thead><tbody><tr><td>20</td></tr><tr><td>1f</td></tr><tr><td>1e3</td></tr><tr><td>1f</td></tr><tr><td></td></tr></tbody></table></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const sorter = createSorter(host)
	try {
		await userEvent.click(requireValue(host.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([
			original[4],
			original[2],
			original[1],
			original[3],
			original[0],
		])
		await userEvent.click(requireValue(host.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([
			original[0],
			original[1],
			original[3],
			original[2],
			original[4],
		])
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('uses the nearest language and keeps accents distinct', async () => {
	const root = render(
		'<div lang="sv"><table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>ä</td></tr><tr><td>z</td></tr><tr><td>a</td></tr></tbody></table></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const sorter = createSorter(host)
	try {
		await userEvent.click(requireValue(host.querySelector('button')))
		expect(Array.from(body.rows, (row) => row.textContent)).toEqual(['a', 'z', 'ä'])
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('takes data and datetime keys before visible text and ignores nested headers', async () => {
	const root = render(
		'<table><thead><tr><th><button>Parcels</button></th><th><button>Updated</button></th><th>Detail</th></tr></thead><tbody><tr><td><data value="10">One</data></td><td><time datetime="2026-10-08T08:00:00Z">Later</time></td><td><table><thead><tr><th aria-sort="descending"><button>Nested</button></th></tr></thead><tbody><tr><td>Nest</td></tr></tbody></table></td></tr><tr><td><data value="9">Twenty</data></td><td><time datetime="2026-10-08T09:00:00Z">Earlier</time></td><td>Other</td></tr></tbody></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const nested = requireValue(body.querySelector('table'))
	const nestedMarkup = nested.innerHTML
	const sorter = createSorter(host)
	try {
		await userEvent.click(requireValue(host.tHead?.rows[0]?.cells[0]?.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([original[1], original[0]])
		await userEvent.click(requireValue(host.tHead?.rows[0]?.cells[1]?.querySelector('button')))
		expect(Array.from(body.rows)).toEqual(original)
		await userEvent.click(requireValue(nested.querySelector('button')))
		expect(sorter.order).toEqual({ column: '1', direction: 'ascending' })
		expect(nested.innerHTML).toBe(nestedMarkup)
		sorter.destroy()
		expect(nested.innerHTML).toBe(nestedMarkup)
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('honors a canceled request and ignores clicks outside the header button', async () => {
	const root = render(
		'<table><thead><tr><th><button>Reference</button><a href="#">Help</a><span>Outside button</span></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const header = requireValue(host.tHead?.rows[0]?.cells[0])
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const events = createRecorder<readonly [SorterEventMap['sort']]>()
	const sorter = createSorter(host, { on: { sort: events.handler } })
	try {
		host.addEventListener(SORTER_EVENTS.sort, (event) => event.preventDefault(), { once: true })
		await userEvent.click(requireValue(header.querySelector('button')))
		expect(events.count).toBe(1)
		expect(sorter.order).toBeUndefined()
		expect(Array.from(body.rows)).toEqual(original)
		expect(header.hasAttribute('aria-sort')).toBe(false)
		await userEvent.click(requireValue(header.querySelector('span')))
		expect(events.count).toBe(1)
		expect(header.hasAttribute('tabindex')).toBe(false)
		expect(header.tabIndex).toBe(-1)
		await userEvent.click(requireValue(header.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([original[1], original[0]])
		host.addEventListener(SORTER_EVENTS.sort, (event) => event.preventDefault(), { once: true })
		sorter.sort(0)
		expect(sorter.order?.direction).toBe('ascending')
		expect(header.getAttribute('aria-sort')).toBe('ascending')
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('seeds an authored direction without redrawing and restores authored attributes on destroy', async () => {
	const root = render(
		'<table><thead><tr><th aria-sort="ascending"><button>Reference</button></th><th aria-sort="none"><button>Parcels</button></th><th aria-sort="other">Plain</th></tr></thead><tbody><tr><td>B</td><td>2</td><td>Other</td></tr><tr><td>A</td><td>1</td><td>Plain</td></tr></tbody></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const header = requireValue(host.tHead?.rows[0])
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const sorter = createSorter(host)
	try {
		await waitForDelay()
		expect(Array.from(body.rows)).toEqual(original)
		expect(sorter.order).toEqual({ column: '0', direction: 'ascending' })
		await userEvent.click(requireValue(header.cells[1]?.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([original[1], original[0]])
		expect(sorter.order).toEqual({ column: '1', direction: 'ascending' })
		sorter.destroy()
		expect(Array.from(header.cells, (cell) => cell.getAttribute('aria-sort'))).toEqual([
			'ascending',
			'none',
			'other',
		])
		expect(Array.from(body.rows)).toEqual([original[1], original[0]])
		await userEvent.click(requireValue(header.cells[0]?.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([original[1], original[0]])
		expect(() => sorter.sort(0, 'descending')).not.toThrow()
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('preserves focus in a moved body row and cancels a pending redraw on teardown', async () => {
	const root = render(
		'<table><thead><tr><th><button>Parcels</button></th></tr></thead><tbody><tr><td>2</td></tr><tr><td><data value="1">One</data><button>Row action</button></td></tr></tbody></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const focus = requireValue(body.querySelector('button'))
	const sorter = createSorter(host)
	try {
		await userEvent.click(focus)
		sorter.sort(0, 'ascending')
		await waitForCondition('the focused row moves', () => body.rows[1] === original[0])
		expect(document.activeElement).toBe(focus)
		sorter.sort(0, 'descending')
		sorter.destroy()
		await waitForDelay()
		expect(Array.from(body.rows)).toEqual([original[1], original[0]])
		expect(document.activeElement).toBe(focus)
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('ignores none and other as seeds and uses native Enter and Space activation', async () => {
	const root = render(
		'<table><thead><tr><th aria-sort="none"><button>Number</button></th><th aria-sort="other"><button>Name</button></th></tr><tr><th colspan="2">Second header row</th></tr></thead><tbody><tr><td>2</td><td>B</td></tr><tr><td>1</td><td>A</td></tr></tbody></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const header = requireValue(host.tHead?.rows[0]?.cells[0])
	const button = requireValue(header.querySelector('button'))
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const sorter = createSorter(host)
	try {
		expect(sorter.order).toBeUndefined()
		await userEvent.tab()
		expect(document.activeElement).toBe(button)
		await userEvent.keyboard('{Enter}')
		expect(Array.from(body.rows)).toEqual([original[1], original[0]])
		expect(header.getAttribute('aria-sort')).toBe('ascending')
		await userEvent.keyboard(' ')
		expect(Array.from(body.rows)).toEqual(original)
		expect(header.getAttribute('aria-sort')).toBe('descending')
		expect(host.tHead?.rows[1]?.textContent).toBe('Second header row')
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('stops a request whose event destroys the controller and refuses undeclared columns', () => {
	const root = render(
		'<table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
	)
	const host = requireValue(root.querySelector('table'))
	const sorter = createSorter(host)
	try {
		expect(() => sorter.sort(5, 'ascending')).toThrow(expect.objectContaining({ code: 'COLUMN' }))
		host.addEventListener(SORTER_EVENTS.sort, () => sorter.destroy(), { once: true })
		expect(() => sorter.sort(0, 'ascending')).not.toThrow()
		expect(sorter.destroyed).toBe(true)
		expect(sorter.order).toBeUndefined()
	} finally {
		sorter.destroy()
	}
})

it('reconciles inserted, removed, edited, and cleared cells while a term is set', async () => {
	const root = render(
		'<table><thead><tr><th><button>Parcels</button></th></tr></thead><tbody><tr><td>3</td></tr><tr><td><data value="1">One</data></td></tr></tbody></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const sorter = createSorter(host)
	try {
		await userEvent.click(requireValue(host.querySelector('button')))
		const added = body.insertRow()
		added.insertCell().textContent = '2'
		await waitForCondition('inserted row joins the sorted view', () => body.rows[1] === added)
		requireValue(original[0]?.cells[0]).firstChild?.replaceWith(document.createTextNode('0'))
		await waitForCondition('edited text reorders the row', () => body.rows[0] === original[0])
		requireValue(original[1]?.querySelector('data')).value = '4'
		await waitForCondition('data value reorders the row', () => body.rows[2] === original[1])
		requireValue(original[1]).remove()
		await waitForCondition('removed row stays removed', () => body.rows.length === 2)
		requireValue(added.cells[0]).textContent = ''
		await waitForCondition('cleared cell becomes absent', () => body.rows[0] === added)
		sorter.sort(0)
		await waitForCondition(
			'clear restores store order after live changes',
			() => body.rows[0] === original[0],
		)
		expect(Array.from(body.rows)).toEqual([original[0], added])
		requireValue(added.cells[0]).textContent = '-2'
		await waitForDelay()
		expect(Array.from(body.rows)).toEqual([original[0], added])
		await userEvent.click(requireValue(host.querySelector('button')))
		expect(Array.from(body.rows)).toEqual([added, original[0]])
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('observes character data and datetime changes without observing its own moves again', async () => {
	const root = render(
		'<table><thead><tr><th><button>Updated</button></th></tr></thead><tbody><tr><td><time datetime="2026-10-08">First</time></td></tr><tr><td>2026-10-09</td></tr></tbody></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const sorter = createSorter(host)
	try {
		await userEvent.click(requireValue(host.querySelector('button')))
		requireValue(body.querySelector('time')).dateTime = '2026-10-10'
		await waitForCondition('datetime moves the row', () => body.rows[1] === original[0])
		requireValue(original[1]?.cells[0]?.firstChild).nodeValue = '2026-10-11'
		await waitForCondition('character data moves the row', () => body.rows[0] === original[0])
		sorter.sort(0)
		await waitForDelay()
		expect(Array.from(body.rows)).toEqual(original)
	} finally {
		sorter.destroy()
		root.remove()
	}
})

it('reports a refused live value through the error hook and recovers on a valid edit', async () => {
	const root = render(
		'<table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const body = requireValue(host.tBodies[0])
	const original = Array.from(body.rows)
	const errors = createRecorder<readonly [unknown, string]>()
	const sorter = createSorter(host, {
		error: (error, event) => {
			errors.handler(error, event)
			throw new Error('A failing error consumer')
		},
	})
	try {
		await userEvent.click(requireValue(host.querySelector('button')))
		requireValue(original[0]?.cells[0]).textContent = 'x'.repeat(STRING_LIMIT + 1)
		await waitForCondition('the table reports the refused cell', () => errors.count === 1)
		expect(errors.calls[0]?.[0]).toMatchObject({ code: 'CELL' })
		expect(errors.calls[0]?.[1]).toBe('write')
		requireValue(original[0]?.cells[0]).textContent = '0'
		await waitForCondition('a valid edit recovers the view', () => body.rows[0] === original[0])
	} finally {
		sorter.destroy()
		root.remove()
	}
})
