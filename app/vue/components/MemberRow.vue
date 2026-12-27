<script setup lang="ts">
import type { Member, MemberHandler, MemberOpenHandler } from '../types.js'
import { createBootstrapDropdown } from '@src/browser'
import { useEngine } from '@src/vue'
import { computed, useTemplateRef } from 'vue'
import { PLANS } from '../constants.js'
import DeskIcon from './DeskIcon.vue'

const props = defineProps<{
	readonly member: Member
	readonly edit: MemberOpenHandler
	readonly write: MemberHandler
	readonly remove: MemberOpenHandler
}>()

const toggle = useTemplateRef<HTMLButtonElement>('toggle')
const plan = computed(() => PLANS.find(({ value }) => value === props.member.plan)?.label)

useEngine(toggle, (element) => createBootstrapDropdown(element, { returnFocus: true }))

function open(): void {
	if (toggle.value !== null) props.edit(props.member, toggle.value)
}

function drop(): void {
	if (toggle.value !== null) props.remove(props.member, toggle.value)
}
</script>

<template>
	<tr :data-table-key="member.card">
		<td class="ps-3 text-break fw-semibold" data-table-column="name">{{ member.name }}</td>
		<td class="d-none d-lg-table-cell text-body-secondary" data-table-column="email">
			{{ member.email }}
		</td>
		<td class="font-tabular" data-table-column="card">{{ member.card }}</td>
		<td data-table-column="plan">
			<data
				class="badge"
				:class="
					member.plan === 'patron'
						? 'bg-primary-subtle text-primary-emphasis'
						: 'bg-secondary-subtle text-secondary-emphasis'
				"
				:value="member.plan"
				>{{ plan }}</data
			>
		</td>
		<td class="pe-3 text-end">
			<div class="dropdown">
				<button
					ref="toggle"
					class="btn btn-body btn-sm"
					type="button"
					data-bs-toggle="dropdown"
					aria-expanded="false"
					title="Actions"
					:aria-label="`Actions for ${member.name}`"
				>
					<DeskIcon name="three-dots-vertical" />
				</button>
				<div class="dropdown-menu dropdown-menu-end">
					<button class="dropdown-item d-flex align-items-center gap-2" type="button" @click="open">
						<DeskIcon name="pencil" />Edit
					</button>
					<button
						class="dropdown-item d-flex align-items-center gap-2"
						type="button"
						@click="write(member)"
					>
						<DeskIcon name="envelope" />Write
					</button>
					<button class="dropdown-item d-flex align-items-center gap-2" type="button" @click="drop">
						<DeskIcon name="trash" />Remove
					</button>
				</div>
			</div>
		</td>
	</tr>
</template>
