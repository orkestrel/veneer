// Runs inside the packed consumer so every package import resolves from that install.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from 'tailwindcss'

const request: unknown = JSON.parse(readFileSync(resolve('recipe-request.json'), 'utf8'))
if (
	typeof request !== 'object' ||
	request === null ||
	!('input' in request) ||
	typeof request.input !== 'string' ||
	!('sheet' in request) ||
	typeof request.sheet !== 'string' ||
	!('candidates' in request) ||
	!Array.isArray(request.candidates) ||
	!request.candidates.every((name: unknown) => typeof name === 'string')
)
	throw new Error('Malformed packed recipe request')

const sheet = fileURLToPath(import.meta.resolve('@orkestrel/veneer/tailwindcss'))
if (createHash('sha256').update(readFileSync(sheet)).digest('hex') !== request.sheet)
	throw new Error('Packed recipe sheet digest does not match')
const compiler = await compile(request.input, {
	base: process.cwd(),
	loadStylesheet: async (id, base) => {
		const path =
			id === '@orkestrel/veneer/tailwindcss' ||
			id === 'tailwindcss' ||
			id.startsWith('tailwindcss/')
				? fileURLToPath(import.meta.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id))
				: resolve(base, id)
		return { path, base: dirname(path), content: readFileSync(path, 'utf8') }
	},
})
process.stdout.write(compiler.build(request.candidates))
