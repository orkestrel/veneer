import {
	buildMember,
	collectFeedback,
	computeCard,
	describeMembers,
	extractShapes,
	matchesName,
	memberToRow,
	placeTasks,
} from '@app/vue'
import { requireValue } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'
import { ICONS, MEMBERS, TASKS } from '../../../app/vue/constants.js'

describe('app vue helpers', () => {
	it('extracts the shapes of a glyph and leaves its svg tags', () => {
		expect(ICONS['plus-lg']).toContain('<svg')
		expect(extractShapes('plus-lg')).toMatch(/^<path[^>]*\/>$/u)
	})

	it('projects a member to the cells the grid declares', () => {
		expect(memberToRow(requireValue(MEMBERS[0]))).toStrictEqual({
			card: '1042',
			name: 'Amara Okafor',
			email: 'amara@fernhall.example',
			plan: 'family',
		})
	})

	it('builds a member from trimmed values and reads an unknown plan as the first', () => {
		expect(
			buildMember('1061', { name: ' Hana ', email: ' hana@fernhall.example ', plan: 'patron' }),
		).toStrictEqual({
			card: '1061',
			name: 'Hana',
			email: 'hana@fernhall.example',
			plan: 'patron',
		})
		expect(buildMember('1061', { plan: 'gold' })).toStrictEqual({
			card: '1061',
			name: '',
			email: '',
			plan: 'basic',
		})
	})

	it('computes a card one past the highest, whatever the order', () => {
		expect(computeCard(MEMBERS.toReversed())).toBe('1061')
		expect(computeCard([])).toBe('1001')
	})

	it('matches the words of a search in any case and refuses other operators', () => {
		expect(
			matchesName('Amara Okafor', { column: 'name', operator: 'contains', text: ' OKA' }),
		).toBe(true)
		expect(matchesName('Bruno Silva', { column: 'name', operator: 'contains', text: 'oka' })).toBe(
			false,
		)
		expect(matchesName('Amara', { column: 'name', operator: 'equals', value: 'Amara' })).toBe(false)
	})

	it('describes one member and any other count', () => {
		expect([0, 1, 2].map((count) => describeMembers(count))).toStrictEqual([
			'0 members',
			'1 member',
			'2 members',
		])
	})

	it('collects the refusal of each field by name', () => {
		const form = document.createElement('form')
		form.innerHTML = '<p data-desk-feedback="name"></p><p data-desk-feedback="email"></p><p></p>'
		const feedback = collectFeedback(form)
		expect([...feedback.keys()]).toStrictEqual(['name', 'email'])
		expect(feedback.get('email')).toBe(form.children[1])
	})

	it('places tasks among the ones that stay and leaves the first order alone', () => {
		expect(placeTasks(TASKS, ['open'], 2).map(({ id }) => id)).toStrictEqual([
			'drills',
			'cards',
			'open',
			'ladder',
			'till',
		])
		expect(placeTasks(TASKS, ['till', 'cards'], 0).map(({ id }) => id)).toStrictEqual([
			'cards',
			'till',
			'open',
			'drills',
			'ladder',
		])
		expect(TASKS[0]?.id).toBe('open')
	})
})
