import { render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import {
	SHOWCASE_FIELD_DEPARTURES,
	SHOWCASE_FIELD_FACTS,
	auditShowcaseFields,
	collectShowcaseFields,
	matchesAutofillToken,
	mountShowcaseForFields,
} from '../../setupBrowser.js'

describe('showcase field matrix audit', () => {
	it('fails for a planted select of 3 options in a form, an unstated field, orphan facts, and a stale accepted departure', () => {
		const root = render(`
			<form>
				<label for="planted-service">Service level</label>
				<select id="planted-service" name="service" class="form-select" autocomplete="off">
					<option value="standard">Standard</option>
					<option value="express">Express</option>
					<option value="overnight">Overnight</option>
				</select>
				<label for="planted-extra">Extra note</label>
				<input id="planted-extra" name="extra" type="text" class="form-control" autocomplete="off" />
				<label for="planted-clean">Account</label>
				<input id="planted-clean" name="account" type="text" class="form-control" autocomplete="off" />
			</form>
		`)
		try {
			const observed = collectShowcaseFields('planted', root)
			const audit = auditShowcaseFields(
				observed,
				{
					planted: {
						service: { answer: 'choice', own: false },
						account: { answer: 'text', own: false },
						phantom: { answer: 'text', own: false },
					},
				},
				[
					{
						line: 'planted | account | inputs-1 | type=text | <absent>',
						state: 'ruled',
						cause: 'page',
						reason: 'Planted departure that no longer departs.',
					},
				],
			)
			expect(audit.unexpected).toEqual([
				'planted | service | inputs-68 | control=radios | select',
				'planted | service | fields-22 | task=Pick one of a few | Choose one of a short list',
				'planted | service | inputs-68 | type=radio | <absent>',
			])
			expect(audit.unstated).toEqual(['planted | extra'])
			expect(audit.orphan).toEqual(['planted | phantom'])
			expect(audit.stale).toEqual(['planted | account | inputs-1 | type=text | <absent>'])
		} finally {
			root.remove()
		}
	})

	it('reads an intake file input, a tagger host, a one-time code input, a calendar carrier, and split table checkboxes', () => {
		const root = render(`
			<form>
				<div data-vn-intake="probe-papers" data-vn-attach>
					<label for="probe-papers">Papers</label>
					<input id="probe-papers" name="papers" type="file" class="d-none" tabindex="-1" multiple />
					<ul data-vn-files></ul>
				</div>
				<div data-vn-tagger>
					<label for="probe-tags">Recipients</label>
					<select id="probe-tags" name="tags" multiple autocomplete="off" hidden></select>
					<div class="form-control tags">
						<ul data-vn-tokens></ul>
						<input class="tags-input" type="text" inputmode="email" role="combobox" autocomplete="off" />
					</div>
					<div class="dropdown-menu" popover="manual">
						<div role="listbox">
							<div role="option" data-vn-value="a@example.test">Alice</div>
						</div>
					</div>
				</div>
				<label for="probe-code">Code from the message</label>
				<input
					id="probe-code"
					name="code"
					type="text"
					class="form-control form-control-code"
					inputmode="numeric"
					autocomplete="one-time-code"
				/>
				<div id="probe-calendar" data-vn-calendar data-vn-calendar-ranged aria-label="Window"></div>
				<input type="hidden" name="window" />
				<table>
					<tbody>
						<tr>
							<td><label><input type="checkbox" name="alerts" value="a" /><span>Arrivals by email</span></label></td>
							<td><label><input type="checkbox" name="alerts" value="b" autocomplete="off" /><span>Delays by email</span></label></td>
						</tr>
					</tbody>
				</table>
			</form>
		`)
		try {
			const observed = collectShowcaseFields('probe', root)
			expect(observed.map((entry) => entry.field)).toEqual([
				'papers',
				'tags',
				'code',
				'window',
				'Arrivals by email',
				'Delays by email',
			])
			const audit = auditShowcaseFields(
				observed,
				{
					probe: {
						papers: { answer: 'files', screened: true },
						tags: { answer: 'emails' },
						code: { answer: 'code' },
						window: { answer: 'date', paired: true, marked: true, own: false },
						'Arrivals by email': { answer: 'flag', place: 'cell' },
						'Delays by email': { answer: 'flag', place: 'cell' },
					},
				},
				[],
			)
			expect(audit.departures).toEqual([
				'probe | Delays by email | inputs-23 | autocomplete=<absent> | off',
			])
			expect(audit.unstated).toEqual([])
			expect(audit.orphan).toEqual([])
			expect(matchesAutofillToken('organization')).toBe(true)
			expect(matchesAutofillToken('shipping street-address')).toBe(true)
			expect(matchesAutofillToken('off')).toBe(false)
			expect(matchesAutofillToken(undefined)).toBe(false)
		} finally {
			root.remove()
		}
	})

	it('matches every field across EXAMPLE_SECTIONS and PAGE_SECTIONS against inputs.md and fields.md', async () => {
		const started = performance.now()
		const mounted = await mountShowcaseForFields()
		try {
			const audit = auditShowcaseFields(
				mounted.observed,
				SHOWCASE_FIELD_FACTS,
				SHOWCASE_FIELD_DEPARTURES,
			)
			const elapsed = Math.round(performance.now() - started)
			expect(elapsed).toBeLessThan(60_000)
			expect(audit.observed.length).toBe(148)
			expect(audit.unstated).toEqual([])
			expect(audit.orphan).toEqual([])
			expect(audit.stale).toEqual([])
			expect(audit.unexpected).toEqual([])
		} finally {
			mounted.destroy()
		}
	})
})
