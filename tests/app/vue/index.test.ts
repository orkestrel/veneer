import * as entry from '@app/vue'
import { describe, expect, it } from 'vitest'
import * as constants from '../../../app/vue/constants.js'
import * as helpers from '../../../app/vue/helpers.js'

describe('app vue entry', () => {
	it('exports the constants and the helpers and nothing else at run time', () => {
		expect(Object.keys(entry).toSorted()).toStrictEqual(
			[...Object.keys(constants), ...Object.keys(helpers)].toSorted(),
		)
	})
})
