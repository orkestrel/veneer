<script setup lang="ts">
import type { Member, MemberHandler } from '../types.js'
import { createForm } from '@orkestrel/form'
import {
	BOOTSTRAP_MODAL_EVENTS,
	createBootstrapModal,
	createVeneerForm,
	VENEER_FORM_EVENTS,
} from '@src/browser'
import { useEngine, useEngineValue } from '@src/vue'
import { onScopeDispose, shallowRef, useTemplateRef, watch } from 'vue'
import { MEMBER_FORM, MEMBER_MESSAGES, PLANS } from '../constants.js'
import { buildMember, collectFeedback } from '../helpers.js'
import DeskIcon from './DeskIcon.vue'

const props = defineProps<{
	readonly card: string
	readonly member: Member | undefined
	readonly opener: HTMLElement | undefined
	readonly save: MemberHandler
	readonly close: () => void
}>()

const dialog = useTemplateRef<HTMLDivElement>('dialog')
const fields = useTemplateRef<HTMLFormElement>('fields')

// The prop moves to the next free card after the first save.
const issued = props.card
const refused = shallowRef(false)
const finished = shallowRef(false)
const model = createForm(MEMBER_FORM, {
	messages: MEMBER_MESSAGES,
	values:
		props.member === undefined
			? {}
			: { name: props.member.name, email: props.member.email, plan: props.member.plan },
})

const modal = useEngine(dialog, (element) =>
	createBootstrapModal(element, {
		returnFocus: { fallback: ['#members-search'] },
		on: { hide: guard, hidden: () => props.close() },
	}),
)
const form = useEngine(fields, (element) =>
	createVeneerForm(element, {
		document: model,
		binding: {
			feedback: collectFeedback(element),
			defer: true,
			on: {
				submit: (receipt) => {
					if (!finished.value) props.save(buildMember(issued, receipt.values))
					model.accept(receipt)
					finish()
				},
			},
		},
	}),
)
const shown = useEngineValue(
	modal,
	[BOOTSTRAP_MODAL_EVENTS.shown, BOOTSTRAP_MODAL_EVENTS.hidden],
	(engine) => engine.isShown(),
)
const dirty = useEngineValue(
	form,
	[VENEER_FORM_EVENTS.dirty, VENEER_FORM_EVENTS.clean],
	(engine) => engine.document.dirty,
)

watch(modal, (engine) => engine?.show(props.opener))

watch(shown, (open) => {
	if (open === true && finished.value) modal.value?.hide()
})

watch(dirty, () => {
	refused.value = false
})

onScopeDispose(() => model.destroy())

function guard(event: Event): void {
	if (!model.dirty) return
	event.preventDefault()
	refused.value = true
	finished.value = false
}

// The modal ignores a call to hide while it opens, so the shown value asks again.
function finish(): void {
	finished.value = true
	modal.value?.hide()
}

function leave(): void {
	model.clear()
	finish()
}
</script>

<template>
	<div ref="dialog" class="modal fade" tabindex="-1" aria-labelledby="member-title">
		<div class="modal-dialog modal-dialog-centered">
			<form ref="fields" class="modal-content" aria-labelledby="member-title" data-vn-form>
				<div class="modal-header">
					<h2 id="member-title" class="modal-title h5">
						{{ member === undefined ? 'Invite a member' : 'Edit a member' }}
					</h2>
					<button
						class="btn-close"
						type="button"
						data-bs-dismiss="modal"
						aria-label="Close"
						title="Close"
					></button>
				</div>
				<div class="modal-body vstack gap-3">
					<div>
						<label class="form-label" for="member-name">Name (required)</label>
						<input
							id="member-name"
							class="form-control"
							name="name"
							type="text"
							autocomplete="off"
						/>
						<div data-desk-feedback="name"></div>
					</div>
					<div>
						<label class="form-label" for="member-email">Email (required)</label>
						<input
							id="member-email"
							class="form-control"
							name="email"
							type="email"
							placeholder="hana@fernhall.example"
							autocomplete="off"
						/>
						<div data-desk-feedback="email"></div>
					</div>
					<div>
						<label class="form-label" for="member-plan">Plan</label>
						<select id="member-plan" class="form-select" name="plan" autocomplete="off">
							<option v-for="plan of PLANS" :key="plan.value" :value="plan.value">
								{{ plan.label }}
							</option>
						</select>
					</div>
				</div>
				<div class="modal-footer flex-nowrap">
					<output
						class="small min-w-0 me-auto"
						:class="refused ? 'text-danger-emphasis' : 'text-body-secondary'"
						aria-label="Form status"
						>{{ refused ? 'Save or discard.' : dirty ? 'Not saved yet.' : 'No changes.' }}</output
					>
					<button
						class="btn btn-body d-inline-flex align-items-center gap-2"
						type="button"
						@click="leave"
					>
						<DeskIcon name="x-lg" />{{ dirty ? 'Discard' : 'Cancel' }}
					</button>
					<button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit">
						<DeskIcon name="check-lg" />Save
					</button>
				</div>
			</form>
		</div>
	</div>
</template>
