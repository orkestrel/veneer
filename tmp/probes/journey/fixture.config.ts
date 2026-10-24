export default {
	test: {
		projects: ['light-1280', 'dark-1280', 'light-390', 'dark-390'].map((name) => () => ({
			test: {
				name:
					process.env.JOURNEY_FIXTURE_NAME === 'labeled'
						? { label: `journey:${name}`, color: 'green' }
						: process.env.JOURNEY_FIXTURE_NAME === 'unsupported'
							? { label: 42 }
							: `journey:${name}`,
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
					'owner:shell',
					'owner:shell:header',
					'reference',
					'reference:forms',
					'reference:content',
					'pages',
					'pages:mail',
					'examples',
					'examples:board',
					'shell',
					'shell:header',
				].map((tag) => ({ name: tag })),
				provide: {
					variants: ['light-1280', 'dark-1280', 'light-390', 'dark-390'].map((variant) => ({
						name: variant,
					})),
				},
			},
		})),
	},
}
