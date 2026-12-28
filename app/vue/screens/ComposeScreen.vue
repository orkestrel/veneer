<script setup lang="ts">
import type { Member, ReceiptHandler } from '../types.js'
import { createVeneerCombobox, createVeneerEditor } from '@src/browser'
import { useEngine } from '@src/vue'
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import DeskIcon from '../components/DeskIcon.vue'
import { FORMATS, SAMPLE_NOTE } from '../constants.js'

const props = defineProps<{
	readonly members: readonly Member[]
	readonly recipient: string
	readonly choose: (card: string) => void
	readonly report: ReceiptHandler
}>()

const picker = useTemplateRef<HTMLDivElement>('picker')
const editor = useTemplateRef<HTMLDivElement>('editor')
const note = shallowRef('')
const refusal = shallowRef('')
const chosen = computed({
	get: () => props.recipient,
	set: (card) => props.choose(card),
})
const reader = computed(() => props.members.find(({ card }) => card === props.recipient))

const combobox = useEngine(picker, (element) =>
	createVeneerCombobox(element, { message: 'Choose a member from the list.' }),
)
const writer = useEngine(editor, (element) => createVeneerEditor(element, { level: 3 }))

// A value that the application writes raises no event, so each engine reads its control again. Vue
// writes a select last in its flush, after the post watchers, so the combobox waits for the tick.
watch(chosen, () => nextTick(() => combobox.value?.refresh()))
watch(note, () => writer.value?.refresh(), { flush: 'post' })

watch([chosen, note], () => {
	refusal.value = ''
})

function fill(): void {
	note.value = SAMPLE_NOTE
}

function send(): void {
	if (reader.value === undefined) {
		refusal.value = 'Choose a member.'
		combobox.value?.input.focus()
		return
	}
	if (note.value === '') {
		refusal.value = 'Write a note.'
		writer.value?.region.focus()
		return
	}
	props.report(`Your note is on its way to ${reader.value.name}.`)
	props.choose('')
	note.value = ''
}
</script>

<template>
	<section aria-labelledby="compose-title">
		<div class="mb-3">
			<h1 id="compose-title" class="fs-3 fw-semibold mb-1">Compose</h1>
			<p class="text-body-secondary mb-0">Write a note to one member.</p>
		</div>
		<div class="row g-3 g-lg-4">
			<div class="col-lg-7">
				<form class="card shadow-sm" aria-labelledby="compose-title" @submit.prevent="send">
					<div class="card-body vstack gap-3">
						<div>
							<label class="form-label" for="compose-member">To</label>
							<div ref="picker" data-vn-combobox>
								<select
									id="compose-member"
									v-model="chosen"
									class="form-select"
									autocomplete="off"
									aria-describedby="compose-refusal"
								>
									<option value="">Choose a member</option>
									<option v-for="member of members" :key="member.card" :value="member.card">
										{{ member.name }}
									</option>
								</select>
								<input
									class="form-select"
									type="text"
									placeholder="Choose a member"
									autocomplete="off"
									autocapitalize="none"
									autocorrect="off"
									spellcheck="false"
									enterkeyhint="done"
									hidden
								/>
								<div id="compose-refusal" class="invalid-feedback">
									Choose a member from the list.
								</div>
								<div class="dropdown-menu" popover="manual">
									<div role="listbox" aria-label="Members"></div>
									<p class="dropdown-item-text mb-0" data-vn-empty>No member has this name</p>
								</div>
							</div>
						</div>
						<div>
							<p id="compose-note" class="form-label">Note</p>
							<div id="compose-editor" ref="editor" class="card" data-vn-editor>
								<div
									class="card-header d-flex gap-1 p-1 text-nowrap"
									role="toolbar"
									aria-label="Note formats"
									aria-controls="compose-region"
									data-vn-rove
									data-vn-overflow
								>
									<button
										v-for="format of FORMATS"
										:key="format.command"
										class="btn btn-body btn-icon d-inline-flex align-items-center gap-2 lh-lg py-2 py-md-1"
										type="button"
										commandfor="compose-editor"
										:command="format.command"
										:aria-label="format.label"
										:title="format.label"
									>
										<DeskIcon :name="format.icon" /><span>{{ format.label }}</span>
									</button>
									<div class="dropdown" data-vn-overflow-more hidden>
										<button
											class="btn btn-body btn-icon d-inline-flex align-items-center lh-lg py-2 py-md-1"
											type="button"
											aria-label="More"
											title="More"
											data-bs-toggle="dropdown"
											aria-expanded="false"
										>
											<DeskIcon name="three-dots" />
										</button>
										<div class="dropdown-menu dropdown-menu-end"></div>
									</div>
								</div>
								<div
									id="compose-region"
									class="form-control prose min-lh-3 border-0 rounded-top-0 p-3"
									contenteditable="true"
									role="textbox"
									aria-multiline="true"
									aria-labelledby="compose-note"
									aria-placeholder="Your drill is ready."
									data-vn-editor-region
								></div>
								<textarea v-model="note" hidden data-vn-editor-control></textarea>
							</div>
						</div>
					</div>
					<div class="card-footer d-flex align-items-center gap-2">
						<button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit">
							<DeskIcon name="send" />Send
						</button>
						<button
							class="btn btn-body d-inline-flex align-items-center gap-2"
							type="button"
							@click="fill"
						>
							<DeskIcon name="file-text" />Sample
						</button>
						<output
							class="flex-grow-1 min-w-0 small text-danger-emphasis"
							aria-label="Note status"
							>{{ refusal }}</output
						>
					</div>
				</form>
			</div>
			<div class="col-lg-5">
				<section class="card shadow-sm" aria-labelledby="preview-title">
					<div class="card-header d-flex align-items-center gap-2">
						<h2 id="preview-title" class="h6 mb-0 me-auto">Preview</h2>
						<span :class="{ invisible: note === '' }">
							<button
								id="preview-copy"
								class="btn btn-body btn-sm"
								type="button"
								commandfor="preview-text"
								command="--copy"
								aria-label="Copy"
								title="Copy"
							>
								<DeskIcon name="copy" />
							</button>
						</span>
						<output class="visually-hidden" for="preview-copy" aria-label="Copy result"></output>
					</div>
					<div class="card-body">
						<p class="small text-body-secondary mb-2">
							To {{ reader === undefined ? 'a member' : reader.name }}
						</p>
						<p v-if="note === ''" class="mb-0">Your note shows here.</p>
						<div id="preview-text" class="prose text-break" v-html="note"></div>
					</div>
				</section>
			</div>
		</div>
	</section>
</template>
