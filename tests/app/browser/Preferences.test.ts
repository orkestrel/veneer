import { removeDatabase } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { Preferences } from '../../../app/browser/Preferences.js'
import { writePreferenceFixture } from '../../setupBrowser.js'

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
			await removeDatabase(name)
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
			await removeDatabase(name)
		}
	})
})
