<script setup lang="ts">
import type { VeneerDragEventMap } from '@src/browser'
import type { Task } from '../types.js'
import { createVeneerDrag } from '@src/browser'
import { useEngine } from '@src/vue'
import { nextTick, shallowRef, useTemplateRef } from 'vue'
import DeskIcon from '../components/DeskIcon.vue'
import { HOURS, RULES, TASKS } from '../constants.js'
import { placeTasks } from '../helpers.js'

const list = useTemplateRef<HTMLUListElement>('list')
const tasks = shallowRef<readonly Task[]>(TASKS)
const status = shallowRef('Drag a task, or press an arrow.')

const drag = useEngine(list, (element) =>
	createVeneerDrag(element, { limited: true, on: { move } }),
)

// Vue renders the rows, so the list takes the move from the state and the engine moves nothing.
function move(event: VeneerDragEventMap['move']): void {
	event.preventDefault()
	const { anchor, members, to } = event.detail
	const ids = members.flatMap(({ dataset }) =>
		dataset.deskTask === undefined ? [] : [dataset.deskTask],
	)
	tasks.value = placeTasks(tasks.value, ids, to)
	status.value = `${anchor.ariaLabel ?? 'The task'} is ${to + 1} of ${tasks.value.length}.`
	void settle(document.activeElement)
}

// The browser drops the focus of a row that moves, so the control that moved it takes it back.
async function settle(control: Element | null): Promise<void> {
	await nextTick()
	if (control instanceof HTMLElement && document.activeElement !== control) control.focus()
	drag.value?.refresh()
}

function reset(): void {
	tasks.value = TASKS
	status.value = 'The first order is back.'
	void settle(document.activeElement)
}
</script>

<template>
	<section aria-labelledby="board-title">
		<div class="mb-3">
			<h1 id="board-title" class="fs-3 fw-semibold mb-1">Board</h1>
			<p class="text-body-secondary mb-0">Put the day in order.</p>
		</div>
		<div class="row g-3 g-lg-4">
			<div class="col-lg-7">
				<section class="card shadow-sm" aria-labelledby="tasks-title">
					<div class="card-header d-flex align-items-center gap-2">
						<h2 id="tasks-title" class="h6 mb-0 me-auto">Tasks</h2>
						<button
							class="btn btn-body btn-sm d-inline-flex align-items-center gap-2"
							type="button"
							data-bs-toggle="collapse"
							data-bs-target="#tasks-help"
							aria-controls="tasks-help"
							aria-expanded="false"
						>
							<DeskIcon name="question-circle" />Help
						</button>
						<button
							class="btn btn-body btn-sm"
							type="button"
							data-bs-toggle="tooltip"
							title="Reset"
							aria-label="Reset"
							@click="reset"
						>
							<DeskIcon name="arrow-counterclockwise" />
						</button>
					</div>
					<div id="tasks-help" class="collapse">
						<p class="small text-body-secondary border-bottom px-3 py-2 mb-0">
							On the grip, press <kbd>Alt</kbd> and an arrow key.
						</p>
					</div>
					<ul
						id="tasks"
						ref="list"
						class="list-group list-group-flush border-top-0 border-bottom-0"
						aria-labelledby="tasks-title"
						data-vn-drag
					>
						<li
							v-for="task of tasks"
							:key="task.id"
							class="list-group-item d-flex align-items-center gap-2"
							:aria-label="task.title"
							:data-desk-task="task.id"
						>
							<span class="flex-grow-1 min-w-0">{{ task.title }}</span>
							<div class="btn-group btn-group-sm" role="group" :aria-label="`Move ${task.title}`">
								<button
									class="btn btn-body"
									type="button"
									commandfor="tasks"
									command="--previous"
									title="Up"
									:aria-label="`Move ${task.title} up`"
								>
									<DeskIcon name="arrow-up" />
								</button>
								<button
									class="btn btn-body"
									type="button"
									commandfor="tasks"
									command="--next"
									title="Down"
									:aria-label="`Move ${task.title} down`"
								>
									<DeskIcon name="arrow-down" />
								</button>
							</div>
							<button
								class="btn btn-link text-body text-decoration-none"
								type="button"
								draggable="true"
								title="Drag"
								:aria-label="`Drag ${task.title}`"
							>
								<DeskIcon name="grip-vertical" />
							</button>
						</li>
					</ul>
					<div class="card-footer small text-body-secondary" role="status" aria-label="Task status">
						{{ status }}
					</div>
				</section>
			</div>
			<div class="col-lg-5">
				<section class="card shadow-sm" aria-label="Desk">
					<div class="card-header">
						<div class="nav nav-tabs card-header-tabs" role="tablist" aria-label="Desk">
							<button
								id="hours-tab"
								class="nav-link active d-inline-flex align-items-center gap-2"
								type="button"
								role="tab"
								data-bs-toggle="tab"
								data-bs-target="#hours-pane"
								aria-controls="hours-pane"
								aria-selected="true"
							>
								<DeskIcon name="clock" />Hours
							</button>
							<button
								id="rules-tab"
								class="nav-link d-inline-flex align-items-center gap-2"
								type="button"
								role="tab"
								data-bs-toggle="tab"
								data-bs-target="#rules-pane"
								aria-controls="rules-pane"
								aria-selected="false"
							>
								<DeskIcon name="list-check" />Rules
							</button>
						</div>
					</div>
					<div class="card-body tab-content level">
						<div
							id="hours-pane"
							class="tab-pane active"
							role="tabpanel"
							aria-labelledby="hours-tab"
							tabindex="0"
						>
							<dl class="row row-gap-2 mb-0">
								<template v-for="hours of HOURS" :key="hours.days">
									<dt class="col-6 fw-normal">{{ hours.days }}</dt>
									<dd class="col-6 text-end font-tabular mb-0">{{ hours.times }}</dd>
								</template>
							</dl>
						</div>
						<div
							id="rules-pane"
							class="tab-pane"
							role="tabpanel"
							aria-labelledby="rules-tab"
							tabindex="0"
						>
							<ul class="vstack gap-2 ps-3 mb-0">
								<li v-for="rule of RULES" :key="rule">{{ rule }}</li>
							</ul>
						</div>
					</div>
				</section>
			</div>
		</div>
	</section>
</template>
