<script setup lang="ts">
import type { Member, ScreenName } from './types.js'
import {
	createBootstrapPlugins,
	createBootstrapTooltipPlugin,
	createVeneerCopierPlugin,
	createVeneerDragPlugin,
	createVeneerMode,
	createVeneerOverflowPlugin,
	createVeneerRovePlugin,
	createVeneerSticky,
	createVeneerToaster,
	Veneer,
	VENEER_MODE_EVENTS,
} from '@src/browser'
import { useEngine, useEngineValue } from '@src/vue'
import { nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import DeskIcon from './components/DeskIcon.vue'
import { MEMBERS, RECEIPT_TOAST, SCREENS, UNDO_TOAST } from './constants.js'
import { computeCard } from './helpers.js'
import BoardScreen from './screens/BoardScreen.vue'
import ComposeScreen from './screens/ComposeScreen.vue'
import MembersScreen from './screens/MembersScreen.vue'

const root = useTemplateRef<HTMLDivElement>('root')
const banner = useTemplateRef<HTMLElement>('banner')
const page = useTemplateRef<HTMLElement>('page')
const stack = useTemplateRef<HTMLDivElement>('stack')
const screen = shallowRef<ScreenName>('members')
const members = shallowRef<readonly Member[]>(MEMBERS)
const next = shallowRef(computeCard(MEMBERS))
const recipient = shallowRef('')

const scope = useEngine(
	root,
	(element) =>
		new Veneer(element, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createVeneerCopierPlugin(),
				createVeneerDragPlugin(),
				createVeneerOverflowPlugin(),
				createVeneerRovePlugin(),
			],
		}),
)
const toaster = useEngine(stack, (element) => createVeneerToaster(element, { overlay: true }))
const mode = useEngine(document.documentElement, (element) => createVeneerMode(element))
const paint = useEngineValue(mode, [VENEER_MODE_EVENTS.change], (engine) => engine.mode)

useEngine(banner, (element) => createVeneerSticky(element))

// The scope boots what its root holds as it starts, so a screen that arrives later is started here.
watch(
	screen,
	() => {
		if (page.value !== null) scope.value?.start(page.value)
	},
	{ flush: 'post' },
)

function show(name: ScreenName): void {
	screen.value = name
}

function shade(): void {
	mode.value?.select(paint.value === 'dark' ? 'light' : 'dark')
}

function report(text: string, undo?: () => void): void {
	const toast = toaster.value?.push({ text, template: undo === undefined ? 'receipt' : 'undo' })
	if (undo === undefined) return
	toast?.querySelector('[data-desk-undo]')?.addEventListener('click', () => undo(), { once: true })
}

function save(member: Member): void {
	const held = members.value.some(({ card }) => card === member.card)
	if (!held && Number(member.card) >= Number(next.value))
		next.value = String(Number(member.card) + 1)
	members.value = held
		? members.value.map((entry) => (entry.card === member.card ? member : entry))
		: [...members.value, member]
}

function remove(member: Member): void {
	members.value = members.value.filter(({ card }) => card !== member.card)
	if (recipient.value === member.card) recipient.value = ''
	report(`${member.name} is off the list.`, () => save(member))
}

function choose(card: string): void {
	recipient.value = card
}

function write(member: Member): void {
	choose(member.card)
	show('compose')
	// The menu that held the focus leaves with its screen, so the note takes the focus.
	void nextTick(() => page.value?.querySelector<HTMLElement>('[data-vn-editor-region]')?.focus())
}
</script>

<template>
	<div
		ref="root"
		class="contrast-check contrast-outline contrast-field contrast-disabled contrast-progress"
	>
		<header ref="banner" class="fixed-top bg-body border-bottom" data-vn-sticky>
			<div
				class="container-xxl d-flex flex-wrap flex-lg-nowrap align-items-center column-gap-3 px-3 px-lg-4 pt-1 pt-lg-0"
			>
				<div class="d-flex align-items-center gap-2 fs-5 fw-semibold text-nowrap">
					<span class="d-inline-flex rounded-2 text-bg-primary p-1"><DeskIcon name="tools" /></span
					>Fern Hall
				</div>
				<nav class="order-last order-lg-0 col-12 col-lg-auto mx-lg-auto" aria-label="Screens">
					<div class="nav nav-underline nav-fill flex-nowrap gap-1 gap-lg-3">
						<button
							v-for="entry of SCREENS"
							:key="entry.name"
							class="nav-link d-inline-flex align-items-center justify-content-center gap-2"
							:class="{ active: entry.name === screen }"
							type="button"
							:aria-current="entry.name === screen ? 'page' : undefined"
							@click="show(entry.name)"
						>
							<DeskIcon :name="entry.icon" />{{ entry.label }}
						</button>
					</div>
				</nav>
				<button
					class="btn btn-body btn-sm ms-auto ms-lg-0"
					type="button"
					aria-label="Dark"
					title="Dark"
					:aria-pressed="paint === 'dark'"
					@click="shade"
				>
					<DeskIcon :name="paint === 'dark' ? 'sun' : 'moon-stars'" />
				</button>
			</div>
		</header>
		<main ref="page" class="container-xxl px-3 px-lg-4 py-4 sticky-offset">
			<KeepAlive>
				<MembersScreen
					v-if="screen === 'members'"
					:members="members"
					:next="next"
					:save="save"
					:remove="remove"
					:write="write"
					:report="report"
				/>
				<ComposeScreen
					v-else-if="screen === 'compose'"
					:members="members"
					:recipient="recipient"
					:choose="choose"
					:report="report"
				/>
				<BoardScreen v-else />
			</KeepAlive>
		</main>
		<div
			ref="stack"
			class="toast-container position-fixed bottom-0 end-0 align-items-end"
			role="group"
			aria-label="Receipts"
			data-vn-toaster
		>
			<template data-vn-toast="receipt" v-html="RECEIPT_TOAST"></template>
			<template data-vn-toast="undo" v-html="UNDO_TOAST"></template>
			<p class="badge text-bg-secondary" data-vn-toaster-more></p>
		</div>
	</div>
</template>
