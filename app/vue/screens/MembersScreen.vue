<script setup lang="ts">
import type { Draft, Member, MemberHandler, ReceiptHandler } from '../types.js'
import { createGrid } from '@orkestrel/table'
import { createVeneerTable, VENEER_TABLE_EVENTS } from '@src/browser'
import { useEngine, useEngineValue } from '@src/vue'
import { nextTick, onScopeDispose, shallowRef, useTemplateRef } from 'vue'
import DeskIcon from '../components/DeskIcon.vue'
import MemberDialog from '../components/MemberDialog.vue'
import MemberRow from '../components/MemberRow.vue'
import { MEMBER_GRID, PLANS } from '../constants.js'
import { describeMembers, matchesName, memberToRow } from '../helpers.js'

const props = defineProps<{
	readonly members: readonly Member[]
	readonly next: string
	readonly save: MemberHandler
	readonly remove: MemberHandler
	readonly write: MemberHandler
	readonly report: ReceiptHandler
}>()

const card = useTemplateRef<HTMLDivElement>('card')
const host = useTemplateRef<HTMLTableElement>('host')
const adder = useTemplateRef<HTMLButtonElement>('adder')
const search = useTemplateRef<HTMLInputElement>('search')
const draft = shallowRef<Draft>()
const grid = createGrid(MEMBER_GRID, { matchers: { name: matchesName } })
grid.sort.set({ column: 'name', direction: 'ascending' })

// The table reads its rows again each time the screen returns; the order and the search stay.
const table = useEngine(host, (element) => {
	grid.rows.remove()
	grid.rows.add(props.members.map(memberToRow))
	return createVeneerTable(element, grid, {
		...(card.value === null ? {} : { binding: { scope: card.value } }),
		on: { error: (event) => reportError(event.detail.error) },
	})
})
const count = useEngineValue(table, [VENEER_TABLE_EVENTS.render], (engine) => engine.document.count)
const filtered = useEngineValue(
	table,
	[VENEER_TABLE_EVENTS.render],
	(engine) => engine.document.filter.filter('name') !== undefined,
)

onScopeDispose(() => grid.destroy())

function clear(): void {
	grid.filter.remove('name')
	search.value?.focus()
}

function invite(): void {
	draft.value = { member: undefined, opener: adder.value ?? undefined }
}

function edit(member: Member, opener: HTMLElement): void {
	draft.value = { member, opener }
}

function accept(member: Member): void {
	props.save(member)
	props.report(
		draft.value?.member === undefined
			? `${member.name} has a card.`
			: `${member.name} is up to date.`,
	)
}

function close(): void {
	draft.value = undefined
}

function drop(member: Member, opener: HTMLElement): void {
	// The table keeps each row that the search leaves out in its body, with `hidden`.
	const toggles = Array.from(
		host.value?.querySelectorAll<HTMLElement>(
			'tbody tr:not([hidden]) [data-bs-toggle="dropdown"]',
		) ?? [],
	)
	const index = toggles.indexOf(opener)
	const near = toggles[index + 1] ?? toggles[index - 1] ?? search.value
	props.remove(member)
	void nextTick(() => near?.focus())
}
</script>

<template>
	<section aria-labelledby="members-title">
		<div class="d-flex align-items-start gap-3 mb-3">
			<div class="flex-grow-1 min-w-0">
				<h1 id="members-title" class="fs-3 fw-semibold mb-1">Members</h1>
				<p class="text-body-secondary mb-0">Find a member, or add one.</p>
			</div>
			<button
				ref="adder"
				class="btn btn-primary d-inline-flex align-items-center gap-2 flex-shrink-0"
				type="button"
				@click="invite"
			>
				<DeskIcon name="plus-lg" />Invite
			</button>
		</div>
		<div ref="card" class="card shadow-sm">
			<div class="card-header">
				<div class="form-control tags flex-nowrap">
					<span class="d-inline-flex text-body-secondary"><DeskIcon name="search" /></span>
					<input
						id="members-search"
						ref="search"
						class="tags-input min-h-0"
						type="search"
						aria-label="Find a member"
						placeholder="Find a member"
						autocomplete="off"
						data-table-filter="name"
						@command="clear"
					/>
					<button
						class="btn-close"
						:class="{ invisible: !filtered }"
						type="button"
						aria-label="Clear"
						title="Clear"
						commandfor="members-search"
						command="--clear"
					></button>
				</div>
			</div>
			<table
				ref="host"
				class="table table-hover align-middle mb-0"
				aria-label="Members"
				data-vn-table
				data-table-key="card"
			>
				<thead>
					<tr>
						<th class="ps-3 w-50" scope="col" data-table-column="name" data-table-cell="text">
							<button
								class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none"
								type="button"
								data-table-sort="name"
							>
								Name
							</button>
						</th>
						<th
							class="d-none d-lg-table-cell w-50"
							scope="col"
							data-table-column="email"
							data-table-cell="text"
						>
							<button
								class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none"
								type="button"
								data-table-sort="email"
							>
								Email
							</button>
						</th>
						<th scope="col" data-table-column="card" data-table-cell="text">
							<button
								class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none"
								type="button"
								data-table-sort="card"
							>
								Card
							</button>
						</th>
						<th
							scope="col"
							data-table-column="plan"
							data-table-cell="choice"
							:data-table-choices="JSON.stringify(PLANS)"
						>
							<button
								class="btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none"
								type="button"
								data-table-sort="plan"
							>
								Plan
							</button>
						</th>
						<th class="pe-3" scope="col"><span class="visually-hidden">Actions</span></th>
					</tr>
				</thead>
				<tbody>
					<MemberRow
						v-for="member of members"
						:key="member.card"
						:member="member"
						:edit="edit"
						:write="write"
						:remove="drop"
					/>
				</tbody>
			</table>
			<div v-if="count === 0" class="text-center px-3 py-5">
				<h2 class="h6 mb-1">No member has this name</h2>
				<p class="small text-body-secondary mb-0">Clear the search to see each one.</p>
			</div>
			<div
				class="card-footer border-top-0 small text-body-secondary"
				role="status"
				aria-label="Members in view"
			>
				{{ describeMembers(count ?? members.length) }}
			</div>
		</div>
		<MemberDialog
			v-if="draft !== undefined"
			:card="draft.member?.card ?? next"
			:member="draft.member"
			:opener="draft.opener"
			:save="accept"
			:close="close"
		/>
	</section>
</template>
