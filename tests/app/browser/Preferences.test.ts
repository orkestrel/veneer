import type { PreferenceWrite } from '../../../app/browser/types.js'
import { describe, expect, it } from 'vitest'
import { Preferences } from '../../../app/browser/Preferences.js'
import {
	deletePreferenceFixture,
	holdPreferenceFixture,
	openPreferenceFixture,
	writePreferenceFixture,
} from '../../setupBrowser.js'

describe('Preferences', () => {
	it('commits validated snapshots across connections and refuses stale revisions', async () => {
		const name = `preferences-${crypto.randomUUID()}`
		const first = new Preferences(name)
		const second = new Preferences(name)
		try {
			expect(await first.read()).toBeUndefined()
			const saved = await first.save({
				id: 'workspace',
				revision: undefined,
				values: {
					name: 'Delivery',
					email: 'team@example.com',
					summary: 'Ready',
					cadence: 'weekly',
					notifications: ['mentions'],
				},
			})
			expect(saved.revision).toBe(1)
			expect(await second.read()).toEqual(saved)
			const updated = await second.save({
				id: 'workspace',
				revision: 1,
				values: { ...saved.values, name: 'Release' },
			})
			expect(updated.revision).toBe(2)
			await expect(
				first.save({ id: 'workspace', revision: 1, values: saved.values }),
			).rejects.toMatchObject({ code: 'conflict' })
			expect((await first.read())?.values.name).toBe('Release')
			await expect(first.recover()).rejects.toMatchObject({ code: 'conflict' })
		} finally {
			first.destroy()
			second.destroy()
			await deletePreferenceFixture(name)
		}
	})

	it('retains malformed data until explicit recovery and validates every field', async () => {
		const name = `preferences-${crypto.randomUUID()}`
		const preferences = new Preferences(name)
		try {
			for (const raw of [
				{ id: 'workspace', version: 2, revision: 1, values: {} },
				{ id: 'workspace', version: 1, revision: -1, values: {} },
				{
					id: 'workspace',
					version: 1,
					revision: 1,
					values: { name: 'x', email: 'bad', summary: '', cadence: 'weekly', notifications: [] },
				},
				{
					id: 'workspace',
					version: 1,
					revision: 1,
					values: {
						name: 'x',
						email: 'a@b.com',
						summary: '',
						cadence: 'unknown',
						notifications: [],
					},
				},
			]) {
				await writePreferenceFixture(name, raw)
				await expect(preferences.read()).rejects.toMatchObject({ code: 'invalid' })
				await expect(preferences.read()).rejects.toMatchObject({ code: 'invalid' })
			}
			await preferences.recover()
			expect(await preferences.read()).toBeUndefined()
			await expect(
				preferences.save({ id: 'workspace', revision: undefined, values: {} }),
			).rejects.toMatchObject({ code: 'invalid' })
		} finally {
			preferences.destroy()
			await deletePreferenceFixture(name)
		}
	})

	it('does not complete behind a real lock and aborts without writing', async () => {
		const name = `preferences-${crypto.randomUUID()}`
		const preferences = new Preferences(name)
		await preferences.read()
		const block = await holdPreferenceFixture(name)
		const controller = new AbortController()
		try {
			const saving = preferences.save(
				{
					id: 'workspace',
					revision: undefined,
					values: {
						name: 'Pending',
						email: 'team@example.com',
						summary: '',
						cadence: 'daily',
						notifications: [],
					},
				},
				controller.signal,
			)
			const refusal = saving.catch((error: unknown) => error)
			controller.abort()
			block.release()
			await block.done
			expect(await refusal).toMatchObject({ code: 'canceled' })
			expect(await preferences.read()).toBeUndefined()
		} finally {
			block.release()
			await block.done
			preferences.destroy()
			await deletePreferenceFixture(name)
		}
	})

	it('reports a real write failure and permits retry after the database is repaired', async () => {
		const name = `preferences-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(name, 'foreign')
		foreign.close()
		const preferences = new Preferences(name)
		const input = {
			id: 'workspace',
			revision: undefined,
			values: {
				name: 'Retry',
				email: 'team@example.com',
				summary: '',
				cadence: 'weekly',
				notifications: [],
			},
		} satisfies PreferenceWrite
		try {
			await expect(preferences.save(input)).rejects.toMatchObject({ name: 'DataError' })
			await deletePreferenceFixture(name)
			expect((await preferences.save(input)).values.name).toBe('Retry')
		} finally {
			preferences.destroy()
			await deletePreferenceFixture(name)
		}
	})

	it('teardown aborts queued saves and permanently refuses further work', async () => {
		const name = `preferences-${crypto.randomUUID()}`
		const preferences = new Preferences(name)
		await preferences.read()
		const block = await holdPreferenceFixture(name)
		try {
			const saving = preferences.save({
				id: 'workspace',
				revision: undefined,
				values: {
					name: 'Abandoned',
					email: 'team@example.com',
					summary: '',
					cadence: 'weekly',
					notifications: [],
				},
			})
			const refusal = saving.catch((error: unknown) => error)
			preferences.destroy()
			block.release()
			await block.done
			expect(await refusal).toMatchObject({ code: 'destroyed' })
			await expect(preferences.read()).rejects.toMatchObject({ code: 'destroyed' })
			expect(preferences.destroyed).toBe(true)
		} finally {
			block.release()
			await block.done
			preferences.destroy()
			await deletePreferenceFixture(name)
		}
	})
})
