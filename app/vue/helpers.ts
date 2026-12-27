import type { FormValues } from '@orkestrel/form'
import type { GridCell, GridFilter, GridRow } from '@orkestrel/table'
import type { IconName, Member, Task } from './types.js'
import { ICONS, PLANS } from './constants.js'

/**
 * Extracts the shapes inside a glyph's `svg` element.
 *
 * @param name - Glyph to read.
 * @returns The markup between the tags of the file.
 * @example
 * ```ts
 * extractShapes('plus-lg').includes('<path') // true
 * ```
 */
export function extractShapes(name: IconName): string {
	return ICONS[name].replace(/^<svg[^>]*>|<\/svg>\s*$/gu, '').trim()
}

/**
 * Projects a member to the row the grid holds.
 *
 * @param member - Member to project.
 * @returns The cells of the declared columns.
 * @example
 * ```ts
 * memberToRow({ card: '1042', name: 'Amara', email: 'amara@fernhall.example', plan: 'basic' }).card // '1042'
 * ```
 */
export function memberToRow({ card, name, email, plan }: Member): GridRow {
	return { card, name, email, plan }
}

/**
 * Builds a member from the values of a submitted form.
 *
 * @param card - Number of the member's card.
 * @param values - Values the form accepted.
 * @returns The member, on the first plan where the values name none.
 * @example
 * ```ts
 * buildMember('1061', { name: ' Hana ', email: 'hana@fernhall.example', plan: 'patron' }).name // 'Hana'
 * ```
 */
export function buildMember(card: string, values: FormValues): Member {
	return {
		card,
		name: String(values.name ?? '').trim(),
		email: String(values.email ?? '').trim(),
		plan: PLANS.find(({ value }) => value === values.plan)?.value ?? 'basic',
	}
}

/**
 * Computes the number of the next card.
 *
 * @param members - Members that hold a card.
 * @returns One more than the highest number.
 * @example
 * ```ts
 * computeCard([]) // '1001'
 * ```
 */
export function computeCard(members: readonly Member[]): string {
	return String(Math.max(1000, ...members.map(({ card }) => Number(card))) + 1)
}

/**
 * Checks whether a name holds the words of a search, whatever their case.
 *
 * @param cell - Name in the row.
 * @param filter - Filter that carries the words.
 * @returns True if the name holds the words; false otherwise.
 * @example
 * ```ts
 * matchesName('Amara Okafor', { column: 'name', operator: 'contains', text: 'oka' }) // true
 * ```
 */
export function matchesName(cell: GridCell | undefined, filter: GridFilter): boolean {
	return (
		filter.operator === 'contains' &&
		String(cell ?? '')
			.toLowerCase()
			.includes(filter.text.trim().toLowerCase())
	)
}

/**
 * Describes how many members the table shows.
 *
 * @param count - Members in view.
 * @returns The count with its noun.
 * @example
 * ```ts
 * describeMembers(1) // '1 member'
 * ```
 */
export function describeMembers(count: number): string {
	return `${count} ${count === 1 ? 'member' : 'members'}`
}

/**
 * Collects the elements that show the refusal of each field.
 *
 * @param form - Form that holds them, each under `data-desk-feedback` with the name of its field.
 * @returns The elements by field name.
 * @example
 * ```ts
 * collectFeedback(form).get('name')
 * ```
 */
export function collectFeedback(form: HTMLFormElement): ReadonlyMap<string, HTMLElement> {
	return new Map(
		Array.from(form.querySelectorAll<HTMLElement>('[data-desk-feedback]'), (element) => [
			element.dataset.deskFeedback ?? '',
			element,
		]),
	)
}

/**
 * Places tasks at a position among the others.
 *
 * @param tasks - Tasks in their present order.
 * @param ids - Tasks to move, by id.
 * @param position - Zero-based place among the tasks that stay.
 * @returns The tasks in the next order.
 * @example
 * ```ts
 * placeTasks([{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], ['b'], 0)[0]?.id // 'b'
 * ```
 */
export function placeTasks(
	tasks: readonly Task[],
	ids: readonly string[],
	position: number,
): readonly Task[] {
	const moved = tasks.filter(({ id }) => ids.includes(id))
	return tasks.filter(({ id }) => !ids.includes(id)).toSpliced(position, 0, ...moved)
}
