import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, it } from 'vitest'
import { loadSheet, readSheet } from './setupServer.js'

it('readSheet reads the full sheet on every call', async ({ bench }) => {
	const fullSheet = createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css')
	expect(readSheet(fullSheet, 'npm ci')).toBe(readFileSync(fullSheet, 'utf8'))
	await bench('readSheet', {}, () => {
		readSheet(fullSheet, 'npm ci')
	}).run()
})

it('loadSheet returns the cached full sheet', async ({ bench }) => {
	const fullSheet = createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css')
	expect(loadSheet(fullSheet, 'npm ci')).toBe(readFileSync(fullSheet, 'utf8'))
	await bench('loadSheet', {}, () => {
		loadSheet(fullSheet, 'npm ci')
	}).run()
})
