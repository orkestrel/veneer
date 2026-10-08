import { STRING_LIMIT } from '@orkestrel/table'
import { requireValue, waitForDelay } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { createBootstrapPlugins, createSorterPlugin, createVeneer, Registry } from '@src/browser'
import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

it('boots marked tables and discovers inserted hosts on their first real click', async () => {
	const root = render(
		'<table class="table table-striped table-hover" data-vn-sort><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table><table class="table"><thead><tr><th><button>Plain</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
	)
	document.body.append(root)
	const plugin = createSorterPlugin()
	const registry = new Registry(document)
	const host = requireValue(root.querySelector('table'))
	const plain = requireValue(root.querySelector<HTMLTableElement>('table:not([data-vn-sort])'))
	const scope = createVeneer(root, { plugins: [plugin] })
	try {
		expect(registry.component(plugin, host)).toBeDefined()
		expect(registry.component(plugin, plain)).toBeUndefined()
		const added = host.cloneNode(true)
		root.append(added)
		expect(added).toBeInstanceOf(HTMLTableElement)
		if (!(added instanceof HTMLTableElement)) throw new Error('The table clone is not a table')
		await waitForDelay()
		expect(registry.component(plugin, added)).toBeUndefined()
		await userEvent.click(requireValue(added.querySelector('button')))
		expect(registry.component(plugin, added)?.order).toEqual({
			column: '0',
			direction: 'ascending',
		})
		expect(Array.from(requireValue(added.tBodies[0]).rows, (row) => row.textContent)).toEqual([
			'A',
			'B',
		])
		await userEvent.click(requireValue(plain.querySelector('button')))
		expect(registry.component(plugin, plain)).toBeUndefined()
		scope.destroy()
		expect(registry.component(plugin, host)).toBeUndefined()
		expect(registry.component(plugin, added)).toBeUndefined()
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('skips refused structures and package cells while binding the valid table', async () => {
	const root = render('<div></div>')
	document.body.append(root)
	const hosts: HTMLTableElement[] = []
	for (const markup of [
		'<thead><tr><th><button>Bodies</button></th></tr></thead><tbody></tbody><tbody></tbody>',
		'<thead><tr><th colspan="2"><button>Header span</button></th></tr></thead><tbody></tbody>',
		'<thead><tr><th><button>Body span</button></th></tr></thead><tbody><tr><td rowspan="2">Span</td></tr></tbody>',
		`<thead><tr><th><button>Long cell</button></th></tr></thead><tbody><tr><td>${'x'.repeat(STRING_LIMIT + 1)}</td></tr></tbody>`,
		'<thead><tr><th><button>Valid</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody>',
	]) {
		const host = document.createElement('table')
		host.className = 'table'
		host.setAttribute('data-vn-sort', '')
		host.innerHTML = markup
		root.append(host)
		hosts.push(host)
	}
	const plugin = createSorterPlugin()
	const registry = new Registry(document)
	const scope = createVeneer(root, { plugins: [plugin] })
	try {
		for (const host of hosts.slice(0, -1)) {
			expect(registry.component(plugin, host)).toBeUndefined()
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(registry.component(plugin, host)).toBeUndefined()
		}
		const valid = requireValue(hosts.at(-1))
		expect(registry.component(plugin, valid)).toBeDefined()
		await userEvent.click(requireValue(valid.querySelector('button')))
		expect(registry.component(plugin, valid)?.order?.direction).toBe('ascending')
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('leaves Bootstrap-only pages and nested blank scopes unbound', async () => {
	const root = render(
		'<div><table class="table" data-vn-sort><thead><tr><th><button>Value</button></th></tr></thead><tbody><tr><td>2</td></tr><tr><td>1</td></tr></tbody></table></div>',
	)
	document.body.append(root)
	const host = requireValue(root.querySelector('table'))
	const registry = new Registry(document)
	const plugin = createSorterPlugin()
	const bootstrap = createVeneer(root, { plugins: createBootstrapPlugins() })
	try {
		await userEvent.click(requireValue(host.querySelector('button')))
		expect(registry.component(plugin, host)).toBeUndefined()
		bootstrap.destroy()
		const nested = createVeneer(requireValue(root.querySelector('div')))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(registry.component(plugin, host)).toBeUndefined()
		} finally {
			scope.destroy()
			nested.destroy()
		}
	} finally {
		bootstrap.destroy()
		root.remove()
	}
})
