<script setup lang="ts">
import type { IconName } from '../types.js'
import { computed } from 'vue'
import { extractShapes } from '../helpers.js'

const props = defineProps<{ readonly name: IconName }>()

const shapes = computed(() => extractShapes(props.name))
</script>

<template>
	<svg
		class="bi flex-shrink-0"
		width="1em"
		height="1em"
		viewBox="0 0 16 16"
		fill="currentColor"
		aria-hidden="true"
		focusable="false"
		v-html="shapes"
	></svg>
</template>
