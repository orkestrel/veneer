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
			'FLUID_TEMPLATES',
			'FRAGMENTS',
			'GROUPS',
			'ICONS',
			'NAMED_TEMPLATES',
			'NATIVE_GROUP',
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
			'createClassList',
			'createContents',
			'createEngineTable',
			'createFigure',
			'createIcon',
			'createMatrix',
			'createSection',
			'createShape',
			'createShell',
			'createSpecimen',
			'describeState',
			'matchOwner',
			'parseUtility',
			'renderPattern',
			'selectSurface',
		])
	})
})
