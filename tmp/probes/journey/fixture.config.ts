import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { loadConfigFromFile } from 'vite'

const source = process.env.JOURNEY_FIXTURE_CONFIG
const loaded =
	source === undefined
		? undefined
		: await loadConfigFromFile(
				{ command: 'serve', mode: 'test' },
				source,
				process.cwd(),
				'silent',
				undefined,
				'runner',
			)
if (source !== undefined && !loaded?.config.test?.projects)
	throw new Error('Real wrapper fixture bridge could not load its projects')
const actual = await Promise.all(
	(loaded?.config.test?.projects ?? []).map(async (entry) => {
		const project =
			typeof entry === 'function' ? await entry({ command: 'serve', mode: 'test' }) : await entry
		if (typeof project === 'string')
			throw new Error('Real wrapper fixture bridge requires inline projects')
		return project.test
	}),
)
const projects = ['light-1280', 'dark-1280', 'light-390', 'dark-390'].map((variant) => {
	if (source !== undefined) {
		const project = actual.find(
			(entry) =>
				(typeof entry?.name === 'string' ? entry.name : entry?.name?.label) ===
				`journey:${variant}`,
		)
		if (project?.tags === undefined)
			throw new Error(`Real wrapper fixture bridge found no declared journey:${variant} with tags`)
		return { variant, name: project.name, tags: project.tags }
	}
	return {
		variant,
		name:
			process.env.JOURNEY_FIXTURE_NAME === 'labeled'
				? { label: `journey:${variant}`, color: 'green' }
				: process.env.JOURNEY_FIXTURE_NAME === 'unsupported'
					? { label: 42 }
					: `journey:${variant}`,
		tags: [
			'owner:reference',
			'owner:reference:forms',
			'owner:reference:forms:select',
			'owner:reference:content',
			'owner:reference:content:tables',
			'owner:pages',
			'owner:pages:mail',
			'owner:examples',
			'owner:examples:board',
			'owner:examples:files',
			'owner:shell',
			'owner:shell:header',
			'reference',
			'reference:forms',
			'reference:content',
			'pages',
			'pages:mail',
			'examples',
			'examples:board',
			'examples:files',
			'shell',
			'shell:header',
		].map((tag) => ({ name: tag })),
	}
})

export default {
	test: {
		projects: projects.map(({ variant, name, tags }) => () => ({
			test: {
				name,
				tags,
				provide: {
					directory: resolve('tmp/captures/states'),
					record: `tmp/captures/states/runs/direct-${randomUUID()}/${variant}.json`,
					inputs: ['src/**', 'behavior/**', 'fixture with spaces.config.ts'],
					variants: ['light-1280', 'dark-1280', 'light-390', 'dark-390'].map((entry) => ({
						name: entry,
					})),
				},
			},
		})),
	},
}
