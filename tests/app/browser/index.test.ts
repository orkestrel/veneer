import * as entry from '@app/browser'
import { describe, expect, it } from 'vitest'

describe('app browser entry', () => {
	it('exports the showcase constants, templates, helpers, factories, and entity', () => {
		expect(Object.keys(entry)).toStrictEqual([
			'BREAKPOINTS',
			'DIALOG_STATUS',
			'ENGINE_ROWS',
			'ENGINE_SECTION',
			'FACES',
			'FRAGMENTS',
			'GROUPS',
			'ICONS',
			'OWNERSHIP',
			'SECTIONS',
			'SPECIMEN_IMAGE',
			'Showcase',
			'TAILWIND_CLASSES',
			'THEMES',
			'TITLE',
			'buildElement',
			'collectFamilies',
			'collectMatrix',
			'collectNames',
			'createChoices',
			'createContents',
			'createEngineTable',
			'createFigure',
			'createIcon',
			'createMatrix',
			'createSection',
			'createShell',
			'createSpecimen',
			'describeState',
			'matchOwner',
			'parseUtility',
			'renderPattern',
		])
	})
})
