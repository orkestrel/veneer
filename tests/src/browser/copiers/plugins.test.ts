import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import {
	COPIER_EVENTS,
	createBootstrapPlugins,
	createCopier,
	createCopierPlugin,
	createVeneer,
	Registry,
} from '@src/browser'
import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

it('routes the native command to its host only when composed', async () => {
	const root = render(
		'<button type="button" commandfor="copy-host" command="--copy">Copy</button><pre id="copy-host">  command text  </pre><textarea aria-label="Paste command"></textarea>',
	)
	document.body.append(root)
	const button = requireValue(root.querySelector('button'))
	const host = requireValue(root.querySelector('pre'))
	const paste = requireValue(root.querySelector('textarea'))
	const commands = createRecorder<readonly [CommandEvent]>()
	const results = createRecorder<readonly [Event]>()
	host.addEventListener('command', (event) => {
		if (event instanceof CommandEvent) commands.handler(event)
	})
	host.addEventListener(COPIER_EVENTS.result, results.handler)
	const bootstrap = createVeneer(root, { plugins: createBootstrapPlugins() })
	try {
		await userEvent.click(button)
		expect(commands.count).toBe(1)
		expect(commands.calls[0]?.[0].command).toBe('--copy')
		expect(commands.calls[0]?.[0].source).toBe(button)
		expect(results.count).toBe(0)
		expect(new Registry(document).component(createCopierPlugin(), host)).toBeUndefined()
	} finally {
		bootstrap.destroy()
	}
	const scope = createVeneer(root, { plugins: [createCopierPlugin()] })
	try {
		await userEvent.click(button)
		await waitForCondition('copy result arrives', () => results.count === 1)
		expect(results.count).toBe(1)
		await userEvent.click(paste)
		await userEvent.keyboard('{Control>}v{/Control}')
		expect(paste.value).toBe('command text')
		const copier = createCopier(host)
		expect(copier.element).toBe(host)
		scope.destroy()
		expect(copier.destroyed).toBe(true)
	} finally {
		scope.destroy()
		root.remove()
	}
})

it('ignores other commands and keeps a nested blank scope inert', async () => {
	const root = render(
		'<div><button type="button" commandfor="nested-copy" command="--copy">Nested copy</button><pre id="nested-copy">nested</pre></div><button type="button" commandfor="other-command" command="--other">Other command</button><pre id="other-command">other</pre>',
	)
	document.body.append(root)
	const scope = createVeneer(root, { plugins: [createCopierPlugin()] })
	const nested = createVeneer(requireValue(root.querySelector('div')))
	const copies = createRecorder<readonly [Event]>()
	root.addEventListener(COPIER_EVENTS.copy, copies.handler)
	try {
		for (const button of root.querySelectorAll('button')) await userEvent.click(button)
		expect(copies.count).toBe(0)
		const other = requireValue(root.querySelector<HTMLElement>('#other-command'))
		expect(new Registry(document).component(createCopierPlugin(), other)).toBeUndefined()
	} finally {
		nested.destroy()
		scope.destroy()
		root.remove()
	}
})
